// app/api/auth/logout/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  if (req.headers.get("origin") !== new URL(req.url).origin)
    return NextResponse.json(
      { message: "Invalid sign-out request." },
      { status: 403 },
    );
  try {
    const response = NextResponse.json(
      { message: "Logged out successfully" },
      { status: 200 },
    );

    // This tells the browser to instantly delete the cookie
    response.cookies.set("accessToken", "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
    });
    response.headers.set("Cache-Control", "private, no-store");

    return response;
  } catch (error) {
    return NextResponse.json(
      { message: "An error occurred during logout" },
      { status: 500 },
    );
  }
}
