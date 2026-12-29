import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { accountsAvailable, findAccount } from "@/lib/customer-accounts";
import { loginSchema } from "@/lib/validations";
import { generateAccessToken } from "@/lib/token";
import { setCustomerCookie } from "@/lib/customer-cookie";

export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  if (req.headers.get("origin") !== origin)
    return NextResponse.json(
      { message: "Invalid sign-in request." },
      { status: 403 },
    );
  if (!accountsAvailable(origin))
    return NextResponse.json(
      { message: "Email sign-in is currently unavailable." },
      { status: 503 },
    );
  try {
    const result = loginSchema.safeParse(await req.json());
    if (!result.success)
      return NextResponse.json(
        { message: "Check your sign-in details." },
        { status: 400 },
      );
    const user = await findAccount(
      result.data.email.trim().toLowerCase(),
      origin,
    );
    if (
      !user ||
      !(await bcrypt.compare(result.data.password, user.passwordHash))
    )
      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 },
      );
    return setCustomerCookie(
      NextResponse.json({ message: "Login successful", name: user.name }),
      generateAccessToken(user),
      origin,
    );
  } catch {
    return NextResponse.json(
      {
        message: "Could not sign in. Check that the account database is ready.",
      },
      { status: 503 },
    );
  }
}
