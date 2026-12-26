"""Curated liquid universes and FinanceDatabase real-estate helpers."""

from __future__ import annotations

import re
from typing import Any

import pandas as pd

from app import catalog

REIT_INDUSTRIES = (
    "Diversified REITs",
    "Health Care REITs",
    "Hotel REITs",
    "Industrial REITs",
    "Mortgage REITs",
    "Office REITs",
    "Residential REITs",
    "Retail REITs",
    "Specialty REITs",
)

BUILDING_INDUSTRIES = (
    "Building Materials",
    "Building Products",
    "Construction & Engineering",
)

REAL_ESTATE_INDUSTRIES = REIT_INDUSTRIES + (
    "Real Estate Development & Services",
) + BUILDING_INDUSTRIES

HOMEBUILDER_TICKERS = (
    "DHI",
    "LEN",
    "PHM",
    "NVR",
    "TOL",
    "KBH",
    "MTH",
    "CCS",
    "MHO",
    "LGIH",
    "DFH",
    "SKY",
    "CVCO",
    "BZH",
    "GRBK",
    "HOV",
)

LIQUID_REITS = (
    "PLD",
    "AMT",
    "EQIX",
    "WELL",
    "SPG",
    "O",
    "DLR",
    "PSA",
    "CCI",
    "VICI",
    "EXR",
    "AVB",
    "EQR",
    "INVH",
    "IRM",
    "SBAC",
    "WY",
    "ARE",
    "VTR",
    "MAA",
    "ESS",
    "CPT",
    "UDR",
    "HST",
    "KIM",
    "REG",
    "BXP",
    "FRT",
    "DOC",
    "LAMR",
)

LIQUID_BUILDING = (
    "SHW",
    "VMC",
    "MLM",
    "MAS",
    "OC",
    "BLDR",
    "EXP",
    "JHX",
    "TREX",
    "AWI",
    "PWR",
    "FIX",
    "EME",
    "MTZ",
    "ACM",
    "J",
    "URI",
    "FAST",
)

LIQUID_COMMERCIAL = (
    "CBRE",
    "JLL",
    "CSGP",
    "ZG",
    "RKT",
    "COMP",
)

LIQUID_REAL_ESTATE = tuple(
    dict.fromkeys(
        [
            *LIQUID_REITS,
            *HOMEBUILDER_TICKERS,
            *LIQUID_BUILDING,
            *LIQUID_COMMERCIAL,
        ]
    )
)

SECTOR_ETFS = (
    {"symbol": "XLK", "name": "Technology", "sector": "Information Technology", "leaders": ["AAPL", "MSFT", "NVDA", "AVGO"]},
    {"symbol": "XLF", "name": "Financials", "sector": "Financials", "leaders": ["JPM", "BRK-B", "V", "MA"]},
    {"symbol": "XLV", "name": "Health Care", "sector": "Health Care", "leaders": ["LLY", "UNH", "JNJ", "ABBV"]},
    {"symbol": "XLE", "name": "Energy", "sector": "Energy", "leaders": ["XOM", "CVX", "COP", "EOG"]},
    {"symbol": "XLI", "name": "Industrials", "sector": "Industrials", "leaders": ["GE", "CAT", "UNP", "HON"]},
    {"symbol": "XLY", "name": "Consumer Discretionary", "sector": "Consumer Discretionary", "leaders": ["AMZN", "TSLA", "HD", "MCD"]},
    {"symbol": "XLP", "name": "Consumer Staples", "sector": "Consumer Staples", "leaders": ["WMT", "PG", "KO", "COST"]},
    {"symbol": "XLU", "name": "Utilities", "sector": "Utilities", "leaders": ["NEE", "SO", "DUK", "CEG"]},
    {"symbol": "XLB", "name": "Materials", "sector": "Materials", "leaders": ["LIN", "SHW", "APD", "FCX"]},
    {"symbol": "XLRE", "name": "Real Estate", "sector": "Real Estate", "leaders": ["PLD", "AMT", "EQIX", "WELL"]},
    {"symbol": "XLC", "name": "Communication Services", "sector": "Communication Services", "leaders": ["META", "GOOGL", "NFLX", "DIS"]},
)

COUNTRY_ETFS = (
    {"symbol": "SPY", "name": "S&P 500", "country": "United States", "region": "North America"},
    {"symbol": "QQQ", "name": "Nasdaq 100", "country": "United States", "region": "North America"},
    {"symbol": "EWZ", "name": "Brazil", "country": "Brazil", "region": "Latin America"},
    {"symbol": "EWJ", "name": "Japan", "country": "Japan", "region": "Asia"},
    {"symbol": "EWG", "name": "Germany", "country": "Germany", "region": "Europe"},
    {"symbol": "EWU", "name": "United Kingdom", "country": "United Kingdom", "region": "Europe"},
    {"symbol": "EWC", "name": "Canada", "country": "Canada", "region": "North America"},
    {"symbol": "MCHI", "name": "China", "country": "China", "region": "Asia"},
    {"symbol": "INDA", "name": "India", "country": "India", "region": "Asia"},
    {"symbol": "EWA", "name": "Australia", "country": "Australia", "region": "Asia Pacific"},
)

ETF_CATEGORIES = (
    {"key": "us_equity", "label": "US Equity", "benchmark": "SPY", "category_group": "Equities", "category": "Large Cap"},
    {"key": "nasdaq", "label": "Growth / Nasdaq", "benchmark": "QQQ", "category_group": "Equities", "category": "Large Cap"},
    {"key": "fixed_income", "label": "Fixed Income", "benchmark": "AGG", "category_group": "Fixed Income", "category": "Bonds"},
    {"key": "treasuries", "label": "Treasuries", "benchmark": "IEF", "category_group": "Fixed Income", "category": "Treasury Bonds"},
    {"key": "high_yield", "label": "High Yield", "benchmark": "HYG", "category_group": "Fixed Income", "category": "High Yield Bonds"},
    {"key": "real_estate", "label": "Real Estate", "benchmark": "VNQ", "category_group": "Real Estate", "category": "REITs"},
    {"key": "gold", "label": "Gold", "benchmark": "GLD", "category_group": "Commodities", "category": "Commodities Broad Basket"},
    {"key": "commodities", "label": "Broad Commodities", "benchmark": "DBC", "category_group": "Commodities", "category": "Commodities Broad Basket"},
    {"key": "emerging", "label": "Emerging Markets", "benchmark": "EEM", "category_group": "Equities", "category": "Emerging Markets"},
    {"key": "developed", "label": "Developed ex-US", "benchmark": "EFA", "category_group": "Equities", "category": "Developed Markets"},
    {"key": "small_cap", "label": "US Small Cap", "benchmark": "IWM", "category_group": "Equities", "category": "Small Cap"},
    {"key": "dividend", "label": "Dividend Equity", "benchmark": "VYM", "category_group": "Equities", "category": "Value"},
)

HOMEBUILDER_NAME = re.compile(
    r"home|homes|builder|housing|horton|lennar|pulte|toll brothers|kb home|meritage|beazer|skyline",
    re.IGNORECASE,
)
PREFERRED_NAME = re.compile(
    r"preferred|depositary|warrant|\bunits?\b|\bnotes?\b|perpetual",
    re.IGNORECASE,
)
PREFERRED_SYMBOL = re.compile(r"(\^|-P[A-Z]?$|GP$)")

CAP_RANK = {
    "Mega Cap": 0,
    "Large Cap": 1,
    "Mid Cap": 2,
    "Small Cap": 3,
    "Micro Cap": 4,
    "Nano Cap": 5,
}

SCREENER_CATEGORIES = (
    {"key": "all", "label": "All Real Estate"},
    {"key": "reits", "label": "REITs"},
    {"key": "homebuilders", "label": "Homebuilders"},
    {"key": "building", "label": "Building Materials & Construction"},
    {"key": "commercial", "label": "Commercial / Industrial"},
)


def _row_record(symbol: Any, row: pd.Series) -> dict[str, Any]:
    return {
        "symbol": str(symbol),
        "name": catalog.json_value(row["name"]) if "name" in row.index else None,
        "country": catalog.json_value(row["country"]) if "country" in row.index else None,
        "sector": catalog.json_value(row["sector"]) if "sector" in row.index else None,
        "industry": catalog.json_value(row["industry"]) if "industry" in row.index else None,
        "industry_group": catalog.json_value(row["industry_group"]) if "industry_group" in row.index else None,
        "exchange": catalog.json_value(row["exchange"]) if "exchange" in row.index else None,
        "market_cap_bucket": catalog.json_value(row["market_cap"]) if "market_cap" in row.index else None,
        "currency": catalog.json_value(row["currency"]) if "currency" in row.index else None,
    }


def lookup_listing(symbol: str) -> dict[str, Any] | None:
    needle = str(symbol).strip()
    if not needle:
        return None
    for asset_class in catalog.CLASS_ORDER:
        if not catalog.is_loaded(asset_class):
            continue
        try:
            fields = catalog.symbol_detail(asset_class, needle)
        except KeyError:
            continue
        except Exception:
            continue
        fields["asset_class"] = asset_class
        return fields
    return None


def _us_primary_equities() -> pd.DataFrame | None:
    if not catalog.is_loaded("equities"):
        return None
    try:
        return catalog.select_frame(
            "equities",
            {"country": "United States"},
            only_primary_listing=True,
        )
    except Exception:
        return None


def _is_homebuilder(symbol: str, row: pd.Series) -> bool:
    if symbol.upper() in HOMEBUILDER_TICKERS:
        return True
    industry = str(row["industry"]) if "industry" in row.index and pd.notna(row["industry"]) else ""
    name = str(row["name"]) if "name" in row.index and pd.notna(row["name"]) else ""
    if industry == "Household Durables" and HOMEBUILDER_NAME.search(name):
        return True
    return False


def is_common_equity(symbol: str, row: pd.Series | dict[str, Any] | None = None) -> bool:
    ticker = str(symbol)
    if PREFERRED_SYMBOL.search(ticker):
        return False
    name = ""
    market = ""
    delisted = False
    if row is not None:
        if isinstance(row, dict):
            name = str(row.get("name") or "")
            market = str(row.get("market") or "")
            delisted = bool(row.get("delisted"))
        else:
            name = str(row["name"]) if "name" in row.index and pd.notna(row.get("name")) else ""
            market = str(row["market"]) if "market" in row.index and pd.notna(row.get("market")) else ""
            delisted = bool(row["delisted"]) if "delisted" in row.index and pd.notna(row.get("delisted")) else False
    if delisted:
        return False
    if PREFERRED_NAME.search(name):
        return False
    if market == "OTC Markets":
        return False
    return True


def classify_real_estate(symbol: str, industry: str | None, name: str | None = None) -> str:
    industry = industry or ""
    if symbol.upper() in HOMEBUILDER_TICKERS or (
        industry == "Household Durables" and HOMEBUILDER_NAME.search(name or "")
    ):
        return "homebuilders"
    if industry in REIT_INDUSTRIES:
        return "reits"
    if industry in BUILDING_INDUSTRIES:
        return "building"
    if industry in {"Real Estate Development & Services", "Mortgage Finance"} or symbol.upper() in LIQUID_COMMERCIAL:
        return "commercial"
    if industry in REIT_INDUSTRIES or "REIT" in industry:
        return "reits"
    return "all"


def real_estate_catalog() -> list[dict[str, Any]]:
    frame = _us_primary_equities()
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()
    if frame is not None and not frame.empty:
        for symbol, row in frame.iterrows():
            ticker = str(symbol)
            industry = str(row["industry"]) if "industry" in row.index and pd.notna(row.get("industry")) else ""
            sector = str(row["sector"]) if "sector" in row.index and pd.notna(row.get("sector")) else ""
            include = (
                sector == "Real Estate"
                or industry in REAL_ESTATE_INDUSTRIES
                or _is_homebuilder(ticker, row)
                or ticker.upper() in LIQUID_REAL_ESTATE
            )
            if not include or not is_common_equity(ticker, row):
                continue
            record = _row_record(ticker, row)
            record["category"] = classify_real_estate(ticker, record.get("industry"), record.get("name"))
            rows.append(record)
            seen.add(ticker.upper())

    for ticker in LIQUID_REAL_ESTATE:
        if ticker.upper() in seen:
            continue
        rows.append(
            {
                "symbol": ticker,
                "name": None,
                "country": "United States",
                "sector": "Real Estate",
                "industry": None,
                "industry_group": None,
                "exchange": None,
                "market_cap_bucket": None,
                "currency": "USD",
                "category": classify_real_estate(ticker, None, None),
            }
        )
    return rows


def liquid_real_estate(category: str = "all") -> list[dict[str, Any]]:
    catalog_rows = {row["symbol"].upper(): row for row in real_estate_catalog()}
    selected: list[str]
    if category == "reits":
        selected = list(LIQUID_REITS)
    elif category == "homebuilders":
        selected = list(HOMEBUILDER_TICKERS)
    elif category == "building":
        selected = list(LIQUID_BUILDING)
    elif category == "commercial":
        selected = list(LIQUID_COMMERCIAL) + ["PLD", "AMT", "EQIX", "SPG", "O"]
    else:
        selected = list(LIQUID_REAL_ESTATE)

    rows = []
    for ticker in selected:
        record = catalog_rows.get(ticker.upper()) or {
            "symbol": ticker,
            "name": None,
            "country": "United States",
            "sector": "Real Estate",
            "industry": None,
            "industry_group": None,
            "exchange": None,
            "market_cap_bucket": None,
            "currency": "USD",
            "category": classify_real_estate(ticker, None, None),
        }
        rows.append(record)
    return rows


def peer_candidates(symbol: str, limit: int = 8) -> dict[str, Any]:
    listing = lookup_listing(symbol)
    if listing is None:
        # Try loading equities on demand for peer lookup.
        try:
            listing = catalog.symbol_detail("equities", symbol)
            listing["asset_class"] = "equities"
        except Exception:
            listing = None

    if not listing or listing.get("asset_class") not in {None, "equities"}:
        return {"symbol": symbol, "listing": listing, "peers": []}

    industry = listing.get("industry")
    sector = listing.get("sector")
    country = listing.get("country") or "United States"
    peers: list[dict[str, Any]] = []
    try:
        filters: dict[str, str | None] = {"country": str(country) if country else None}
        if industry:
            filters["industry"] = str(industry)
        elif sector:
            filters["sector"] = str(sector)
        frame = catalog.select_frame("equities", filters, only_primary_listing=True)
        ranked = []
        for peer_symbol, row in frame.iterrows():
            ticker = str(peer_symbol)
            if ticker.casefold() == str(symbol).casefold():
                continue
            if not is_common_equity(ticker, row):
                continue
            record = _row_record(ticker, row)
            ranked.append(record)
        ranked.sort(
            key=lambda item: (
                CAP_RANK.get(str(item.get("market_cap_bucket") or ""), 9),
                str(item.get("symbol") or ""),
            )
        )
        peers = ranked[:limit]
    except Exception:
        peers = []
    return {
        "symbol": symbol,
        "listing": listing,
        "industry": industry,
        "sector": sector,
        "country": country,
        "peers": peers,
    }


def sector_leaders(sector: str, fallback: list[str], limit: int = 4) -> list[dict[str, Any]]:
    leaders: list[dict[str, Any]] = []
    seen: set[str] = set()
    for ticker in fallback:
        leaders.append({"symbol": ticker, "name": None, "sector": sector})
        seen.add(ticker.upper())
        if len(leaders) >= limit:
            return leaders

    frame = _us_primary_equities()
    if frame is None or frame.empty or "sector" not in frame.columns:
        return leaders
    subset = frame[frame["sector"] == sector]
    ranked = []
    for symbol, row in subset.iterrows():
        ticker = str(symbol)
        if ticker.upper() in seen:
            continue
        if not is_common_equity(ticker, row):
            continue
        ranked.append(_row_record(ticker, row))
    ranked.sort(key=lambda item: CAP_RANK.get(str(item.get("market_cap_bucket") or ""), 9))
    for item in ranked:
        leaders.append(item)
        if len(leaders) >= limit:
            break
    return leaders[:limit]


def etf_category_counts() -> list[dict[str, Any]]:
    payload = []
    loaded = catalog.is_loaded("etfs")
    frame = None
    if loaded:
        try:
            frame = catalog.get_instance("etfs").data
        except Exception:
            frame = None
    for item in ETF_CATEGORIES:
        count = None
        if frame is not None:
            try:
                subset = frame
                if item.get("category_group") and "category_group" in subset.columns:
                    subset = subset[subset["category_group"] == item["category_group"]]
                if item.get("category") and "category" in subset.columns:
                    matched = subset[subset["category"] == item["category"]]
                    if not matched.empty:
                        subset = matched
                count = int(len(subset))
            except Exception:
                count = None
        payload.append({**item, "catalog_count": count})
    return payload
