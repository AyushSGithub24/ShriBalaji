// lib/session.ts
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { findLinkedGoogleAccount } from "./google-identity";

export async function getUserSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) return null;

  try {
    // Verify and decode the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      userId: string;
      userName: string;
      googleEmail?: string;
    };
    if (
      typeof decoded.userId === "string" &&
      decoded.userId.startsWith("google:")
    ) {
      // Tokens issued before linking can still resolve to the same customer.
      const linked = await findLinkedGoogleAccount(
        decoded.userId.slice(7),
      ).catch(() => undefined);
      if (linked) return { userId: linked.id, userName: linked.name };
    }
    return decoded;
  } catch (error) {
    // If the token is expired or invalid, return null
    return null;
  }
}
