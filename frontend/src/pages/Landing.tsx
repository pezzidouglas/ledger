import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchClasses, formatCount } from "../api";
import { SiteHeader } from "../components/SiteHeader";
import type { AssetClassInfo } from "../types";

const MODULES = [
  {
    label: "Symbol explorer",
    to: "/explorer/equities",
    detail: "300k+ symbols across seven asset classes, filters, search, and CSV export.",
  },
  {
    label: "Real estate screener",
    to: "/real-estate",
    detail: "US REITs, homebuilders, and construction names with live valuation metrics.",
  },
  {
    label: "Watchlist & compare",
    to: "/watchlist",
    detail: "Persistent desk list plus a five-ticker normalized performance comparator.",
  },
  {
    label: "Macro map",
    to: "/macro",
    detail: "Sector ETFs, country snapshots, and category benchmarks with catalog jumps.",
  },
];

export function Landing() {
  const [classes, setClasses] = useState<AssetClassInfo[]>([]);

  useEffect(() => {
    fetchClasses()
      .then(setClasses)
      .catch(() => setClasses([]));
  }, []);

  return (
    <div className="min-h-svh bg-paper">
      <SiteHeader />
      <main>
        <section className="border-b border-rule">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
                Free delayed market data · no API key
              </p>
              <h1 className="mt-3 max-w-xl font-serif text-4xl leading-[1.08] text-ink sm:text-5xl">
                A market research terminal on top of 300,000+ instruments.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                Ledger keeps the FinanceDatabase explorer — all seven asset classes,
                native filters, search, and CSV export — and adds quotes, charts,
                valuation multiples, a US real-estate screener, a watchlist
                comparator, and a macro map.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/explorer/equities"
                  className="inline-flex items-center rounded-md bg-gold px-4 py-2.5 text-sm font-medium text-paper hover:bg-oxblood-deep"
                >
                  Open the explorer
                </Link>
                <Link
                  to="/macro"
                  className="inline-flex items-center rounded-md border border-rule px-4 py-2.5 text-sm text-ink hover:bg-paper-2"
                >
                  Macro map
                </Link>
              </div>
              <p className="mt-6 max-w-lg text-sm text-ink-soft">
                Quotes and history come from Yahoo Finance via yfinance, cached in
                memory. Missing data shows as —. The first catalog query for each
                asset class can take 10–30 seconds while FinanceDatabase downloads.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 self-start">
              {(classes.length ? classes : fallbackCards).map((item) => (
                <Link
                  key={item.key}
                  to={`/explorer/${item.key}`}
                  className="rounded-lg border border-rule bg-paper-2 p-4 no-underline transition hover:border-gold-soft"
                >
                  <p className="font-mono text-2xl text-ink">
                    {formatCount(item.row_count ?? item.published_count)}
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">{item.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    {item.description}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-rule">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <h2 className="font-serif text-3xl text-ink">Four desks, one catalog</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {MODULES.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="rounded-lg border border-rule bg-paper-2 p-5 no-underline hover:border-gold-soft"
                >
                  <p className="font-serif text-xl text-ink">{item.label}</p>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.detail}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <h2 className="font-serif text-3xl text-ink">Start from a known-good query</h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-soft">
              These links open the explorer with real FinanceDatabase filters already applied.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <Link
                to="/explorer/equities?country=United%20States&industry=Insurance&primary=1"
                className="rounded-lg border border-rule bg-paper p-5 no-underline hover:bg-paper-2"
              >
                <p className="font-serif text-xl text-ink">US insurance equities</p>
                <p className="mt-2 text-sm text-ink-soft">Equities · United States · Insurance</p>
              </Link>
              <Link
                to="/real-estate"
                className="rounded-lg border border-rule bg-paper p-5 no-underline hover:bg-paper-2"
              >
                <p className="font-serif text-xl text-ink">US REITs & homebuilders</p>
                <p className="mt-2 text-sm text-ink-soft">Live screener · PLD, DHI, and peers</p>
              </Link>
              <Link
                to="/explorer/etfs?category_group=Fixed%20Income"
                className="rounded-lg border border-rule bg-paper p-5 no-underline hover:bg-paper-2"
              >
                <p className="font-serif text-xl text-ink">Fixed-income ETFs</p>
                <p className="mt-2 text-sm text-ink-soft">ETFs · category group Fixed Income</p>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Built on{" "}
            <a
              href="https://github.com/JerBouma/FinanceDatabase"
              className="text-ink underline decoration-rule underline-offset-2"
            >
              FinanceDatabase
            </a>{" "}
            by Jeroen Bouma, with delayed quotes from Yahoo Finance.
          </p>
          <p>No Finance Toolkit, FMP, or paid market-data key required.</p>
        </div>
      </footer>
    </div>
  );
}

const fallbackCards: AssetClassInfo[] = [
  {
    key: "equities",
    label: "Equities",
    description: "Public company shares, classified with GICS sector and industry.",
    filters: [],
    table_columns: [],
    supports_primary_listing: true,
    published_count: 160869,
    loaded: false,
    loading: false,
    row_count: null,
    error: null,
  },
  {
    key: "etfs",
    label: "ETFs",
    description: "Exchange-traded funds by category group, category, and family.",
    filters: [],
    table_columns: [],
    supports_primary_listing: true,
    published_count: 36483,
    loaded: false,
    loading: false,
    row_count: null,
    error: null,
  },
  {
    key: "funds",
    label: "Funds",
    description: "Mutual funds and similar vehicles, grouped by family and category.",
    filters: [],
    table_columns: [],
    supports_primary_listing: true,
    published_count: 57853,
    loaded: false,
    loading: false,
    row_count: null,
    error: null,
  },
  {
    key: "indices",
    label: "Indices",
    description: "Market, sector, and strategy indices across global exchanges.",
    filters: [],
    table_columns: [],
    supports_primary_listing: false,
    published_count: 91181,
    loaded: false,
    loading: false,
    row_count: null,
    error: null,
  },
  {
    key: "currencies",
    label: "Currencies",
    description: "FX pairs with base and quote currency metadata.",
    filters: [],
    table_columns: [],
    supports_primary_listing: false,
    published_count: 2556,
    loaded: false,
    loading: false,
    row_count: null,
    error: null,
  },
  {
    key: "cryptos",
    label: "Cryptocurrencies",
    description: "Digital assets quoted in fiat and other currencies.",
    filters: [],
    table_columns: [],
    supports_primary_listing: false,
    published_count: 3367,
    loaded: false,
    loading: false,
    row_count: null,
    error: null,
  },
  {
    key: "moneymarkets",
    label: "Money Markets",
    description: "Short-term debt vehicles and money-market funds.",
    filters: [],
    table_columns: [],
    supports_primary_listing: false,
    published_count: 1367,
    loaded: false,
    loading: false,
    row_count: null,
    error: null,
  },
];
