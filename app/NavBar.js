"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { supabase } from "../lib/supabase";
import ThemeToggle from "./ThemeToggle";

export default function NavBar() {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const link = (href, label) => (
    <Link href={href} className={`navlink ${pathname === href ? "active" : ""}`}>
      {label}
    </Link>
  );

  return (
    <nav className="nav">
      <div className="nav-inner">
        <div className="row">
          <span className="brand">Bill Splitter</span>
          {user && link("/", "Split")}
          {user && link("/history", "History")}
        </div>
        <div className="row">
          <ThemeToggle />
          {user && (
            <>
              <span className="muted small nav-email" title={user.email}>
                {user.email}
              </span>
              <button className="ghost" onClick={signOut}>
                Sign out
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
