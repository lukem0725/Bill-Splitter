"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { isConfigured, supabase } from "../../lib/supabase";
import { SetupNotice, useAuth } from "../AuthProvider";

function LoginForm() {
  const [mode, setMode] = useState("signin"); // or "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const nextParam = params.get("next");
  const next = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [loading, user, router, next]);

  const signup = mode === "signup";

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const creds = { email: email.trim(), password };
    const { data, error } = signup
      ? await supabase.auth.signUp(creds)
      : await supabase.auth.signInWithPassword(creds);
    setBusy(false);
    if (error) return setError(error.message);
    if (signup && !data.session) {
      // Only happens if "Confirm email" is still switched on in Supabase.
      return setError(
        "Account created, but Supabase wants the email confirmed first. Turn off Confirm email in your Supabase Auth settings, then sign in."
      );
    }
    router.replace(next);
  }

  return (
    <main className="page narrow">
      <section className="card">
        <h1>{signup ? "Create an account" : "Sign in"}</h1>
        <p className="muted">
          {signup
            ? "Sign up to save your splits and see them later."
            : "Sign in to split bills and see your saved history."}
        </p>
        <form className="stack" onSubmit={submit}>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="muted small switch">
          {signup ? "Already have an account?" : "New here?"}{" "}
          <button
            className="link"
            onClick={() => {
              setMode(signup ? "signin" : "signup");
              setError("");
            }}
          >
            {signup ? "Sign in" : "Create an account"}
          </button>
        </p>
      </section>
    </main>
  );
}

export default function LoginPage() {
  if (!isConfigured) return <SetupNotice />;
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
