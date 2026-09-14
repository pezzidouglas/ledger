import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchClasses, formatCount } from "../api";
import { SiteHeader } from "../components/SiteHeader";
import type { AssetClassInfo } from "../types";

const EXAMPLES = [
  {
    label: "US insurance equities",
    to: "/explorer/equities?country=United%20States&industry=Insurance&primary=1",
    detail: "Equities · United States · Insurance · primary listings",
  },
  {
    label: "Fixed-income ETFs",
    to: "/explorer/etfs?category_group=Fixed%20Income",
    detail: "ETFs · category group Fixed Income",
  },
  {
    label: "USD money-market funds",
    to: "/explorer/moneymarkets?currency=USD",
    detail: "Money markets · currency USD",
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
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
                Open catalog · no API key
              </p>
              <h1 className="mt-3 max-w-xl font-serif text-4xl leading-[1.08] text-ink sm:text-5xl">
                A readable map of 300,000+ financial instruments.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                Ledger is a FinanceDatabase-powered symbol explorer. Filter
                equities, ETFs, funds, indices, currencies, cryptocurrencies,
                and money markets by the same fields the Python package
                exposes — country, sector, family, category, and more — then
                open a symbol or export the set as CSV.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/explorer/equities"
                  className="inline-flex items-center rounded-md bg-oxblood px-4 py-2.5 text-sm font-medium text-paper hover:bg-oxblood-deep"
                >
                  Open the explorer
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center rounded-md border border-rule px-4 py-2.5 text-sm text-ink hover:bg-paper-2"
                >
                  How it works
                </a>
              </div>
              <p className="mt-6 max-w-lg text-sm text-ink-soft">
                The first query for each asset class downloads the dataset from
                the FinanceDatabase GitHub repo. That can take 10–30 seconds.
                After that, filters and search run in memory.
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

        <section id="how-it-works" className="border-b border-rule">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="font-serif text-3xl text-ink">How the catalog is queried</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              <article className="rounded-lg border border-rule p-5">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold">
                  01 · Options
                </p>
                <h3 className="mt-2 font-serif text-xl text-ink">
                  Dropdowns from show_options
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Filter lists come from{" "}
                  <code className="rounded bg-paper-2 px-1 py-0.5 font-mono text-[13px]">
                    fd.show_options
                  </code>{" "}
                  so they stay aligned with the package instead of a hardcoded
                  spreadsheet.
                </p>
              </article>
              <article className="rounded-lg border border-rule p-5">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold">
                  02 · Select
                </p>
                <h3 className="mt-2 font-serif text-xl text-ink">
                  Structured filters via select()
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Country, industry, ETF family, crypto quote currency — each
                  class uses its native{" "}
                  <code className="rounded bg-paper-2 px-1 py-0.5 font-mono text-[13px]">
                    select
                  </code>{" "}
                  arguments, including primary listings for equities, ETFs, and
                  funds.
                </p>
              </article>
              <article className="rounded-lg border border-rule p-5">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold">
                  03 · Search
                </p>
                <h3 className="mt-2 font-serif text-xl text-ink">
                  Free text through search()
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  The search box calls the package{" "}
                  <code className="rounded bg-paper-2 px-1 py-0.5 font-mono text-[13px]">
                    search
                  </code>{" "}
                  helper across name, summary, and symbol, then intersects that
                  with your filters.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section>
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="font-serif text-3xl text-ink">Start from a known-good query</h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-soft">
              These links open the explorer with real FinanceDatabase filters
              already applied.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {EXAMPLES.map((example) => (
                <Link
                  key={example.to}
                  to={example.to}
                  className="rounded-lg border border-rule bg-paper p-5 no-underline hover:bg-paper-2"
                >
                  <p className="font-serif text-xl text-ink">{example.label}</p>
                  <p className="mt-2 text-sm text-ink-soft">{example.detail}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Built on{" "}
            <a
              href="https://github.com/JerBouma/FinanceDatabase"
              className="text-ink underline decoration-rule underline-offset-2"
            >
              FinanceDatabase
            </a>{" "}
            by Jeroen Bouma. Metadata only — not prices or fundamentals.
          </p>
          <p>No Finance Toolkit or FMP key required.</p>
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
