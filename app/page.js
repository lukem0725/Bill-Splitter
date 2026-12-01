"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BILL_STORAGE_KEY as STORAGE_KEY, computeSplit, formatMoney } from "./split";
import { RequireAuth } from "./AuthProvider";
import { supabase } from "../lib/supabase";

const TIP_PRESETS = [0, 15, 18, 20];

let nextId = 1;
const uid = () => `${Date.now().toString(36)}-${nextId++}`;

function freshState() {
  const a = { id: uid(), name: "Alex" };
  const b = { id: uid(), name: "Sam" };
  return {
    people: [a, b],
    items: [{ id: uid(), name: "", price: "", sharedBy: [a.id, b.id] }],
    taxPercent: "8",
    tipPercent: "18",
  };
}

export default function Home() {
  return (
    <RequireAuth>
      <Splitter />
    </RequireAuth>
  );
}

function Splitter() {
  const [state, setState] = useState(null);
  const [newPerson, setNewPerson] = useState("");
  const [title, setTitle] = useState("");
  const [saveStatus, setSaveStatus] = useState({ kind: "idle", message: "" });
  const loaded = useRef(false);

  // Load saved bill (or start fresh) once, in the browser only.
  useEffect(() => {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {}
    setState(saved && Array.isArray(saved.people) ? saved : freshState());
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (!loaded.current || !state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const result = useMemo(() => (state ? computeSplit(state) : null), [state]);

  if (!state) return <main className="page" />;

  const { people, items, taxPercent, tipPercent } = state;
  const update = (patch) => setState((s) => ({ ...s, ...patch }));

  // ---- people ----
  function addPerson(e) {
    e.preventDefault();
    const name = newPerson.trim() || `Person ${people.length + 1}`;
    const person = { id: uid(), name };
    setState((s) => ({
      ...s,
      people: [...s.people, person],
      // New people join every item by default.
      items: s.items.map((it) => ({ ...it, sharedBy: [...it.sharedBy, person.id] })),
    }));
    setNewPerson("");
  }
  function renamePerson(id, name) {
    update({ people: people.map((p) => (p.id === id ? { ...p, name } : p)) });
  }
  function removePerson(id) {
    update({
      people: people.filter((p) => p.id !== id),
      items: items.map((it) => ({ ...it, sharedBy: it.sharedBy.filter((x) => x !== id) })),
    });
  }

  // ---- items ----
  function addItem() {
    update({
      items: [...items, { id: uid(), name: "", price: "", sharedBy: people.map((p) => p.id) }],
    });
  }
  function editItem(id, patch) {
    update({ items: items.map((it) => (it.id === id ? { ...it, ...patch } : it)) });
  }
  function removeItem(id) {
    update({ items: items.filter((it) => it.id !== id) });
  }
  function toggleSharer(item, personId) {
    const has = item.sharedBy.includes(personId);
    editItem(item.id, {
      sharedBy: has ? item.sharedBy.filter((x) => x !== personId) : [...item.sharedBy, personId],
    });
  }
  function setEveryone(item, on) {
    editItem(item.id, { sharedBy: on ? people.map((p) => p.id) : [] });
  }

  function reset() {
    if (confirm("Clear this bill and start over?")) {
      setState(freshState());
      setTitle("");
      setSaveStatus({ kind: "idle", message: "" });
    }
  }

  // ---- save to history ----
  async function save(e) {
    e.preventDefault();
    setSaveStatus({ kind: "saving", message: "Saving…" });
    const { error } = await supabase.from("splits").insert({
      title: title.trim() || `Bill on ${new Date().toLocaleDateString()}`,
      total_cents: result.total,
      data: {
        people,
        items,
        taxPercent,
        tipPercent,
        result: {
          subtotal: result.subtotal,
          tax: result.tax,
          tip: result.tip,
          total: result.total,
          perPerson: result.perPerson.map(({ id, name, subtotal, tax, tip, total }) => ({
            id, name, subtotal, tax, tip, total,
          })),
        },
      },
    });
    if (error) setSaveStatus({ kind: "error", message: `Couldn't save: ${error.message}` });
    else setSaveStatus({ kind: "saved", message: "Saved to your history." });
  }

  return (
    <main className="page">
      <header className="top">
        <div>
          <h1>Bill Splitter</h1>
          <p className="muted">Add who&apos;s at the table, list what was ordered, and see who owes what.</p>
        </div>
        <button className="ghost" onClick={reset}>Start over</button>
      </header>

      <div className="layout">
        <div className="col">
          {/* People */}
          <section className="card">
            <h2>People</h2>
            <ul className="people">
              {people.map((p) => (
                <li key={p.id}>
                  <input
                    aria-label="Name"
                    value={p.name}
                    onChange={(e) => renamePerson(p.id, e.target.value)}
                  />
                  <button
                    className="icon"
                    aria-label={`Remove ${p.name}`}
                    onClick={() => removePerson(p.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <form className="row" onSubmit={addPerson}>
              <input
                placeholder="Add a name"
                value={newPerson}
                onChange={(e) => setNewPerson(e.target.value)}
              />
              <button type="submit">Add</button>
            </form>
          </section>

          {/* Items */}
          <section className="card">
            <h2>Items</h2>
            {items.length === 0 && <p className="muted">No items yet.</p>}
            <ul className="items">
              {items.map((item) => {
                const all = people.length > 0 && people.every((p) => item.sharedBy.includes(p.id));
                return (
                  <li key={item.id} className="item">
                    <div className="row">
                      <input
                        className="grow"
                        placeholder="Item (e.g. Pizza)"
                        value={item.name}
                        onChange={(e) => editItem(item.id, { name: e.target.value })}
                      />
                      <div className="money">
                        <span>$</span>
                        <input
                          inputMode="decimal"
                          placeholder="0.00"
                          value={item.price}
                          onChange={(e) => editItem(item.id, { price: e.target.value })}
                        />
                      </div>
                      <button
                        className="icon"
                        aria-label="Remove item"
                        onClick={() => removeItem(item.id)}
                      >
                        ×
                      </button>
                    </div>
                    <div className="chips">
                      <span className="muted small">Shared by</span>
                      <button
                        className={`chip ${all ? "on" : ""}`}
                        onClick={() => setEveryone(item, !all)}
                      >
                        Everyone
                      </button>
                      {people.map((p) => (
                        <button
                          key={p.id}
                          className={`chip ${item.sharedBy.includes(p.id) ? "on" : ""}`}
                          onClick={() => toggleSharer(item, p.id)}
                        >
                          {p.name || "Unnamed"}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
            <button className="secondary" onClick={addItem}>+ Add item</button>
          </section>

          {/* Tax & tip */}
          <section className="card">
            <h2>Tax &amp; tip</h2>
            <div className="row">
              <label className="field">
                <span>Tax %</span>
                <input
                  inputMode="decimal"
                  value={taxPercent}
                  onChange={(e) => update({ taxPercent: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Tip %</span>
                <input
                  inputMode="decimal"
                  value={tipPercent}
                  onChange={(e) => update({ tipPercent: e.target.value })}
                />
              </label>
            </div>
            <div className="chips">
              <span className="muted small">Quick tip</span>
              {TIP_PRESETS.map((t) => (
                <button
                  key={t}
                  className={`chip ${String(t) === String(tipPercent) ? "on" : ""}`}
                  onClick={() => update({ tipPercent: String(t) })}
                >
                  {t}%
                </button>
              ))}
            </div>
            <p className="muted small">Tax and tip are split in proportion to what each person ordered.</p>
          </section>
        </div>

        {/* Summary */}
        <aside className="card summary">
          <h2>Who owes what</h2>
          {result.unassigned > 0 && (
            <p className="warn">
              {formatMoney(result.unassigned)} of items aren&apos;t shared by anyone yet.
            </p>
          )}
          <ul className="owes">
            {result.perPerson.map((p) => (
              <li key={p.id}>
                <div className="owes-head">
                  <strong>{p.name || "Unnamed"}</strong>
                  <strong>{formatMoney(p.total)}</strong>
                </div>
                <div className="muted small">
                  {formatMoney(p.subtotal)} food · {formatMoney(p.tax)} tax · {formatMoney(p.tip)} tip
                </div>
              </li>
            ))}
            {people.length === 0 && <li className="muted">Add someone to split with.</li>}
          </ul>
          <dl className="totals">
            <div><dt>Subtotal</dt><dd>{formatMoney(result.subtotal)}</dd></div>
            <div><dt>Tax</dt><dd>{formatMoney(result.tax)}</dd></div>
            <div><dt>Tip</dt><dd>{formatMoney(result.tip)}</dd></div>
            <div className="grand"><dt>Total</dt><dd>{formatMoney(result.total)}</dd></div>
          </dl>

          <form className="save" onSubmit={save}>
            <input
              aria-label="Name this bill"
              placeholder="Name this bill (optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button type="submit" disabled={result.total === 0 || saveStatus.kind === "saving"}>
              Save
            </button>
          </form>
          {saveStatus.message && (
            <p className={`small save-status ${saveStatus.kind === "error" ? "error" : "muted"}`}>
              {saveStatus.message}
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}
