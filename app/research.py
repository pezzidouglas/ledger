"""Research, screener, compare, and macro payloads."""

from __future__ import annotations

import csv
import io
from typing import Any

from app import catalog, market, universe

COMPARE_LIMIT = 5
SCREENER_SORTS = {
    "symbol",
    "name",
    "price",
    "change_pct",
    "return_1y",
    "market_cap",
    "pe_trailing",
    "dividend_yield",
    "price_book",
    "week52_position",
}


def _merge_listing(symbol: str, quote: dict[str, Any]) -> dict[str, Any]:
    listing = universe.lookup_listing(symbol)
    payload = dict(quote)
    if listing:
        payload["name"] = payload.get("name") or listing.get("name")
        payload["catalog"] = listing
        payload["asset_class"] = listing.get("asset_class")
        payload["sector"] = payload.get("sector") or listing.get("sector")
        payload["industry"] = payload.get("industry") or listing.get("industry")
        payload["country"] = listing.get("country")
    else:
        payload["catalog"] = None
        payload["asset_class"] = None
        payload["country"] = None
    return payload


def research(symbol: str) -> dict[str, Any]:
    quote = market.quote(symbol, fundamentals=True)
    merged = _merge_listing(symbol, quote)
    if catalog.is_loaded("equities"):
        peers_payload = peers(symbol, limit=8)
        merged["peers"] = peers_payload.get("peers", [])
        merged["peer_basis"] = {
            "industry": peers_payload.get("industry"),
            "sector": peers_payload.get("sector"),
            "country": peers_payload.get("country"),
        }
    else:
        merged["peers"] = []
        merged["peer_basis"] = {
            "industry": merged.get("industry"),
            "sector": merged.get("sector"),
            "country": merged.get("country"),
        }
    return merged


def peers(symbol: str, limit: int = 8) -> dict[str, Any]:
    basis = universe.peer_candidates(symbol, limit=limit)
    tickers = [item["symbol"] for item in basis.get("peers", [])]
    quotes = market.snapshot(tickers, fundamentals=True) if tickers else {}
    rows = []
    for item in basis.get("peers", []):
        quote = quotes.get(item["symbol"], market._empty_quote(item["symbol"]))
        rows.append(
            {
                **item,
                "price": quote.get("price"),
                "change_pct": quote.get("change_pct"),
                "market_cap": quote.get("market_cap"),
                "pe_trailing": quote.get("pe_trailing"),
                "dividend_yield": quote.get("dividend_yield"),
                "price_book": quote.get("price_book"),
                "return_1y": quote.get("return_1y"),
                "available": quote.get("available"),
            }
        )
    return {**basis, "peers": rows}


def _sort_rows(rows: list[dict[str, Any]], sort: str, order: str) -> list[dict[str, Any]]:
    key = sort if sort in SCREENER_SORTS else "market_cap"
    reverse = order != "asc"

    populated: list[dict[str, Any]] = []
    missing: list[dict[str, Any]] = []
    for row in rows:
        if row.get(key) is None:
            missing.append(row)
        else:
            populated.append(row)

    def sort_value(row: dict[str, Any]):
        value = row.get(key)
        if isinstance(value, (int, float)):
            return (0, value, "")
        return (1, 0, str(value).casefold())

    populated.sort(key=sort_value, reverse=reverse)
    return populated + missing


def screener(
    *,
    category: str = "all",
    universe_mode: str = "liquid",
    query: str = "",
    sort: str = "market_cap",
    order: str = "desc",
    page: int = 1,
    page_size: int = 40,
) -> dict[str, Any]:
    category = category if category in {item["key"] for item in universe.SCREENER_CATEGORIES} else "all"
    universe_mode = "catalog" if universe_mode == "catalog" else "liquid"
    page = max(1, page)
    page_size = min(max(1, page_size), 80)

    if universe_mode == "liquid":
        base_rows = universe.liquid_real_estate(category)
    else:
        base_rows = universe.real_estate_catalog()
        if category != "all":
            base_rows = [row for row in base_rows if row.get("category") == category]

    needle = query.strip().casefold()
    if needle:
        base_rows = [
            row
            for row in base_rows
            if needle in str(row.get("symbol") or "").casefold()
            or needle in str(row.get("name") or "").casefold()
            or needle in str(row.get("industry") or "").casefold()
        ]

    # Live metrics: liquid set is small enough to enrich fully; catalog mode enriches the page.
    if universe_mode == "liquid":
        quotes = market.snapshot([row["symbol"] for row in base_rows], fundamentals=True)
        enriched = []
        for row in base_rows:
            quote = quotes.get(row["symbol"], market._empty_quote(row["symbol"]))
            enriched.append({**row, **{k: quote.get(k) for k in (
                "price",
                "change",
                "change_pct",
                "return_1m",
                "return_1y",
                "market_cap",
                "pe_trailing",
                "dividend_yield",
                "price_book",
                "week52_low",
                "week52_high",
                "week52_position",
                "volume",
                "available",
            )}, "name": row.get("name") or quote.get("name")})
        enriched = _sort_rows(enriched, sort, order)
        total = len(enriched)
        start = (page - 1) * page_size
        page_rows = enriched[start : start + page_size]
    else:
        # Sort catalog rows by name/symbol first, then enrich the visible page.
        catalog_sort = sort if sort in {"symbol", "name"} else "symbol"
        ordered = _sort_rows(base_rows, catalog_sort, order if catalog_sort == sort else "asc")
        total = len(ordered)
        start = (page - 1) * page_size
        page_base = ordered[start : start + page_size]
        quotes = market.snapshot([row["symbol"] for row in page_base], fundamentals=True) if page_base else {}
        page_rows = []
        for row in page_base:
            quote = quotes.get(row["symbol"], market._empty_quote(row["symbol"]))
            page_rows.append({**row, **{k: quote.get(k) for k in (
                "price",
                "change",
                "change_pct",
                "return_1m",
                "return_1y",
                "market_cap",
                "pe_trailing",
                "dividend_yield",
                "price_book",
                "week52_low",
                "week52_high",
                "week52_position",
                "volume",
                "available",
            )}, "name": row.get("name") or quote.get("name")})

    pages = max(1, (total + page_size - 1) // page_size) if total else 1
    return {
        "category": category,
        "universe": universe_mode,
        "query": query,
        "sort": sort,
        "order": order,
        "page": page,
        "page_size": page_size,
        "pages": pages,
        "total": total,
        "categories": list(universe.SCREENER_CATEGORIES),
        "dataset_loaded": catalog.is_loaded("equities"),
        "rows": page_rows,
    }


def screener_csv(**kwargs: Any) -> str:
    payload = screener(**kwargs, page=1, page_size=80)
    # For liquid universe, 80 covers the curated set. For catalog, export metadata + current enrichment window.
    if payload["universe"] == "catalog" and payload["total"] > 80:
        payload = screener(**{**kwargs, "page": 1, "page_size": 80})
    buffer = io.StringIO()
    fieldnames = [
        "symbol",
        "name",
        "category",
        "industry",
        "price",
        "change_pct",
        "return_1y",
        "market_cap",
        "pe_trailing",
        "dividend_yield",
        "price_book",
        "week52_position",
    ]
    writer = csv.DictWriter(buffer, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()
    # Re-fetch all liquid rows for a complete CSV.
    if kwargs.get("universe_mode", "liquid") != "catalog":
        full = screener(**{**kwargs, "page": 1, "page_size": 80})
        rows = full["rows"]
        if full["total"] > 80:
            extra = screener(**{**kwargs, "page": 2, "page_size": 80})
            rows = rows + extra["rows"]
    else:
        rows = payload["rows"]
    for row in rows:
        writer.writerow(row)
    return buffer.getvalue()


def compare(symbols: list[str], range_key: str = "1Y") -> dict[str, Any]:
    cleaned = []
    for symbol in symbols:
        ticker = str(symbol).strip().upper()
        if ticker and ticker not in cleaned:
            cleaned.append(ticker)
    cleaned = cleaned[:COMPARE_LIMIT]
    quotes = market.snapshot(cleaned, fundamentals=True) if cleaned else {}
    histories = market.history_many(cleaned, range_key) if cleaned else {}
    series = {}
    metrics = []
    for symbol in cleaned:
        quote = quotes.get(symbol, market._empty_quote(symbol))
        listing = universe.lookup_listing(symbol)
        metrics.append(
            {
                "symbol": symbol,
                "name": quote.get("name") or (listing or {}).get("name"),
                "price": quote.get("price"),
                "change_pct": quote.get("change_pct"),
                "return_1m": quote.get("return_1m"),
                "return_1y": quote.get("return_1y"),
                "market_cap": quote.get("market_cap"),
                "pe_trailing": quote.get("pe_trailing"),
                "pe_forward": quote.get("pe_forward"),
                "price_sales": quote.get("price_sales"),
                "price_book": quote.get("price_book"),
                "ev_ebitda": quote.get("ev_ebitda"),
                "dividend_yield": quote.get("dividend_yield"),
                "beta": quote.get("beta"),
                "profit_margin": quote.get("profit_margin"),
                "revenue_growth": quote.get("revenue_growth"),
                "week52_position": quote.get("week52_position"),
                "available": quote.get("available"),
            }
        )
        series[symbol] = market.normalize_series(histories.get(symbol, []))
    return {
        "symbols": cleaned,
        "range": range_key.upper() if range_key else "1Y",
        "limit": COMPARE_LIMIT,
        "metrics": metrics,
        "series": series,
    }


def _attach_returns(items: list[dict[str, Any]], quotes: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    rows = []
    for item in items:
        quote = quotes.get(item["symbol"], market._empty_quote(item["symbol"]))
        rows.append(
            {
                **item,
                "price": quote.get("price"),
                "change_pct": quote.get("change_pct"),
                "return_1m": quote.get("return_1m"),
                "return_1y": quote.get("return_1y"),
                "available": quote.get("available"),
            }
        )
    return rows


def macro() -> dict[str, Any]:
    sector_symbols = [item["symbol"] for item in universe.SECTOR_ETFS]
    country_symbols = [item["symbol"] for item in universe.COUNTRY_ETFS]
    category_symbols = [item["benchmark"] for item in universe.ETF_CATEGORIES]
    leader_symbols = [leader for item in universe.SECTOR_ETFS for leader in item["leaders"]]
    all_symbols = list(dict.fromkeys([*sector_symbols, *country_symbols, *category_symbols, *leader_symbols]))
    quotes = market.snapshot(all_symbols, fundamentals=False)

    sectors = []
    for item in universe.SECTOR_ETFS:
        leaders = universe.sector_leaders(item["sector"], item["leaders"], limit=4)
        leader_rows = []
        for leader in leaders:
            quote = quotes.get(leader["symbol"]) or market.quote(leader["symbol"], fundamentals=False)
            leader_rows.append(
                {
                    "symbol": leader["symbol"],
                    "name": leader.get("name") or quote.get("name"),
                    "price": quote.get("price"),
                    "change_pct": quote.get("change_pct"),
                }
            )
        quote = quotes.get(item["symbol"], market._empty_quote(item["symbol"]))
        sectors.append(
            {
                **item,
                "price": quote.get("price"),
                "change_pct": quote.get("change_pct"),
                "return_1m": quote.get("return_1m"),
                "return_1y": quote.get("return_1y"),
                "available": quote.get("available"),
                "leaders": leader_rows,
            }
        )

    countries = _attach_returns(list(universe.COUNTRY_ETFS), quotes)
    categories = []
    for item in universe.etf_category_counts():
        quote = quotes.get(item["benchmark"], market._empty_quote(item["benchmark"]))
        categories.append(
            {
                **item,
                "price": quote.get("price"),
                "change_pct": quote.get("change_pct"),
                "return_1m": quote.get("return_1m"),
                "return_1y": quote.get("return_1y"),
                "available": quote.get("available"),
            }
        )

    return {
        "sectors": sectors,
        "countries": countries,
        "etf_categories": categories,
        "dataset_loaded": {
            "equities": catalog.is_loaded("equities"),
            "etfs": catalog.is_loaded("etfs"),
        },
    }


def watchlist_quotes(symbols: list[str]) -> dict[str, Any]:
    cleaned = []
    for symbol in symbols:
        ticker = str(symbol).strip().upper()
        if ticker and ticker not in cleaned:
            cleaned.append(ticker)
    quotes = market.snapshot(cleaned, fundamentals=True) if cleaned else {}
    rows = []
    for symbol in cleaned:
        quote = quotes.get(symbol, market._empty_quote(symbol))
        listing = universe.lookup_listing(symbol)
        rows.append(
            {
                "symbol": symbol,
                "name": quote.get("name") or (listing or {}).get("name"),
                "price": quote.get("price"),
                "change_pct": quote.get("change_pct"),
                "return_1m": quote.get("return_1m"),
                "return_1y": quote.get("return_1y"),
                "market_cap": quote.get("market_cap"),
                "pe_trailing": quote.get("pe_trailing"),
                "dividend_yield": quote.get("dividend_yield"),
                "available": quote.get("available"),
            }
        )
    return {"symbols": cleaned, "rows": rows}
