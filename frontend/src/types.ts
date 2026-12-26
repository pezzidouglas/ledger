export type AssetClassKey =
  | "equities"
  | "etfs"
  | "funds"
  | "indices"
  | "currencies"
  | "cryptos"
  | "moneymarkets";

export type AssetClassInfo = {
  key: AssetClassKey;
  label: string;
  description: string;
  filters: string[];
  table_columns: string[];
  supports_primary_listing: boolean;
  published_count: number;
  loaded: boolean;
  loading: boolean;
  row_count: number | null;
  error: string | null;
};

export type QueryResponse = {
  asset_class: AssetClassKey;
  total: number;
  page: number;
  page_size: number;
  pages: number;
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
  query: string;
  only_primary_listing: boolean;
  applied_filters: Record<string, string>;
  dataset_loaded: boolean;
  dataset_rows: number;
};

export type OptionsResponse = {
  asset_class: AssetClassKey;
  filters: string[];
  supports_primary_listing: boolean;
  options: Record<string, string[]>;
  source: "show_options" | "select";
};

export type SymbolDetail = {
  asset_class: AssetClassKey;
  fields: Record<string, string | number | boolean | null>;
};

export type StatusResponse = {
  classes: Record<
    string,
    {
      loaded: boolean;
      loading: boolean;
      row_count: number | null;
      error: string | null;
    }
  >;
};

export type Quote = {
  symbol: string;
  yahoo_symbol?: string;
  name: string | null;
  price: number | null;
  previous_close: number | null;
  change: number | null;
  change_pct: number | null;
  market_cap: number | null;
  volume: number | null;
  week52_low: number | null;
  week52_high: number | null;
  week52_position: number | null;
  currency: string | null;
  exchange: string | null;
  return_1m: number | null;
  return_1y: number | null;
  pe_trailing: number | null;
  pe_forward: number | null;
  price_sales: number | null;
  price_book: number | null;
  ev_ebitda: number | null;
  dividend_yield: number | null;
  beta: number | null;
  profit_margin: number | null;
  revenue_growth: number | null;
  sector: string | null;
  industry: string | null;
  available: boolean;
  error?: string | null;
  catalog?: Record<string, string | number | boolean | null> | null;
  asset_class?: string | null;
  country?: string | null;
  peers?: PeerRow[];
  peer_basis?: {
    industry?: string | null;
    sector?: string | null;
    country?: string | null;
  };
};

export type HistoryPoint = {
  t: string;
  close: number;
};

export type HistoryResponse = {
  symbol: string;
  range: string;
  points: HistoryPoint[];
  available: boolean;
};

export type PeerRow = {
  symbol: string;
  name: string | null;
  industry?: string | null;
  sector?: string | null;
  country?: string | null;
  price: number | null;
  change_pct: number | null;
  market_cap: number | null;
  pe_trailing: number | null;
  dividend_yield: number | null;
  price_book: number | null;
  return_1y: number | null;
  available?: boolean;
};

export type ScreenerRow = {
  symbol: string;
  name: string | null;
  category: string | null;
  industry: string | null;
  sector: string | null;
  price: number | null;
  change_pct: number | null;
  return_1m: number | null;
  return_1y: number | null;
  market_cap: number | null;
  pe_trailing: number | null;
  dividend_yield: number | null;
  price_book: number | null;
  week52_position: number | null;
  available?: boolean;
};

export type ScreenerResponse = {
  category: string;
  universe: string;
  query: string;
  sort: string;
  order: string;
  page: number;
  page_size: number;
  pages: number;
  total: number;
  categories: { key: string; label: string }[];
  dataset_loaded: boolean;
  rows: ScreenerRow[];
  error?: string;
};

export type ComparePoint = {
  t: string;
  value: number;
  close: number;
};

export type CompareMetric = {
  symbol: string;
  name: string | null;
  price: number | null;
  change_pct: number | null;
  return_1m: number | null;
  return_1y: number | null;
  market_cap: number | null;
  pe_trailing: number | null;
  pe_forward: number | null;
  price_sales: number | null;
  price_book: number | null;
  ev_ebitda: number | null;
  dividend_yield: number | null;
  beta: number | null;
  profit_margin: number | null;
  revenue_growth: number | null;
  week52_position: number | null;
  available?: boolean;
};

export type CompareResponse = {
  symbols: string[];
  range: string;
  metrics: CompareMetric[];
  series: Record<string, ComparePoint[]>;
};

export type WatchlistRow = {
  symbol: string;
  name: string | null;
  price: number | null;
  change_pct: number | null;
  return_1m: number | null;
  return_1y: number | null;
  market_cap: number | null;
  pe_trailing: number | null;
  dividend_yield: number | null;
  available?: boolean;
};

export type MacroLeader = {
  symbol: string;
  name: string | null;
  price: number | null;
  change_pct: number | null;
};

export type MacroSector = {
  symbol: string;
  name: string;
  sector: string;
  price: number | null;
  change_pct: number | null;
  return_1m: number | null;
  return_1y: number | null;
  leaders: MacroLeader[];
};

export type MacroCountry = {
  symbol: string;
  name: string;
  country: string;
  region: string;
  price: number | null;
  change_pct: number | null;
  return_1m: number | null;
  return_1y: number | null;
};

export type MacroCategory = {
  key: string;
  label: string;
  benchmark: string;
  category_group: string;
  category: string;
  catalog_count: number | null;
  price: number | null;
  change_pct: number | null;
  return_1m: number | null;
  return_1y: number | null;
};

export type MacroResponse = {
  sectors: MacroSector[];
  countries: MacroCountry[];
  etf_categories: MacroCategory[];
};

export const CHART_RANGES = ["1D", "5D", "1M", "6M", "1Y", "5Y"] as const;
export const COMPARE_RANGES = ["1M", "6M", "1Y", "5Y"] as const;
export type ChartRange = (typeof CHART_RANGES)[number];
export type CompareRange = (typeof COMPARE_RANGES)[number];
