import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { googleConfig } from "@/lib/google-login";
import { generateAccessToken } from "@/lib/token";
import { setCustomerCookie } from "@/lib/customer-cookie";

export async function GET(req: NextRequest) {
  const config = googleConfig();
  function redirect(path: string) {
    const response = NextResponse.redirect(
      new URL(path, config?.origin ?? req.nextUrl.origin),
    );
    response.headers.set("Cache-Control", "private, no-store");
    response.cookies.set("princorrGoogle", "", {
      path: "/api/auth/google/callback",
      maxAge: 0,
    });
    return response;
  }
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const [expected, verifier, destination] = (
    req.cookies.get("princorrGoogle")?.value ?? ""
  ).split(".");
  const returnTo = destination === "track" ? "/track" : "/";
  function loginError(status: "failed" | "cancelled") {
    return redirect(
      "/login?google=" +
        status +
        (returnTo === "/track" ? "&next=%2Ftrack" : ""),
    );
  }
  if (
    !config ||
    req.nextUrl.origin !== config.origin ||
    !state ||
    state !== expected ||
    !verifier
  )
    return loginError("failed");
  if (req.nextUrl.searchParams.get("error") === "access_denied")
    return loginError("cancelled");
  if (!code) return loginError("failed");
  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        code,
        client_id: config.id,
        client_secret: config.secret,
        redirect_uri: config.redirect,
        code_verifier: verifier,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!tokenResponse.ok) throw Error();
    const { access_token: accessToken } = z
      .object({ access_token: z.string().min(1) })
      .parse(await tokenResponse.json());
    const accountResponse = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: "Bearer " + accessToken },
        signal: AbortSignal.timeout(10000),
        cache: "no-store",
      },
    );
    if (!accountResponse.ok) throw Error();
    const account = z
      .object({
        sub: z.string().min(1),
        email_verified: z.literal(true),
        email: z.string().email(),
        name: z.string().optional(),
      })
      .parse(await accountResponse.json());
    const token = generateAccessToken({
      id: "google:" + account.sub,
      name: account.name?.trim().slice(0, 100) || "Customer",
      googleEmail: account.email,
    });
    return setCustomerCookie(redirect(returnTo), token, config.origin);
  } catch {
    return loginError("failed");
  }
}
