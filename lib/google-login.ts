import "server-only";

export function googleConfig() {
  const {
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    PRINCORR_AUTH_ORIGIN,
    JWT_SECRET,
  } = process.env;
  if (
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !PRINCORR_AUTH_ORIGIN ||
    !JWT_SECRET
  )
    return null;
  try {
    const base = new URL(PRINCORR_AUTH_ORIGIN);
    if (
      base.protocol !== "https:" &&
      !(base.protocol === "http:" && base.hostname === "localhost")
    )
      return null;
    return {
      id: GOOGLE_CLIENT_ID,
      secret: GOOGLE_CLIENT_SECRET,
      origin: base.origin,
      redirect: base.origin + "/api/auth/google/callback",
    };
  } catch {
    return null;
  }
}
