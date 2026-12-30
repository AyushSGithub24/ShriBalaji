import "server-only";
import { cloudEnabled, sql } from "./cloud-store";

type LinkedAccount = { id: string; name: string };
type LinkResult =
  | { outcome: "linked"; account: LinkedAccount }
  | { outcome: "link_required" | "link_mismatch" | "google_only" };

export async function findLinkedGoogleAccount(
  subject: string,
): Promise<LinkedAccount | undefined> {
  if (!cloudEnabled()) return;
  const [account] =
    await sql()`SELECT id, name FROM users WHERE google_subject = ${subject}`;
  return account as LinkedAccount | undefined;
}

export async function resolveGoogleIdentity(
  subject: string,
  email: string,
  linkId?: string,
): Promise<LinkResult> {
  if (!cloudEnabled())
    return { outcome: linkId ? "link_mismatch" : "google_only" };
  const linked = await findLinkedGoogleAccount(subject);
  if (linked)
    return linkId && linked.id !== linkId
      ? { outcome: "link_mismatch" }
      : { outcome: "linked", account: linked };

  const address = email.trim().toLowerCase();
  if (!linkId) {
    const existing =
      await sql()`SELECT id FROM users WHERE lower(email) = ${address} LIMIT 1`;
    return { outcome: existing.length ? "link_required" : "google_only" };
  }

  try {
    const [account] =
      await sql()`UPDATE users SET google_subject = ${subject}, updated_at = now()
      WHERE id = ${linkId}::uuid AND lower(email) = ${address}
        AND (google_subject IS NULL OR google_subject = ${subject})
      RETURNING id, name`;
    return account
      ? { outcome: "linked", account: account as LinkedAccount }
      : { outcome: "link_mismatch" };
  } catch (error) {
    if ((error as { code?: string }).code === "23505")
      return { outcome: "link_mismatch" };
    throw error;
  }
}
