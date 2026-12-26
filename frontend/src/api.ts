import type {
  AssetClassInfo,
  CompareResponse,
  HistoryResponse,
  MacroResponse,
  OptionsResponse,
  QueryResponse,
  Quote,
  ScreenerResponse,
  StatusResponse,
  SymbolDetail,
  WatchlistRow,
} from "./types";

export type QueryParams = {
  q?: string;
  page?: number;
  page_size?: number;
  only_primary_listing?: boolean;
  filters?: Record<string, string>;
};

function toSearchParams(params: QueryParams): URLSearchParams {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.page) search.set("page", String(params.page));
  if (params.page_size) search.set("page_size", String(params.page_size));
  if (params.only_primary_listing) search.set("only_primary_listing", "true");
  if (params.filters) {
    for (const [key, value] of Object.entries(params.filters)) {
      if (value) search.set(key, value);
    }
  }
  return search;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) detail = body.detail;
    } catch {
      /* keep status text */
    }
    throw new Error(detail);
  }
  return response.json() as Promise<T>;
}

export async function fetchClasses(): Promise<AssetClassInfo[]> {
  const data = await readJson<{ classes: AssetClassInfo[] }>(
    await fetch("/api/classes"),
  );
  return data.classes;
}

export async function fetchStatus(): Promise<StatusResponse> {
  return readJson<StatusResponse>(await fetch("/api/status"));
}

export async function fetchOptions(
  assetClass: string,
  params: QueryParams,
): Promise<OptionsResponse> {
  const search = toSearchParams(params);
  return readJson<OptionsResponse>(
    await fetch(`/api/options/${assetClass}?${search.toString()}`),
  );
}

export async function fetchQuery(
  assetClass: string,
  params: QueryParams,
): Promise<QueryResponse> {
  const search = toSearchParams(params);
  return readJson<QueryResponse>(
    await fetch(`/api/query/${assetClass}?${search.toString()}`),
  );
}

export async function fetchSymbol(
  assetClass: string,
  symbol: string,
): Promise<SymbolDetail> {
  return readJson<SymbolDetail>(
    await fetch(`/api/symbol/${assetClass}/${encodeURIComponent(symbol)}`),
  );
}

export function exportUrl(assetClass: string, params: QueryParams): string {
  return `/api/export/${assetClass}?${toSearchParams(params).toString()}`;
}

export async function fetchQuote(symbol: string): Promise<Quote> {
  return readJson<Quote>(await fetch(`/api/quote/${encodeURIComponent(symbol)}`));
}

export async function fetchResearch(symbol: string): Promise<Quote> {
  return readJson<Quote>(
    await fetch(`/api/research/${encodeURIComponent(symbol)}`),
  );
}

export async function fetchPeers(symbol: string): Promise<{ peers: Quote["peers"] }> {
  return readJson<{ peers: Quote["peers"] }>(
    await fetch(`/api/peers/${encodeURIComponent(symbol)}`),
  );
}

export async function fetchHistory(
  symbol: string,
  range: string,
): Promise<HistoryResponse> {
  return readJson<HistoryResponse>(
    await fetch(
      `/api/history/${encodeURIComponent(symbol)}?range=${encodeURIComponent(range)}`,
    ),
  );
}

export async function fetchScreener(params: {
  category?: string;
  universe?: string;
  q?: string;
  sort?: string;
  order?: string;
  page?: number;
  page_size?: number;
}): Promise<ScreenerResponse> {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.universe) search.set("universe", params.universe);
  if (params.q) search.set("q", params.q);
  if (params.sort) search.set("sort", params.sort);
  if (params.order) search.set("order", params.order);
  if (params.page) search.set("page", String(params.page));
  if (params.page_size) search.set("page_size", String(params.page_size));
  return readJson<ScreenerResponse>(
    await fetch(`/api/screener/real-estate?${search.toString()}`),
  );
}

export function screenerExportUrl(params: {
  category?: string;
  universe?: string;
  q?: string;
  sort?: string;
  order?: string;
}): string {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.universe) search.set("universe", params.universe);
  if (params.q) search.set("q", params.q);
  if (params.sort) search.set("sort", params.sort);
  if (params.order) search.set("order", params.order);
  return `/api/screener/real-estate/export?${search.toString()}`;
}

export async function fetchWatchlist(symbols: string[]): Promise<WatchlistRow[]> {
  const data = await readJson<{ rows: WatchlistRow[] }>(
    await fetch(`/api/watchlist?symbols=${encodeURIComponent(symbols.join(","))}`),
  );
  return data.rows;
}

export async function fetchCompare(
  symbols: string[],
  range: string,
): Promise<CompareResponse> {
  return readJson<CompareResponse>(
    await fetch(
      `/api/compare?symbols=${encodeURIComponent(symbols.join(","))}&range=${encodeURIComponent(range)}`,
    ),
  );
}

export async function fetchMacro(): Promise<MacroResponse> {
  return readJson<MacroResponse>(await fetch("/api/macro"));
}

export function formatCount(value: number | null | undefined): string {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US").format(value);
}

export function prettyLabel(key: string): string {
  return key
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
