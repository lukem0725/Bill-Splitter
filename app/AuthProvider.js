"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isConfigured, supabase } from "../lib/supabase";

const AuthContext = createContext({ user: null, loading: true });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isConfigured);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>;
}

// Wrap a page so only signed-in users see it; everyone else goes to /login.
export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isConfigured && !loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, user, router, pathname]);

  if (!isConfigured) return <SetupNotice />;
  if (loading || !user) {
    return (
      <main className="page">
        <p className="muted">Loading…</p>
      </main>
    );
  }
  return children;
}

export function SetupNotice() {
  return (
    <main className="page narrow">
      <section className="card">
        <h1>Connect Supabase</h1>
        <p>
          This app needs a Supabase project for logins and saved history. Copy{" "}
          <code>.env.local.example</code> to <code>.env.local</code>, fill in your project URL and
          publishable key, then restart <code>npm run dev</code>. The README has the full steps.
        </p>
      </section>
    </main>
  );
}
