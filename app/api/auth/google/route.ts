import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { googleConfig } from "@/lib/google-login";
import { getUserSession } from "@/lib/session";
import { z } from "zod";

export async function GET(req: NextRequest) {
  const config = googleConfig();
  const returnToTracking = req.nextUrl.searchParams.get("next") === "/track";
  const linking = req.nextUrl.searchParams.get("link") === "1";
  if (!config || req.nextUrl.origin !== config.origin) {
    const login = new URL("/login", config?.origin ?? req.nextUrl.origin);
    login.searchParams.set("google", config ? "origin" : "unavailable");
    if (returnToTracking) login.searchParams.set("next", "/track");
    return NextResponse.redirect(login);
  }

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const linkId = linking ? (await getUserSession())?.userId : undefined;
  if (linking && !z.string().uuid().safeParse(linkId).success)
    return NextResponse.redirect(
      new URL("/login?google=link_required&next=%2Ftrack", config.origin),
    );
  const endpoint = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  endpoint.search = new URLSearchParams({
    client_id: config.id,
    redirect_uri: config.redirect,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();

  const response = NextResponse.redirect(endpoint);
  response.headers.set("Cache-Control", "private, no-store");
  response.cookies.set(
    "princorrGoogle",
    [state, verifier, returnToTracking ? "track" : "home", linkId].join("."),
    {
      httpOnly: true,
      secure: config.origin.startsWith("https:"),
      sameSite: "lax",
      path: "/api/auth/google/callback",
      maxAge: 600,
    },
  );
  return response;
}
