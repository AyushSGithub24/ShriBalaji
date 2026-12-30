"use client";
import Link from "next/link";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { loginSchema, LoginInput } from "@/lib/validations";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [googleUrl, setGoogleUrl] = useState("/api/auth/google");
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.get("next") === "/track")
      setGoogleUrl("/api/auth/google?next=%2Ftrack");
    const status = query.get("google");
    if (status === "failed")
      setServerError("Google sign-in did not finish. Please try again.");
    if (status === "unavailable")
      setServerError("Google sign-in is currently unavailable.");
    if (status === "origin")
      setServerError(
        "You’re now on the correct address. Select Continue with Google to try again.",
      );
    if (status === "cancelled")
      setServerError("Google sign-in was cancelled. You can try again.");
    if (status === "link_required")
      setServerError(
        "Sign in with your Princorr email and password once, then choose the matching Google account to link them.",
      );
    if (status === "link_mismatch")
      setServerError(
        "Couldn’t link this Google account. Choose the Google account with the same email as your Princorr account.",
      );
  }, []);

  // Initialize the form with Zod
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  // The function that runs when the form is valid and submitted
  const onSubmit = async (data: LoginInput) => {
    setServerError(null); // Clear previous errors

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        setServerError(result.message || "Something went wrong");
        return;
      }

      window.dispatchEvent(new Event("session-updated"));
      const query = new URLSearchParams(window.location.search);
      const next = query.get("next");
      if (
        query.get("google") === "link_required" ||
        query.get("google") === "link_mismatch"
      ) {
        window.location.assign("/api/auth/google?link=1&next=%2Ftrack");
        return;
      }
      router.push(next === "/track" ? "/track" : "/");
      router.refresh();
    } catch (error) {
      setServerError("Failed to connect to the server. Please try again.");
    }
  };

  return (
    <>
      <main
        className="min-h-[calc(100vh-80px)] py-24"
        style={{
          backgroundImage:
            "radial-gradient(circle at top, rgba(54,47,143,0.14), transparent 30%), radial-gradient(circle at bottom right, rgba(239,68,68,0.12), transparent 35%)",
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[1.3fr_0.9fr] items-center">
            <section className="space-y-6">
              <span className="inline-flex items-center rounded-full bg-secondary/80 px-4 py-2 text-sm font-semibold text-secondary-foreground">
                Secure customer login
              </span>
              <div className="space-y-4">
                <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                  Welcome back to Princorr
                </h1>
                <p className="max-w-xl text-base leading-7 text-muted-foreground">
                  Sign in to manage your signage orders, request custom quotes,
                  and track project status with Princorr.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl border border-border bg-card/80 p-6 shadow-sm">
                  <p className="text-sm font-semibold text-foreground">
                    Fast delivery
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Get quick quotes and priority support for your print and
                    signage orders.
                  </p>
                </div>
                <div className="rounded-3xl border border-border bg-card/80 p-6 shadow-sm">
                  <p className="text-sm font-semibold text-foreground">
                    Verified materials
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Access premium acrylic, vinyl, flex, and metal signage
                    solutions.
                  </p>
                </div>
              </div>
            </section>

            <Card className="rounded-[1.75rem] border border-border bg-background/90 p-8 shadow-xl">
              <div className="space-y-6">
                <div className="space-y-2">
                  <CardTitle className="text-2xl">
                    Login to your account
                  </CardTitle>
                  <CardDescription>
                    Enter your credentials to continue to your dashboard and
                    order history.
                  </CardDescription>
                </div>

                {/* Display Server Errors (e.g., Invalid credentials) */}
                {serverError && (
                  <div className="p-3 text-sm font-medium text-destructive bg-destructive/10 rounded-md">
                    {serverError}
                  </div>
                )}

                <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
                  <div className="space-y-4">
                    <label className="block text-sm font-medium text-foreground">
                      Email address
                    </label>
                    <Input
                      type="email"
                      placeholder="name@example.com"
                      {...register("email")} // Connect Zod to this input
                      className={`bg-secondary/70 border-border ${errors.email ? "border-destructive" : ""}`}
                    />
                    {errors.email && (
                      <p className="text-sm text-destructive">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4">
                    <label className="block text-sm font-medium text-foreground">
                      Password
                    </label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      {...register("password")}
                      className={`bg-secondary/70 border-border ${errors.password ? "border-destructive" : ""}`}
                    />
                    {errors.password && (
                      <p className="text-sm text-destructive">
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  {/* Disable button while submitting so they don't click it twice */}
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Logging in..." : "login"}
                  </Button>
                </form>
                <a
                  href={googleUrl}
                  className="flex min-h-11 items-center justify-center rounded-md border border-border px-4 font-semibold hover:bg-secondary"
                >
                  Continue with Google
                </a>
                <p className="text-sm text-muted-foreground">
                  Learn how we handle account details in our{" "}
                  <Link className="underline" href="/privacy-policy">
                    Privacy Policy
                  </Link>
                  .
                </p>

                <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    New to Princorr?{" "}
                    <Link
                      href="/signup"
                      className="text-primary hover:underline"
                    >
                      Create an account
                    </Link>
                  </p>
                  <Link
                    href="/contact"
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    Need help signing in?
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
