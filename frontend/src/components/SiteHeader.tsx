import { useState, type FormEvent } from "react";
import { Link, NavLink } from "react-router-dom";
import { useTerminal } from "../context/TerminalContext";

const NAV = [
  { to: "/", label: "Overview", end: true },
  { to: "/explorer/equities", label: "Explorer" },
  { to: "/real-estate", label: "Real Estate" },
  { to: "/watchlist", label: "Watchlist" },
  { to: "/macro", label: "Macro" },
];

export function SiteHeader() {
  const { openResearch, watchlist, compare } = useTerminal();
  const [draft, setDraft] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const ticker = draft.trim().toUpperCase();
    if (!ticker) return;
    openResearch(ticker);
    setDraft("");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="flex items-baseline gap-2 no-underline">
            <span className="font-serif text-xl tracking-tight text-ink">Ledger</span>
            <span className="hidden text-xs uppercase tracking-[0.18em] text-ink-soft sm:inline">
              Market Research Terminal
            </span>
          </Link>
          <p className="font-mono text-[11px] text-ink-soft lg:hidden">
            {watchlist.length} watch · {compare.length}/5 compare
          </p>
        </div>
        <nav className="flex flex-wrap items-center gap-4 text-sm">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? "text-gold" : "text-ink-soft hover:text-ink"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <form onSubmit={onSubmit} className="flex min-w-0 items-center gap-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Quote AAPL, PLD…"
            className="h-9 w-full min-w-40 rounded-md border border-rule bg-paper-2 px-3 font-mono text-sm outline-none focus:border-gold lg:w-48"
          />
          <button
            type="submit"
            className="h-9 rounded-md bg-gold px-3 text-sm font-medium text-paper"
          >
            Open
          </button>
        </form>
      </div>
    </header>
  );
}
