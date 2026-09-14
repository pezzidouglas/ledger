import type {
  AssetClassInfo,
  OptionsResponse,
  QueryResponse,
  StatusResponse,
  SymbolDetail,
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
