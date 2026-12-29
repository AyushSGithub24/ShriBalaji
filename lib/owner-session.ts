import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { digest, secret } from "./inventory";

export const ownerCookie = "princorr-owner";
export function ownerSignature(time: string, key = secret()) {
  return createHmac("sha256", key).update(time).digest("hex");
}
export function isOwner(token: string | undefined) {
  if (!token) return false;
  const [time] = token.split(".");
  const key = secret();
  return (
    key.length >= 24 &&
    Number(time) > Date.now() &&
    timingSafeEqual(
      digest(token),
      digest(time + "." + ownerSignature(time, key)),
    )
  );
}
