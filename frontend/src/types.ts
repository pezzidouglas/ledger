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
