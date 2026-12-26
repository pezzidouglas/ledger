import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchHistory, fetchPeers, fetchResearch, prettyLabel } from "../api";
import type { PeerRow } from "../types";
import { useTerminal } from "../context/TerminalContext";
import {
  formatChange,
  formatCompact,
  formatMultiple,
  formatPct,
  formatPrice,
  formatYield,
  toneClass,
} from "../format";
import { CHART_RANGES, type HistoryPoint, type Quote } from "../types";
import { PriceChart } from "./PriceChart";
import { RangePills } from "./RangePills";
import { TickerActions } from "./TickerActions";

export function ResearchDrawer() {
  const { researchSymbol, closeResearch, openResearch } = useTerminal();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [peers, setPeers] = useState<PeerRow[]>([]);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [range, setRange] = useState("1Y");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!researchSymbol) {
      setQuote(null);
      setHistory([]);
      setError(null);
      return;
    }
    let cancelled = false;
    setQuote(null);
    setHistory([]);
    setPeers([]);
    setLoading(true);
    setError(null);
    fetchResearch(researchSymbol)
      .then((payload) => {
        if (!cancelled) {
          setQuote(payload);
          setPeers(payload.peers ?? []);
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
  }, [researchSymbol]);

  useEffect(() => {
    if (!researchSymbol) return;
    let cancelled = false;
    fetchPeers(researchSymbol)
      .then((payload) => {
        if (!cancelled && payload.peers) setPeers(payload.peers);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [researchSymbol]);

  useEffect(() => {
    if (!researchSymbol) return;
    let cancelled = false;
    fetchHistory(researchSymbol, range)
      .then((payload) => {
        if (!cancelled) setHistory(payload.points);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [researchSymbol, range]);

  if (!researchSymbol) return null;

  const catalogEntries = quote?.catalog
    ? Object.entries(quote.catalog).filter(([, value]) => value !== null && value !== "")
    : [];
  const weekPos = quote?.week52_position ?? 0;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="Close research"
        className="absolute inset-0 bg-black/50"
        onClick={closeResearch}
      />
      <aside className="relative flex h-full w-full max-w-2xl flex-col border-l border-rule bg-paper shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold">Research</p>
            <h2 className="font-mono text-2xl text-ink">{researchSymbol}</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {quote?.name || "Delayed quote · Yahoo Finance"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/research/${encodeURIComponent(researchSymbol)}`}
              className="rounded-md border border-rule px-2 py-1 text-sm text-ink-soft hover:text-ink"
              onClick={closeResearch}
            >
              Full view
            </Link>
            <button
              type="button"
              onClick={closeResearch}
              className="rounded-md border border-rule px-2 py-1 text-sm text-ink-soft hover:text-ink"
            >
              Close
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading && <p className="text-sm text-ink-soft">Loading quote and fundamentals…</p>}
          {error && <p className="text-sm text-down">{error}</p>}
          {quote && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-3xl tabular text-ink">{formatPrice(quote.price)}</p>
                  <p className={`font-mono text-sm tabular ${toneClass(quote.change_pct)}`}>
                    {formatChange(quote.change)} · {formatPct(quote.change_pct)}
                  </p>
                </div>
                <TickerActions symbol={researchSymbol} />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Metric label="Market cap" value={formatCompact(quote.market_cap)} />
                <Metric label="Volume" value={formatCompact(quote.volume)} />
                <Metric label="1M" value={formatPct(quote.return_1m)} tone={quote.return_1m} />
                <Metric label="1Y" value={formatPct(quote.return_1y)} tone={quote.return_1y} />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-ink-soft">
                  <span>52-week range</span>
                  <span className="font-mono">
                    {formatPrice(quote.week52_low)} – {formatPrice(quote.week52_high)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-paper-3">
                  <div
                    className="h-full rounded-full bg-gold"
                    style={{ width: `${Math.max(0, Math.min(100, weekPos))}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-ink-soft">Price history</p>
                  <RangePills ranges={CHART_RANGES} value={range} onChange={setRange} />
                </div>
                <PriceChart
                  points={history.map((point) => ({ t: point.t, value: point.close }))}
                />
              </div>

              <div>
                <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-ink-soft">
                  Valuation & fundamentals
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Metric label="P/E trailing" value={formatMultiple(quote.pe_trailing)} />
                  <Metric label="P/E forward" value={formatMultiple(quote.pe_forward)} />
                  <Metric label="Price/Sales" value={formatMultiple(quote.price_sales)} />
                  <Metric label="Price/Book" value={formatMultiple(quote.price_book)} />
                  <Metric label="EV/EBITDA" value={formatMultiple(quote.ev_ebitda)} />
                  <Metric label="Div yield" value={formatYield(quote.dividend_yield)} />
                  <Metric label="Beta" value={formatMultiple(quote.beta)} />
                  <Metric label="Profit margin" value={formatYield(quote.profit_margin)} />
                  <Metric label="Revenue growth" value={formatPct(quote.revenue_growth)} />
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-ink-soft">
                  Sector peers
                  {quote.peer_basis?.industry ? ` · ${quote.peer_basis.industry}` : ""}
                </p>
                {peers.length > 0 ? (
                  <div className="overflow-x-auto rounded-md border border-rule">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-paper-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                        <tr>
                          <th className="px-3 py-2 font-medium">Symbol</th>
                          <th className="px-3 py-2 font-medium">Price</th>
                          <th className="px-3 py-2 font-medium">1D</th>
                          <th className="px-3 py-2 font-medium">P/E</th>
                          <th className="px-3 py-2 font-medium">Yield</th>
                          <th className="px-3 py-2 font-medium"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {peers.map((peer) => (
                          <tr key={peer.symbol} className="border-t border-rule/80">
                            <td className="px-3 py-2">
                              <button
                                type="button"
                                className="font-mono text-gold"
                                onClick={() => openResearch(peer.symbol)}
                              >
                                {peer.symbol}
                              </button>
                              <p className="max-w-40 truncate text-xs text-ink-soft">{peer.name}</p>
                            </td>
                            <td className="px-3 py-2 font-mono tabular">{formatPrice(peer.price)}</td>
                            <td className={`px-3 py-2 font-mono tabular ${toneClass(peer.change_pct)}`}>
                              {formatPct(peer.change_pct)}
                            </td>
                            <td className="px-3 py-2 font-mono tabular">{formatMultiple(peer.pe_trailing)}</td>
                            <td className="px-3 py-2 font-mono tabular">{formatYield(peer.dividend_yield)}</td>
                            <td className="px-3 py-2">
                              <TickerActions symbol={peer.symbol} compact />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-ink-soft">
                    Peer set unavailable until the equity catalog is loaded, or this symbol has no industry match.
                  </p>
                )}
              </div>

              {catalogEntries.length > 0 && (
                <details className="rounded-md border border-rule p-3">
                  <summary className="cursor-pointer text-sm text-ink-soft">FinanceDatabase fields</summary>
                  <dl className="mt-3 space-y-2">
                    {catalogEntries.map(([key, value]) => (
                      <div key={key} className="border-b border-rule/60 pb-2">
                        <dt className="text-[11px] uppercase tracking-[0.14em] text-ink-soft">
                          {prettyLabel(key)}
                        </dt>
                        <dd className="mt-1 break-words text-sm text-ink">{String(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: number | null;
}) {
  return (
    <div className="rounded-md border border-rule bg-paper-2 px-3 py-2">
      <p className="text-[11px] uppercase tracking-[0.12em] text-ink-soft">{label}</p>
      <p className={`mt-1 font-mono text-sm tabular ${toneClass(tone)}`}>{value}</p>
    </div>
  );
}
