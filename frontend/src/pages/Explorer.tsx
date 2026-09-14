import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  exportUrl,
  fetchClasses,
  fetchOptions,
  fetchQuery,
  fetchStatus,
  fetchSymbol,
  formatCount,
  prettyLabel,
} from "../api";
import { DetailDrawer } from "../components/DetailDrawer";
import { FilterSelect } from "../components/FilterSelect";
import { SiteHeader } from "../components/SiteHeader";
import type {
  AssetClassInfo,
  AssetClassKey,
  QueryResponse,
  SymbolDetail,
} from "../types";

const CLASS_KEYS: AssetClassKey[] = [
  "equities",
  "etfs",
  "funds",
  "indices",
  "currencies",
  "cryptos",
  "moneymarkets",
];

function isAssetClass(value: string | undefined): value is AssetClassKey {
  return Boolean(value && CLASS_KEYS.includes(value as AssetClassKey));
}

function readFilters(
  searchParams: URLSearchParams,
  filterKeys: string[],
): Record<string, string> {
  const filters: Record<string, string> = {};
  for (const key of filterKeys) {
    const value = searchParams.get(key);
    if (value) filters[key] = value;
  }
  return filters;
}

export function Explorer() {
  const { assetClass: rawClass } = useParams();
  const assetClass: AssetClassKey = isAssetClass(rawClass) ? rawClass : "equities";
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [classes, setClasses] = useState<AssetClassInfo[]>([]);
  const [options, setOptions] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<QueryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warming, setWarming] = useState(false);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [detail, setDetail] = useState<SymbolDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [searchDraft, setSearchDraft] = useState(searchParams.get("q") ?? "");

  const currentClass = classes.find((item) => item.key === assetClass);
  const filterKeys = currentClass?.filters ?? Object.keys(options);
  const filters = useMemo(
    () => readFilters(searchParams, filterKeys),
    [searchParams, filterKeys],
  );
  const filterKey = JSON.stringify(filters);
  const query = searchParams.get("q") ?? "";
  const page = Number(searchParams.get("page") ?? "1") || 1;
  const primary =
    searchParams.get("primary") === "1" ||
    searchParams.get("primary") === "true" ||
    (searchParams.get("primary") == null && assetClass === "equities");

  useEffect(() => {
    if (!isAssetClass(rawClass)) {
      navigate("/explorer/equities", { replace: true });
    }
  }, [navigate, rawClass]);

  useEffect(() => {
    setSearchDraft(query);
  }, [query, assetClass]);

  useEffect(() => {
    fetchClasses()
      .then(setClasses)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (searchDraft === query) return;
      const next = new URLSearchParams(searchParams);
      if (searchDraft.trim()) next.set("q", searchDraft.trim());
      else next.delete("q");
      next.set("page", "1");
      setSearchParams(next, { replace: true });
    }, 350);
    return () => window.clearTimeout(handle);
  }, [query, searchDraft, searchParams, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = {
      q: query,
      page,
      page_size: 25,
      only_primary_listing: primary,
      filters,
    };

    Promise.all([
      fetchOptions(assetClass, params),
      fetchQuery(assetClass, params),
    ])
      .then(([optionPayload, queryPayload]) => {
        if (cancelled) return;
        setOptions(optionPayload.options);
        setResult(queryPayload);
        setWarming(false);
        setLoading(false);
        fetchClasses().then(setClasses).catch(() => undefined);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assetClass, query, page, primary, filterKey]);

  useEffect(() => {
    if (!loading && !error) return;
    const timer = window.setInterval(() => {
      fetchStatus()
        .then((status) => {
          const info = status.classes[assetClass];
          setWarming(Boolean(info?.loading) && !info?.loaded);
        })
        .catch(() => undefined);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [assetClass, error, loading]);

  useEffect(() => {
    if (!selectedSymbol) {
      setDetail(null);
      setDetailError(null);
      return;
    }
    setDetailLoading(true);
    setDetailError(null);
    fetchSymbol(assetClass, selectedSymbol)
      .then((payload) => {
        setDetail(payload);
        setDetailLoading(false);
      })
      .catch((err: Error) => {
        setDetailError(err.message);
        setDetailLoading(false);
      });
  }, [assetClass, selectedSymbol]);

  function updateParams(mutate: (params: URLSearchParams) => void) {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    setSearchParams(next, { replace: true });
  }

  function setFilter(key: string, value: string) {
    updateParams((params) => {
      if (value) params.set(key, value);
      else params.delete(key);
      params.set("page", "1");
    });
  }

  function clearFilters() {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (currentClass?.supports_primary_listing) {
      next.set("primary", primary ? "1" : "0");
    }
    next.set("page", "1");
    setSearchParams(next, { replace: true });
  }

  const columns = result?.columns ?? ["symbol", ...(currentClass?.table_columns ?? [])];
  const rows = result?.rows ?? [];
  const total = result?.total ?? 0;
  const pages = result?.pages ?? 1;
  const hasFilters = Object.keys(filters).length > 0 || Boolean(query);
  const csvHref = exportUrl(assetClass, {
    q: query,
    only_primary_listing: primary,
    filters,
  });

  return (
    <div className="min-h-svh bg-paper">
      <SiteHeader />
      <div className="border-b border-rule bg-paper-2/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-gold">
                Symbol explorer
              </p>
              <h1 className="font-serif text-3xl text-ink">
                {currentClass?.label ?? prettyLabel(assetClass)}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-ink-soft">
                {currentClass?.description ??
                  "Query FinanceDatabase with the native filters for this asset class."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {currentClass?.supports_primary_listing && (
                <label className="inline-flex items-center gap-2 rounded-md border border-rule bg-paper px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={primary}
                    onChange={(event) =>
                      updateParams((params) => {
                        params.set("primary", event.target.checked ? "1" : "0");
                        params.set("page", "1");
                      })
                    }
                  />
                  Primary listings only
                </label>
              )}
              <a
                href={csvHref}
                className={`rounded-md border px-3 py-2 text-sm ${
                  total === 0
                    ? "pointer-events-none border-rule text-ink-soft"
                    : "border-pine bg-pine text-paper hover:opacity-90"
                }`}
              >
                Export CSV
              </a>
            </div>
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {CLASS_KEYS.map((key) => {
              const meta = classes.find((item) => item.key === key);
              const active = key === assetClass;
              return (
                <Link
                  key={key}
                  to={`/explorer/${key}`}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-sm no-underline ${
                    active
                      ? "border-oxblood bg-oxblood text-paper"
                      : "border-rule bg-paper text-ink hover:border-gold-soft"
                  }`}
                >
                  {meta?.label ?? prettyLabel(key)}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="rounded-lg border border-rule bg-paper p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <div className="min-w-0 flex-1">
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-ink-soft">
                Search name, summary, or symbol
              </label>
              <input
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Robotics, AAPL, pension…"
                className="h-10 w-full rounded-md border border-rule bg-paper px-3 text-sm outline-none focus:border-gold"
              />
            </div>
            <button
              type="button"
              onClick={clearFilters}
              className="h-10 rounded-md border border-rule px-3 text-sm text-ink-soft hover:text-ink"
            >
              Clear filters
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(currentClass?.filters ?? Object.keys(options)).map((key) => (
              <FilterSelect
                key={key}
                label={prettyLabel(key)}
                value={filters[key] ?? ""}
                options={options[key] ?? []}
                onChange={(value) => setFilter(key, value)}
              />
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-soft">
            {loading
              ? warming
                ? `Downloading the ${currentClass?.label ?? assetClass} dataset from GitHub. The first load can take 10–30 seconds.`
                : "Querying FinanceDatabase…"
              : error
                ? "The query did not complete."
                : `${formatCount(total)} symbols${hasFilters ? " match the current query" : " in this class"}. Click a row for every field.`}
          </p>
          <p className="font-mono text-xs text-ink-soft">
            Page {page} of {pages}
          </p>
        </div>

        <div className="mt-3 overflow-hidden rounded-lg border border-rule bg-paper">
          {error && (
            <div className="px-4 py-10 text-center">
              <p className="font-serif text-xl text-ink">Could not load this query</p>
              <p className="mx-auto mt-2 max-w-lg text-sm text-oxblood">{error}</p>
              <button
                type="button"
                className="mt-4 rounded-md bg-oxblood px-3 py-2 text-sm text-paper"
                onClick={() =>
                  updateParams((params) => params.set("page", String(page)))
                }
              >
                Retry
              </button>
            </div>
          )}
          {!error && loading && (
            <div className="space-y-2 px-4 py-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="h-8 animate-pulse rounded bg-paper-2"
                />
              ))}
            </div>
          )}
          {!error && !loading && rows.length === 0 && (
            <div className="px-4 py-12 text-center">
              <p className="font-serif text-xl text-ink">No symbols match</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
                Try clearing a filter, turning off primary listings, or searching
                a broader term. Filter values come from FinanceDatabase, so they
                need an exact match.
              </p>
            </div>
          )}
          {!error && !loading && rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-paper-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                  <tr>
                    {columns.map((column) => (
                      <th key={column} className="px-3 py-2 font-medium">
                        {prettyLabel(column)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const symbol = String(row.symbol ?? "");
                    return (
                      <tr
                        key={symbol}
                        className="cursor-pointer border-t border-rule/80 hover:bg-paper-2"
                        onClick={() => setSelectedSymbol(symbol)}
                      >
                        {columns.map((column) => (
                          <td
                            key={column}
                            className={`max-w-56 truncate px-3 py-2 ${
                              column === "symbol"
                                ? "font-mono text-oxblood"
                                : "text-ink"
                            }`}
                          >
                            {row[column] == null ? "—" : String(row[column])}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() =>
              updateParams((params) => params.set("page", String(page - 1)))
            }
            className="rounded-md border border-rule px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= pages || loading}
            onClick={() =>
              updateParams((params) => params.set("page", String(page + 1)))
            }
            className="rounded-md border border-rule px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </main>

      <DetailDrawer
        open={selectedSymbol != null}
        symbol={selectedSymbol}
        loading={detailLoading}
        error={detailError}
        fields={detail?.fields ?? null}
        onClose={() => setSelectedSymbol(null)}
      />
    </div>
  );
}
