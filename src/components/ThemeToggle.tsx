"use client";
export function ThemeToggle() {
  return (
    <button type="button" className="ghost" onClick={() => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch {}
    }}>Light / Dark</button>
  );
}
