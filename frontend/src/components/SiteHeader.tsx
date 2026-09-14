import { Link, NavLink } from "react-router-dom";

export function SiteHeader() {
  return (
    <header className="border-b border-rule bg-paper/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-baseline gap-2 no-underline">
          <span className="font-serif text-xl tracking-tight text-ink">
            Ledger
          </span>
          <span className="hidden text-xs uppercase tracking-[0.18em] text-ink-soft sm:inline">
            FinanceDatabase
          </span>
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? "text-oxblood" : "text-ink-soft hover:text-ink"
            }
          >
            Overview
          </NavLink>
          <NavLink
            to="/explorer/equities"
            className={({ isActive }) =>
              isActive ? "text-oxblood" : "text-ink-soft hover:text-ink"
            }
          >
            Explorer
          </NavLink>
          <a
            href="https://github.com/JerBouma/FinanceDatabase"
            target="_blank"
            rel="noreferrer"
            className="text-ink-soft hover:text-ink"
          >
            Package
          </a>
        </nav>
      </div>
    </header>
  );
}
