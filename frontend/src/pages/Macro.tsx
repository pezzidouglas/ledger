import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMacro } from "../api";
import { SiteHeader } from "../components/SiteHeader";
import { useTerminal } from "../context/TerminalContext";
import { formatPct, formatPrice, heatClass, toneClass } from "../format";
import type { MacroResponse } from "../types";

export function MacroPage() {
  const { openResearch } = useTerminal();
  const [data, setData] = useState<MacroResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMacro()
      .then((payload) => {
        setData(payload);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-svh bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <p className="text-[11px] uppercase tracking-[0.16em] text-gold">Macro map</p>
        <h1 className="font-serif text-3xl text-ink">Sectors, countries & top ETFs</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Sector and country performance from liquid ETFs, with representative leaders
          from FinanceDatabase and one-click jumps into the catalog.
        </p>

        {loading && <p className="mt-6 text-sm text-ink-soft">Loading macro snapshot…</p>}
        {error && <p className="mt-6 text-sm text-down">{error}</p>}

        {data && (
          <>
            <section className="mt-8">
              <h2 className="font-serif text-2xl text-ink">US sector ETFs</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {data.sectors.map((sector) => (
                  <article
                    key={sector.symbol}
                    className={`rounded-lg border border-rule p-4 ${heatClass(sector.change_pct)}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openResearch(sector.symbol)}
                        className="text-left"
                      >
                        <p className="font-mono text-gold">{sector.symbol}</p>
                        <p className="text-sm text-ink">{sector.name}</p>
                      </button>
                      <div className="text-right">
                        <p className="font-mono text-sm tabular">{formatPrice(sector.price)}</p>
                        <p className={`font-mono text-sm tabular ${toneClass(sector.change_pct)}`}>
                          {formatPct(sector.change_pct)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-soft">
                      <p>
                        1M <span className={`font-mono ${toneClass(sector.return_1m)}`}>{formatPct(sector.return_1m)}</span>
                      </p>
                      <p>
                        1Y <span className={`font-mono ${toneClass(sector.return_1y)}`}>{formatPct(sector.return_1y)}</span>
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {sector.leaders.map((leader) => (
                        <button
                          key={leader.symbol}
                          type="button"
                          onClick={() => openResearch(leader.symbol)}
                          className="rounded-md border border-rule bg-paper/40 px-2 py-1 font-mono text-xs text-ink"
                        >
                          {leader.symbol}{" "}
                          <span className={toneClass(leader.change_pct)}>{formatPct(leader.change_pct)}</span>
                        </button>
                      ))}
                    </div>
                    <Link
                      to={`/explorer/equities?country=United%20States&sector=${encodeURIComponent(sector.sector)}&primary=1`}
                      className="mt-3 inline-block text-xs text-gold"
                    >
                      Open {sector.sector} equities
                    </Link>
                  </article>
                ))}
              </div>
            </section>

            <section className="mt-10">
              <h2 className="font-serif text-2xl text-ink">Global / country ETFs</h2>
              <div className="mt-4 overflow-x-auto rounded-lg border border-rule">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-paper-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                    <tr>
                      {["ETF", "Market", "Price", "1D %", "1M %", "1Y %", "Catalog"].map((label) => (
                        <th key={label} className="px-3 py-2 font-medium">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.countries.map((item) => (
                      <tr key={item.symbol} className="border-t border-rule/80">
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            className="font-mono text-gold"
                            onClick={() => openResearch(item.symbol)}
                          >
                            {item.symbol}
                          </button>
                        </td>
                        <td className="px-3 py-2">
                          {item.name}
                          <p className="text-xs text-ink-soft">{item.region}</p>
                        </td>
                        <td className="px-3 py-2 font-mono tabular">{formatPrice(item.price)}</td>
                        <td className={`px-3 py-2 font-mono tabular ${toneClass(item.change_pct)}`}>
                          {formatPct(item.change_pct)}
                        </td>
                        <td className={`px-3 py-2 font-mono tabular ${toneClass(item.return_1m)}`}>
                          {formatPct(item.return_1m)}
                        </td>
                        <td className={`px-3 py-2 font-mono tabular ${toneClass(item.return_1y)}`}>
                          {formatPct(item.return_1y)}
                        </td>
                        <td className="px-3 py-2">
                          <Link
                            to={`/explorer/equities?country=${encodeURIComponent(item.country)}&primary=1`}
                            className="text-xs text-gold"
                          >
                            Equities
                          </Link>
                          {" · "}
                          <Link
                            to={`/explorer/etfs?q=${encodeURIComponent(item.symbol)}`}
                            className="text-xs text-gold"
                          >
                            ETFs
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mt-10">
              <h2 className="font-serif text-2xl text-ink">Top ETF categories</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data.etf_categories.map((item) => (
                  <article key={item.key} className="rounded-lg border border-rule bg-paper-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm text-ink">{item.label}</p>
                        <button
                          type="button"
                          className="font-mono text-gold"
                          onClick={() => openResearch(item.benchmark)}
                        >
                          {item.benchmark}
                        </button>
                      </div>
                      <p className={`font-mono text-sm tabular ${toneClass(item.change_pct)}`}>
                        {formatPct(item.change_pct)}
                      </p>
                    </div>
                    <p className="mt-2 text-xs text-ink-soft">
                      1M {formatPct(item.return_1m)} · 1Y {formatPct(item.return_1y)}
                      {item.catalog_count != null ? ` · ${item.catalog_count} catalog ETFs` : ""}
                    </p>
                    <Link
                      to={`/explorer/etfs?category_group=${encodeURIComponent(item.category_group)}`}
                      className="mt-3 inline-block text-xs text-gold"
                    >
                      Browse {item.category_group}
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
