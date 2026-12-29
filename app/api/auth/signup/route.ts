import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { accountsAvailable, createAccount } from "@/lib/customer-accounts";
import { signupSchema } from "@/lib/validations";

export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  if (req.headers.get("origin") !== origin)
    return NextResponse.json(
      { message: "Invalid sign-up request." },
      { status: 403 },
    );
  if (!accountsAvailable(origin))
    return NextResponse.json(
      { message: "Email registration is currently unavailable." },
      { status: 503 },
    );
  try {
    const result = signupSchema.safeParse(await req.json());
    if (!result.success)
      return NextResponse.json(
        {
          message: "Check your details.",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    const { email, name, phoneNumber, password } = result.data;
    if (Buffer.byteLength(password, "utf8") > 72)
      return NextResponse.json(
        { message: "Use a password no longer than 72 bytes." },
        { status: 400 },
      );
    const created = await createAccount(
      {
        email: email.trim().toLowerCase(),
        name,
        phoneNumber,
        passwordHash: await bcrypt.hash(password, 10),
      },
      origin,
    );
    if (!created)
      return NextResponse.json(
        { message: "An account already uses that email." },
        { status: 409 },
      );
    return NextResponse.json(
      { message: "User created successfully" },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        message:
          "Could not create an account. Check that the account database is ready.",
      },
      { status: 503 },
    );
  }
}
