"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RequireAuth } from "../AuthProvider";
import { supabase } from "../../lib/supabase";
import { BILL_STORAGE_KEY, formatMoney } from "../split";

export default function HistoryPage() {
  return (
    <RequireAuth>
      <History />
    </RequireAuth>
  );
}

function History() {
  const [splits, setSplits] = useState(null);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    supabase
      .from("splits")
      .select("id, title, total_cents, data, created_at")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        setSplits(data ?? []);
      });
  }, []);

  async function remove(split) {
    if (!confirm(`Delete "${split.title}" from your history? This can't be undone.`)) return;
    const { error } = await supabase.from("splits").delete().eq("id", split.id);
    if (error) return setError(error.message);
    setSplits((list) => list.filter((s) => s.id !== split.id));
  }

  // Put a saved split back into the splitter so it can be viewed or edited.
  function open(split) {
    const { people, items, taxPercent, tipPercent } = split.data;
    try {
      localStorage.setItem(BILL_STORAGE_KEY, JSON.stringify({ people, items, taxPercent, tipPercent }));
    } catch {}
    router.push("/");
  }

  return (
    <main className="page">
      <header className="top">
        <div>
          <h1>History</h1>
          <p className="muted">Every split you&apos;ve saved, newest first.</p>
        </div>
      </header>

      {error && <p className="error">Couldn&apos;t load your history: {error}</p>}
      {splits === null && <p className="muted">Loading…</p>}
      {splits?.length === 0 && !error && (
        <section className="card empty">
          <p>No saved splits yet.</p>
          <p className="muted small">
            Split a bill on the <Link href="/">Split</Link> page and press Save.
          </p>
        </section>
      )}

      <ul className="history">
        {splits?.map((s) => (
          <li key={s.id} className="card">
            <div className="history-head">
              <div>
                <h2>{s.title}</h2>
                <p className="muted small">
                  {new Date(s.created_at).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  {" · "}
                  {s.data.people.length} {s.data.people.length === 1 ? "person" : "people"}
                  {" · "}tax {s.data.taxPercent || 0}% · tip {s.data.tipPercent || 0}%
                </p>
              </div>
              <strong className="history-total">{formatMoney(s.total_cents)}</strong>
            </div>
            <ul className="history-people">
              {s.data.result.perPerson.map((p) => (
                <li key={p.id}>
                  <span>{p.name || "Unnamed"}</span>
                  <span>{formatMoney(p.total)}</span>
                </li>
              ))}
            </ul>
            <div className="row history-actions">
              <button className="secondary" onClick={() => open(s)}>Open in splitter</button>
              <button className="ghost" onClick={() => remove(s)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
