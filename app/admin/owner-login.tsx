"use client";
import { useState } from "react";

export default function OwnerLogin() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <section className="commerce owner">
      <form
        className="sheet login-key"
        onSubmit={async (event) => {
          event.preventDefault();
          const key = String(new FormData(event.currentTarget).get("key"));
          setBusy(true);
          setError("");
          try {
            const response = await fetch("/api/owner?action=login", {
              method: "POST",
              headers: { "x-princorr": "admin" },
              body: key,
            });
            if (response.ok) {
              window.location.replace("/admin");
              return;
            }
            setError((await response.json()).message || "Could not sign in.");
          } catch {
            setError("Could not reach Princorr. Try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <h1>Store owner sign-in</h1>
        <label>
          Owner key
          <input
            name="key"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button className="buy" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}
