import type { NextResponse } from "next/server";

export function setCustomerCookie(
  response: NextResponse,
  token: string,
  origin: string,
) {
  response.cookies.set("accessToken", token, {
    httpOnly: true,
    secure: new URL(origin).protocol === "https:",
    sameSite: "lax",
    maxAge: 86400,
    path: "/",
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
