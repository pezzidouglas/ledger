import { useEffect, useState, type FormEvent } from "react";
import { fetchCompare, fetchWatchlist } from "../api";
import { MultiLineChart, SERIES_COLORS } from "../components/PriceChart";
import { RangePills } from "../components/RangePills";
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
import {
  COMPARE_RANGES,
  type CompareMetric,
  type CompareResponse,
  type WatchlistRow,
} from "../types";

export function WatchlistPage() {
  const { watchlist, compare, addWatch, removeWatch, openResearch, setCompare } =
    useTerminal();
  const [rows, setRows] = useState<WatchlistRow[]>([]);
  const [compareData, setCompareData] = useState<CompareResponse | null>(null);
  const [range, setRange] = useState("1Y");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchWatchlist(watchlist)
      .then((payload) => {
        if (!cancelled) {
          setRows(payload);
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
  }, [watchlist]);

  useEffect(() => {
    if (!compare.length) {
      setCompareData(null);
      return;
    }
    let cancelled = false;
    fetchCompare(compare, range)
      .then((payload) => {
        if (!cancelled) setCompareData(payload);
      })
      .catch(() => {
        if (!cancelled) setCompareData(null);
      });
    return () => {
      cancelled = true;
    };
  }, [compare, range]);

  function onAdd(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    addWatch(draft);
    setDraft("");
  }

  return (
    <div className="min-h-svh bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <p className="text-[11px] uppercase tracking-[0.16em] text-gold">Desk</p>
        <h1 className="font-serif text-3xl text-ink">Watchlist & comparator</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Watchlist is stored in this browser. Compare up to five tickers on a
          normalized performance chart and a side-by-side fundamentals table.
        </p>

        <form onSubmit={onAdd} className="mt-5 flex gap-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Add ticker"
            className="h-10 w-48 rounded-md border border-rule bg-paper-2 px-3 font-mono text-sm outline-none focus:border-gold"
          />
          <button type="submit" className="rounded-md bg-gold px-3 text-sm font-medium text-paper">
            Add to watchlist
          </button>
        </form>

        <div className="mt-4 overflow-hidden rounded-lg border border-rule">
          {error && <p className="px-4 py-6 text-sm text-down">{error}</p>}
          {loading && <p className="px-4 py-6 text-sm text-ink-soft">Loading watchlist quotes…</p>}
          {!loading && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-paper-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                  <tr>
                    {["Symbol", "Price", "1D %", "1M %", "1Y %", "Mkt cap", "P/E", "Yield", ""].map(
                      (label) => (
                        <th key={label} className="px-3 py-2 font-medium">
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.symbol}
                      className="cursor-pointer border-t border-rule/80 hover:bg-paper-2"
                      onClick={() => openResearch(row.symbol)}
                    >
                      <td className="px-3 py-2">
                        <p className="font-mono text-gold">{row.symbol}</p>
                        <p className="text-xs text-ink-soft">{row.name || "—"}</p>
                      </td>
                      <td className="px-3 py-2 font-mono tabular">{formatPrice(row.price)}</td>
                      <td className={`px-3 py-2 font-mono tabular ${toneClass(row.change_pct)}`}>
                        {formatPct(row.change_pct)}
                      </td>
                      <td className={`px-3 py-2 font-mono tabular ${toneClass(row.return_1m)}`}>
                        {formatPct(row.return_1m)}
                      </td>
                      <td className={`px-3 py-2 font-mono tabular ${toneClass(row.return_1y)}`}>
                        {formatPct(row.return_1y)}
                      </td>
                      <td className="px-3 py-2 font-mono tabular">{formatCompact(row.market_cap)}</td>
                      <td className="px-3 py-2 font-mono tabular">{formatMultiple(row.pe_trailing)}</td>
                      <td className="px-3 py-2 font-mono tabular">{formatYield(row.dividend_yield)}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <TickerActions symbol={row.symbol} compact />
                          <button
                            type="button"
                            className="text-xs text-ink-soft hover:text-down"
                            onClick={(event) => {
                              event.stopPropagation();
                              removeWatch(row.symbol);
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <section className="mt-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-serif text-2xl text-ink">Side-by-side comparator</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {compare.length
                  ? `${compare.join(" · ")} · base = 100`
                  : "Use Compare on any ticker to add it here (max 5)."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <RangePills ranges={COMPARE_RANGES} value={range} onChange={setRange} />
              {compare.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCompare([])}
                  className="rounded-md border border-rule px-2 py-1 text-xs text-ink-soft"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-rule bg-paper-2 p-4">
            <MultiLineChart
              series={compare.map((symbol, index) => ({
                key: symbol,
                color: SERIES_COLORS[index % SERIES_COLORS.length],
                points: (compareData?.series[symbol] ?? []).map((point) => ({
                  t: point.t,
                  value: point.value,
                })),
              }))}
            />
          </div>

          {compareData && compareData.metrics.length > 0 && (
            <div className="mt-4 overflow-x-auto rounded-lg border border-rule">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-paper-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                  <tr>
                    <th className="px-3 py-2 font-medium">Metric</th>
                    {compareData.metrics.map((item) => (
                      <th key={item.symbol} className="px-3 py-2 font-medium">
                        <button
                          type="button"
                          className="font-mono text-gold"
                          onClick={() => openResearch(item.symbol)}
                        >
                          {item.symbol}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ["Price", (item: CompareMetric) => formatPrice(item.price)],
                      ["1D %", (item: CompareMetric) => formatPct(item.change_pct)],
                      ["1M %", (item: CompareMetric) => formatPct(item.return_1m)],
                      ["1Y %", (item: CompareMetric) => formatPct(item.return_1y)],
                      ["Market cap", (item: CompareMetric) => formatCompact(item.market_cap)],
                      ["P/E trailing", (item: CompareMetric) => formatMultiple(item.pe_trailing)],
                      ["P/E forward", (item: CompareMetric) => formatMultiple(item.pe_forward)],
                      ["P/S", (item: CompareMetric) => formatMultiple(item.price_sales)],
                      ["P/B", (item: CompareMetric) => formatMultiple(item.price_book)],
                      ["EV/EBITDA", (item: CompareMetric) => formatMultiple(item.ev_ebitda)],
                      ["Yield", (item: CompareMetric) => formatYield(item.dividend_yield)],
                      ["Beta", (item: CompareMetric) => formatMultiple(item.beta)],
                      ["Margin", (item: CompareMetric) => formatYield(item.profit_margin)],
                      ["Rev growth", (item: CompareMetric) => formatPct(item.revenue_growth)],
                    ] as [string, (item: CompareMetric) => string][]
                  ).map(([label, render]) => (
                    <tr key={label} className="border-t border-rule/80">
                      <td className="px-3 py-2 text-ink-soft">{label}</td>
                      {compareData.metrics.map((item) => (
                        <td key={item.symbol} className="px-3 py-2 font-mono tabular">
                          {render(item)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
