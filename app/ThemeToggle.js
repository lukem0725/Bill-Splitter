"use client";

import { useEffect, useState } from "react";

const KEY = "bill-splitter-theme";
const ORDER = ["system", "light", "dark"];
const LABELS = { system: "Theme: Auto", light: "Theme: Light", dark: "Theme: Dark" };

export default function ThemeToggle() {
  const [theme, setTheme] = useState("system");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "light" || saved === "dark") setTheme(saved);
    } catch {}
  }, []);

  function cycle() {
    const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
    setTheme(next);
    const root = document.documentElement;
    if (next === "system") delete root.dataset.theme;
    else root.dataset.theme = next;
    try {
      if (next === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch {}
  }

  return (
    <button className="ghost" onClick={cycle} title="Switch between auto, light and dark">
      {LABELS[theme]}
    </button>
  );
}
