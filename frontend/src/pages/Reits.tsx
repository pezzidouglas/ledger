import { useEffect, useState } from "react";
import { fetchScreener, screenerExportUrl } from "../api";
import { SiteHeader } from "../components/SiteHeader";
import { TickerActions } from "../components/TickerActions";
import { useTerminal } from "../context/TerminalContext";
import {
  formatCompact,
  formatMultiple,
  formatPct,
  formatPrice,
  formatYield,
  toneClass,
} from "../format";
import type { ScreenerResponse } from "../types";

const FALLBACK_CATEGORIES = [
  { key: "all", label: "All Real Estate" },
  { key: "reits", label: "REITs" },
  { key: "homebuilders", label: "Homebuilders" },
  { key: "building", label: "Building Materials & Construction" },
  { key: "commercial", label: "Commercial / Industrial" },
];

const COLUMNS: { key: string; label: string }[] = [
  { key: "symbol", label: "Symbol" },
  { key: "price", label: "Price" },
  { key: "change_pct", label: "1D %" },
  { key: "return_1y", label: "1Y %" },
  { key: "market_cap", label: "Mkt cap" },
  { key: "pe_trailing", label: "P/E" },
  { key: "dividend_yield", label: "Yield" },
  { key: "price_book", label: "P/B" },
  { key: "week52_position", label: "52W pos" },
];

export function ReitsPage() {
  const { openResearch } = useTerminal();
  const [category, setCategory] = useState("all");
  const [universe, setUniverse] = useState("liquid");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("market_cap");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ScreenerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchScreener({
      category,
      universe,
      q: query,
      sort,
      order,
      page,
      page_size: 80,
    })
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [category, universe, query, sort, order, page]);

  const categories = data?.categories?.length ? data.categories : FALLBACK_CATEGORIES;
  const csvHref = screenerExportUrl({ category, universe, q: query, sort, order });

  function toggleSort(key: string) {
    if (sort === key) {
      setOrder((current) => (current === "desc" ? "asc" : "desc"));
    } else {
      setSort(key);
      setOrder(key === "symbol" ? "asc" : "desc");
    }
    setPage(1);
  }

  return (
    <div className="min-h-svh bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold">US real estate desk</p>
            <h1 className="font-serif text-3xl text-ink">REITs, homebuilders & construction</h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-soft">
              Liquid US names load first with live metrics. Switch to the FinanceDatabase
              universe for the broader Real Estate, REIT, homebuilding, and construction catalog.
            </p>
          </div>
          <a
            href={csvHref}
            className="inline-flex rounded-md bg-gold px-3 py-2 text-sm font-medium text-paper"
          >
            Export CSV
          </a>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setCategory(item.key);
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1.5 text-sm ${
                category === item.key
                  ? "border-gold bg-gold text-paper"
                  : "border-rule bg-paper-2 text-ink hover:border-gold-soft"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-lg border border-rule bg-paper-2 p-4 md:flex-row md:items-end">
          <div className="min-w-0 flex-1">
            <label className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-ink-soft">
              Filter symbol, name, or industry
            </label>
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-md border border-rule bg-paper px-3 text-sm outline-none focus:border-gold"
              placeholder="PLD, homebuilder, industrial REIT…"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={universe === "catalog"}
              onChange={(event) => {
                setUniverse(event.target.checked ? "catalog" : "liquid");
                setPage(1);
              }}
            />
            Full FinanceDatabase universe
          </label>
        </div>

        <p className="mt-4 text-sm text-ink-soft">
          {loading
            ? "Loading live real-estate metrics…"
            : error
              ? "The screener did not complete."
              : `${data?.total ?? 0} names · ${universe === "liquid" ? "liquid set" : "catalog universe"}`}
        </p>

        <div className="mt-3 overflow-hidden rounded-lg border border-rule">
          {error && <p className="px-4 py-8 text-center text-sm text-down">{error}</p>}
          {!error && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-paper-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                  <tr>
                    {COLUMNS.map((column) => (
                      <th key={column.key} className="px-3 py-2 font-medium">
                        <button type="button" onClick={() => toggleSort(column.key)}>
                          {column.label}
                          {sort === column.key ? (order === "desc" ? " ↓" : " ↑") : ""}
                        </button>
                      </th>
                    ))}
                    <th className="px-3 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.rows ?? []).map((row) => (
                    <tr
                      key={row.symbol}
                      className="cursor-pointer border-t border-rule/80 hover:bg-paper-2"
                      onClick={() => openResearch(row.symbol)}
                    >
                      <td className="px-3 py-2">
                        <p className="font-mono text-gold">{row.symbol}</p>
                        <p className="max-w-48 truncate text-xs text-ink-soft">{row.name || row.industry || "—"}</p>
                      </td>
                      <td className="px-3 py-2 font-mono tabular">{formatPrice(row.price)}</td>
                      <td className={`px-3 py-2 font-mono tabular ${toneClass(row.change_pct)}`}>
                        {formatPct(row.change_pct)}
                      </td>
                      <td className={`px-3 py-2 font-mono tabular ${toneClass(row.return_1y)}`}>
                        {formatPct(row.return_1y)}
                      </td>
                      <td className="px-3 py-2 font-mono tabular">{formatCompact(row.market_cap)}</td>
                      <td className="px-3 py-2 font-mono tabular">{formatMultiple(row.pe_trailing)}</td>
                      <td className="px-3 py-2 font-mono tabular">{formatYield(row.dividend_yield)}</td>
                      <td className="px-3 py-2 font-mono tabular">{formatMultiple(row.price_book)}</td>
                      <td className="px-3 py-2 font-mono tabular">
                        {row.week52_position == null ? "—" : `${row.week52_position.toFixed(0)}%`}
                      </td>
                      <td className="px-3 py-2">
                        <TickerActions symbol={row.symbol} compact />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-md border border-rule px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <p className="font-mono text-xs text-ink-soft">
            Page {page} of {data?.pages ?? 1}
          </p>
          <button
            type="button"
            disabled={page >= (data?.pages ?? 1) || loading}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-md border border-rule px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </main>
    </div>
  );
}
