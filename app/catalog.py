"""Lazy-loaded wrappers around the financedatabase package."""

from __future__ import annotations

import threading
from dataclasses import dataclass
from typing import Any

import financedatabase as fd
import numpy as np
import pandas as pd

MARKET_CAP_ORDER = [
    "Mega Cap",
    "Large Cap",
    "Mid Cap",
    "Small Cap",
    "Micro Cap",
    "Nano Cap",
]


@dataclass(frozen=True)
class AssetClassConfig:
    key: str
    label: str
    description: str
    constructor: type
    select_filters: tuple[str, ...]
    table_columns: tuple[str, ...]
    supports_primary_listing: bool
    published_count: int


CONFIGS: dict[str, AssetClassConfig] = {
    "equities": AssetClassConfig(
        key="equities",
        label="Equities",
        description="Public company shares, classified with GICS sector and industry.",
        constructor=fd.Equities,
        select_filters=(
            "country",
            "sector",
            "industry_group",
            "industry",
            "exchange",
            "market",
            "market_cap",
            "currency",
            "mic",
        ),
        table_columns=(
            "name",
            "country",
            "sector",
            "industry",
            "exchange",
            "market_cap",
            "currency",
        ),
        supports_primary_listing=True,
        published_count=160_869,
    ),
    "etfs": AssetClassConfig(
        key="etfs",
        label="ETFs",
        description="Exchange-traded funds by category group, category, and family.",
        constructor=fd.ETFs,
        select_filters=(
            "category_group",
            "category",
            "family",
            "exchange",
            "currency",
            "mic",
        ),
        table_columns=(
            "name",
            "category_group",
            "category",
            "family",
            "exchange",
            "currency",
        ),
        supports_primary_listing=True,
        published_count=36_483,
    ),
    "funds": AssetClassConfig(
        key="funds",
        label="Funds",
        description="Mutual funds and similar vehicles, grouped by family and category.",
        constructor=fd.Funds,
        select_filters=(
            "category_group",
            "category",
            "family",
            "exchange",
            "currency",
            "mic",
        ),
        table_columns=(
            "name",
            "category_group",
            "category",
            "family",
            "exchange",
            "currency",
        ),
        supports_primary_listing=True,
        published_count=57_853,
    ),
    "indices": AssetClassConfig(
        key="indices",
        label="Indices",
        description="Market, sector, and strategy indices across global exchanges.",
        constructor=fd.Indices,
        select_filters=(
            "category_group",
            "category",
            "exchange",
            "currency",
            "mic",
        ),
        table_columns=("name", "category_group", "category", "exchange", "currency"),
        supports_primary_listing=False,
        published_count=91_181,
    ),
    "currencies": AssetClassConfig(
        key="currencies",
        label="Currencies",
        description="FX pairs with base and quote currency metadata.",
        constructor=fd.Currencies,
        select_filters=("base_currency", "quote_currency"),
        table_columns=("name", "base_currency", "quote_currency", "exchange"),
        supports_primary_listing=False,
        published_count=2_556,
    ),
    "cryptos": AssetClassConfig(
        key="cryptos",
        label="Cryptocurrencies",
        description="Digital assets quoted in fiat and other currencies.",
        constructor=fd.Cryptos,
        select_filters=("cryptocurrency", "currency"),
        table_columns=("name", "cryptocurrency", "currency", "exchange"),
        supports_primary_listing=False,
        published_count=3_367,
    ),
    "moneymarkets": AssetClassConfig(
        key="moneymarkets",
        label="Money Markets",
        description="Short-term debt vehicles and money-market funds.",
        constructor=fd.Moneymarkets,
        select_filters=("currency", "family"),
        table_columns=("name", "currency", "family", "exchange"),
        supports_primary_listing=False,
        published_count=1_367,
    ),
}

CLASS_ORDER = (
    "equities",
    "etfs",
    "funds",
    "indices",
    "currencies",
    "cryptos",
    "moneymarkets",
)

_lock = threading.Lock()
_instances: dict[str, Any] = {}
_loading: set[str] = set()
_errors: dict[str, str] = {}
_option_cache: dict[str, dict[str, list[str]]] = {}


def get_config(asset_class: str) -> AssetClassConfig:
    try:
        return CONFIGS[asset_class]
    except KeyError as exc:
        raise KeyError(
            f"Unknown asset class '{asset_class}'. "
            f"Choose from: {', '.join(CLASS_ORDER)}"
        ) from exc


def list_classes() -> list[dict[str, Any]]:
    payload = []
    for key in CLASS_ORDER:
        cfg = CONFIGS[key]
        payload.append(
            {
                "key": cfg.key,
                "label": cfg.label,
                "description": cfg.description,
                "filters": list(cfg.select_filters),
                "table_columns": list(cfg.table_columns),
                "supports_primary_listing": cfg.supports_primary_listing,
                "published_count": cfg.published_count,
                "loaded": key in _instances,
                "loading": key in _loading,
                "row_count": int(len(_instances[key].data)) if key in _instances else None,
                "error": _errors.get(key),
            }
        )
    return payload


def status() -> dict[str, Any]:
    return {
        "classes": {
            item["key"]: {
                "loaded": item["loaded"],
                "loading": item["loading"],
                "row_count": item["row_count"],
                "error": item["error"],
            }
            for item in list_classes()
        }
    }


def get_instance(asset_class: str) -> Any:
    cfg = get_config(asset_class)
    if asset_class in _instances:
        return _instances[asset_class]
    with _lock:
        if asset_class in _instances:
            return _instances[asset_class]
        _loading.add(asset_class)
        _errors.pop(asset_class, None)
        try:
            instance = cfg.constructor()
            _instances[asset_class] = instance
            return instance
        except Exception as exc:
            _errors[asset_class] = str(exc)
            raise
        finally:
            _loading.discard(asset_class)


def is_loaded(asset_class: str) -> bool:
    return asset_class in _instances


def warmup_class(asset_class: str) -> None:
    try:
        get_instance(asset_class)
    except Exception:
        return


def warmup_all() -> None:
    for key in CLASS_ORDER:
        warmup_class(key)


def _stringify_options(values: Any) -> list[str]:
    if values is None:
        return []
    series = pd.Series(list(values))
    series = series.dropna()
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in series.tolist():
        if item is None:
            continue
        if isinstance(item, float) and np.isnan(item):
            continue
        text = str(item).strip()
        if not text or text.lower() == "nan":
            continue
        if text not in seen:
            seen.add(text)
            cleaned.append(text)
    return cleaned


def _sort_options(column: str, values: list[str]) -> list[str]:
    if column == "market_cap":
        rank = {name: idx for idx, name in enumerate(MARKET_CAP_ORDER)}
        return sorted(values, key=lambda value: (rank.get(value, len(rank)), value))
    return sorted(values, key=str.casefold)


def base_options(asset_class: str) -> dict[str, list[str]]:
    """Load dropdown values via fd.show_options — no large dataset required."""
    cfg = get_config(asset_class)
    cached = _option_cache.get(asset_class)
    if cached is not None:
        return cached
    raw = fd.show_options(asset_class)
    options = {}
    for column in cfg.select_filters:
        if column in raw:
            options[column] = _sort_options(column, _stringify_options(raw[column]))
        else:
            options[column] = []
    _option_cache[asset_class] = options
    return options


def _clean_filters(cfg: AssetClassConfig, filters: dict[str, str | None]) -> dict[str, str]:
    cleaned: dict[str, str] = {}
    for key in cfg.select_filters:
        value = filters.get(key)
        if value is None:
            continue
        text = str(value).strip()
        if text:
            cleaned[key] = text
    return cleaned


def select_frame(
    asset_class: str,
    filters: dict[str, str | None],
    only_primary_listing: bool = False,
) -> pd.DataFrame:
    cfg = get_config(asset_class)
    instance = get_instance(asset_class)
    kwargs: dict[str, Any] = _clean_filters(cfg, filters)
    if cfg.supports_primary_listing:
        kwargs["only_primary_listing"] = bool(only_primary_listing)
    return instance.select(**kwargs)


def apply_package_search(instance: Any, frame: pd.DataFrame, query: str) -> pd.DataFrame:
    """Restrict a selected frame using FinanceDatabase.search over name, summary, and symbol."""
    needle = query.strip()
    if not needle:
        return frame

    hits: list[pd.Index] = []
    if "name" in instance.data.columns:
        hits.append(instance.search(name=needle).index)
    if "summary" in instance.data.columns:
        hits.append(instance.search(summary=needle).index)
    hits.append(instance.search(index=needle).index)

    if not hits:
        return frame.iloc[0:0]

    combined = hits[0]
    for extra in hits[1:]:
        combined = combined.union(extra)
    return frame.loc[frame.index.intersection(combined)]


def query_frame(
    asset_class: str,
    filters: dict[str, str | None],
    query: str = "",
    only_primary_listing: bool = False,
) -> pd.DataFrame:
    frame = select_frame(asset_class, filters, only_primary_listing=only_primary_listing)
    if query.strip():
        instance = get_instance(asset_class)
        frame = apply_package_search(instance, frame, query)
    return frame


def options_for(
    asset_class: str,
    filters: dict[str, str | None],
    only_primary_listing: bool = False,
) -> dict[str, list[str]]:
    """Return filter options, cascading from select() once the dataset is in memory."""
    cfg = get_config(asset_class)
    cleaned = _clean_filters(cfg, filters)
    if not cleaned or asset_class not in _instances:
        return base_options(asset_class)

    frame = select_frame(asset_class, cleaned, only_primary_listing=only_primary_listing)
    options: dict[str, list[str]] = {}
    for column in cfg.select_filters:
        if column in frame.columns:
            options[column] = _sort_options(column, _stringify_options(frame[column].unique()))
        else:
            options[column] = []
    return options


def json_value(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, pd.Timestamp):
        return value.isoformat()
    if isinstance(value, np.generic):
        if pd.isna(value):
            return None
        return value.item()
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass
    if isinstance(value, (str, int, float, bool)):
        return value
    return str(value)


def records_from_frame(frame: pd.DataFrame, columns: list[str] | None = None) -> list[dict[str, Any]]:
    if columns is None:
        use_columns = [column for column in frame.columns]
    else:
        use_columns = [column for column in columns if column in frame.columns]
    rows: list[dict[str, Any]] = []
    for symbol, row in frame.iterrows():
        record: dict[str, Any] = {"symbol": json_value(symbol)}
        for column in use_columns:
            record[column] = json_value(row[column])
        rows.append(record)
    return rows


def paginate(
    frame: pd.DataFrame,
    page: int,
    page_size: int,
    table_columns: tuple[str, ...],
) -> dict[str, Any]:
    total = int(len(frame))
    page = max(1, page)
    page_size = min(max(1, page_size), 200)
    start = (page - 1) * page_size
    end = start + page_size
    page_frame = frame.iloc[start:end]
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, (total + page_size - 1) // page_size) if total else 1,
        "columns": ["symbol", *table_columns],
        "rows": records_from_frame(page_frame, list(table_columns)),
    }


def symbol_detail(asset_class: str, symbol: str) -> dict[str, Any]:
    instance = get_instance(asset_class)
    data = instance.data
    if symbol in data.index:
        row = data.loc[symbol]
    else:
        matches = data.index[data.index.astype(str).str.casefold() == symbol.casefold()]
        if len(matches) == 0:
            raise KeyError(f"Symbol '{symbol}' was not found in {asset_class}.")
        symbol = str(matches[0])
        row = data.loc[symbol]
    if isinstance(row, pd.DataFrame):
        row = row.iloc[0]
    fields = {"symbol": symbol}
    for column in data.columns:
        fields[column] = json_value(row[column])
    return fields
