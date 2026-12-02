"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";

export default function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirect: false, callbackUrl });
      if (result?.error) {
        setError(result.error === "CredentialsSignin"
          ? "Email or password was not accepted. For a local setup, use the administrator credentials configured in moviehub/.env."
          : "The sign-in service could not complete the request. Restart the development server and check its terminal for errors.");
        setLoading(false);
        return;
      }
      window.location.assign(result?.url || callbackUrl);
    } catch {
      setError("Sign in is temporarily unavailable. Check the database connection and try again.");
      setLoading(false);
    }
  }
  return <section className="admin-login-card"><Link className="admin-brand" href="/" style={{ border: 0, height: "auto", padding: 0 }}><span className="admin-brand-mark">M</span><span>MovieHub <small>ADMINISTRATION</small></span></Link><h1>Welcome back</h1><p>Sign in with an active administrator account to continue to the control panel.</p><form onSubmit={submit}><div className="admin-field"><label htmlFor="admin-email">Email address</label><input id="admin-email" type="email" name="email" autoComplete="username" required/></div><div className="admin-field"><label htmlFor="admin-password">Password</label><input id="admin-password" type="password" name="password" autoComplete="current-password" required/></div>{error && <div className="admin-error" role="alert">{error}</div>}<button className="admin-primary" disabled={loading}>{loading ? "Signing in…" : "Sign in securely"}</button></form></section>;
}
