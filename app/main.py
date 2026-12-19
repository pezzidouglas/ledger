"""FastAPI application wrapping FinanceDatabase."""

from __future__ import annotations

import io
import threading
from pathlib import Path
from typing import Any
from urllib.parse import quote

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from app import catalog, market, research

APP_HOST = "0.0.0.0"
APP_PORT = 48217
ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DIST = ROOT / "frontend" / "dist"

app = FastAPI(
    title="Ledger Market Research Terminal",
    description="FinanceDatabase explorer with free delayed quotes, charts, screeners, and macro maps.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _collect_filters(
    country: str | None,
    sector: str | None,
    industry_group: str | None,
    industry: str | None,
    exchange: str | None,
    market: str | None,
    market_cap: str | None,
    currency: str | None,
    mic: str | None,
    category_group: str | None,
    category: str | None,
    family: str | None,
    base_currency: str | None,
    quote_currency: str | None,
    cryptocurrency: str | None,
) -> dict[str, str | None]:
    return {
        "country": country,
        "sector": sector,
        "industry_group": industry_group,
        "industry": industry,
        "exchange": exchange,
        "market": market,
        "market_cap": market_cap,
        "currency": currency,
        "mic": mic,
        "category_group": category_group,
        "category": category,
        "family": family,
        "base_currency": base_currency,
        "quote_currency": quote_currency,
        "cryptocurrency": cryptocurrency,
    }


def _http_unknown_class(asset_class: str) -> None:
    try:
        catalog.get_config(asset_class)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


def _warmup() -> None:
    for key in catalog.CLASS_ORDER:
        try:
            catalog.base_options(key)
        except Exception:
            continue
    catalog.warmup_all()


@app.on_event("startup")
def _startup() -> None:
    threading.Thread(target=_warmup, daemon=True, name="fd-warmup").start()


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/classes")
def list_classes() -> dict[str, Any]:
    return {"classes": catalog.list_classes()}


@app.get("/api/status")
def dataset_status() -> dict[str, Any]:
    return catalog.status()


@app.get("/api/options/{asset_class}")
def get_options(
    asset_class: str,
    country: str | None = None,
    sector: str | None = None,
    industry_group: str | None = None,
    industry: str | None = None,
    exchange: str | None = None,
    market: str | None = None,
    market_cap: str | None = None,
    currency: str | None = None,
    mic: str | None = None,
    category_group: str | None = None,
    category: str | None = None,
    family: str | None = None,
    base_currency: str | None = None,
    quote_currency: str | None = None,
    cryptocurrency: str | None = None,
    only_primary_listing: bool = False,
) -> dict[str, Any]:
    _http_unknown_class(asset_class)
    filters = _collect_filters(
        country,
        sector,
        industry_group,
        industry,
        exchange,
        market,
        market_cap,
        currency,
        mic,
        category_group,
        category,
        family,
        base_currency,
        quote_currency,
        cryptocurrency,
    )
    try:
        options = catalog.options_for(
            asset_class,
            filters,
            only_primary_listing=only_primary_listing,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    cfg = catalog.get_config(asset_class)
    return {
        "asset_class": asset_class,
        "filters": list(cfg.select_filters),
        "supports_primary_listing": cfg.supports_primary_listing,
        "options": options,
        "source": "select" if catalog.is_loaded(asset_class) and any(filters.values()) else "show_options",
    }


@app.get("/api/query/{asset_class}")
def query_symbols(
    asset_class: str,
    q: str = "",
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
    only_primary_listing: bool = False,
    country: str | None = None,
    sector: str | None = None,
    industry_group: str | None = None,
    industry: str | None = None,
    exchange: str | None = None,
    market: str | None = None,
    market_cap: str | None = None,
    currency: str | None = None,
    mic: str | None = None,
    category_group: str | None = None,
    category: str | None = None,
    family: str | None = None,
    base_currency: str | None = None,
    quote_currency: str | None = None,
    cryptocurrency: str | None = None,
) -> dict[str, Any]:
    _http_unknown_class(asset_class)
    cfg = catalog.get_config(asset_class)
    filters = _collect_filters(
        country,
        sector,
        industry_group,
        industry,
        exchange,
        market,
        market_cap,
        currency,
        mic,
        category_group,
        category,
        family,
        base_currency,
        quote_currency,
        cryptocurrency,
    )
    try:
        frame = catalog.query_frame(
            asset_class,
            filters,
            query=q,
            only_primary_listing=only_primary_listing,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    payload = catalog.paginate(frame, page, page_size, cfg.table_columns)
    payload.update(
        {
            "asset_class": asset_class,
            "query": q,
            "only_primary_listing": bool(only_primary_listing)
            if cfg.supports_primary_listing
            else False,
            "applied_filters": {key: value for key, value in filters.items() if value},
            "dataset_loaded": True,
            "dataset_rows": int(len(catalog.get_instance(asset_class).data)),
        }
    )
    return payload


@app.get("/api/symbol/{asset_class}/{symbol:path}")
def get_symbol(asset_class: str, symbol: str) -> dict[str, Any]:
    _http_unknown_class(asset_class)
    try:
        fields = catalog.symbol_detail(asset_class, symbol)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return {"asset_class": asset_class, "fields": fields}


@app.get("/api/export/{asset_class}")
def export_csv(
    asset_class: str,
    q: str = "",
    only_primary_listing: bool = False,
    country: str | None = None,
    sector: str | None = None,
    industry_group: str | None = None,
    industry: str | None = None,
    exchange: str | None = None,
    market: str | None = None,
    market_cap: str | None = None,
    currency: str | None = None,
    mic: str | None = None,
    category_group: str | None = None,
    category: str | None = None,
    family: str | None = None,
    base_currency: str | None = None,
    quote_currency: str | None = None,
    cryptocurrency: str | None = None,
) -> StreamingResponse:
    _http_unknown_class(asset_class)
    filters = _collect_filters(
        country,
        sector,
        industry_group,
        industry,
        exchange,
        market,
        market_cap,
        currency,
        mic,
        category_group,
        category,
        family,
        base_currency,
        quote_currency,
        cryptocurrency,
    )
    try:
        frame = catalog.query_frame(
            asset_class,
            filters,
            query=q,
            only_primary_listing=only_primary_listing,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    buffer = io.StringIO()
    export = frame.reset_index()
    if export.columns[0] != "symbol":
        export = export.rename(columns={export.columns[0]: "symbol"})
    export.to_csv(buffer, index=False)
    filename = f"financedatabase-{asset_class}.csv"
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f"attachment; filename=\"{filename}\"; filename*=UTF-8''{quote(filename)}"
        },
    )


def _split_symbols(raw: str | None, limit: int = 40) -> list[str]:
    if not raw:
        return []
    symbols: list[str] = []
    for part in raw.replace(";", ",").split(","):
        ticker = part.strip().upper()
        if ticker and ticker not in symbols:
            symbols.append(ticker)
        if len(symbols) >= limit:
            break
    return symbols


@app.get("/api/quote/{symbol:path}")
def get_quote(symbol: str) -> dict[str, Any]:
    try:
        return market.quote(symbol, fundamentals=True)
    except Exception as exc:
        payload = market._empty_quote(symbol)
        payload["error"] = str(exc)
        return payload


@app.get("/api/quotes")
def get_quotes(
    symbols: str = "",
    fundamentals: bool = True,
) -> dict[str, Any]:
    tickers = _split_symbols(symbols, limit=40)
    try:
        quotes = market.snapshot(tickers, fundamentals=fundamentals)
    except Exception:
        quotes = {ticker: market._empty_quote(ticker) for ticker in tickers}
    return {"symbols": tickers, "quotes": quotes}


@app.get("/api/history/{symbol:path}")
def get_history(symbol: str, range: str = "1Y") -> dict[str, Any]:
    try:
        return market.history(symbol, range)
    except Exception as exc:
        return {
            "symbol": symbol,
            "range": range,
            "points": [],
            "available": False,
            "error": str(exc),
        }


@app.get("/api/research/{symbol:path}")
def get_research(symbol: str) -> dict[str, Any]:
    try:
        return research.research(symbol)
    except Exception as exc:
        payload = market._empty_quote(symbol)
        payload["error"] = str(exc)
        payload["peers"] = []
        payload["catalog"] = None
        return payload


@app.get("/api/peers/{symbol:path}")
def get_peers(symbol: str, limit: int = Query(8, ge=1, le=16)) -> dict[str, Any]:
    try:
        return research.peers(symbol, limit=limit)
    except Exception as exc:
        return {"symbol": symbol, "peers": [], "error": str(exc)}


@app.get("/api/screener/real-estate")
def real_estate_screener(
    category: str = "all",
    universe: str = "liquid",
    q: str = "",
    sort: str = "market_cap",
    order: str = "desc",
    page: int = Query(1, ge=1),
    page_size: int = Query(80, ge=1, le=80),
) -> dict[str, Any]:
    try:
        return research.screener(
            category=category,
            universe_mode=universe,
            query=q,
            sort=sort,
            order=order,
            page=page,
            page_size=page_size,
        )
    except Exception as exc:
        return {
            "category": category,
            "universe": universe,
            "query": q,
            "rows": [],
            "total": 0,
            "page": page,
            "pages": 1,
            "error": str(exc),
            "categories": [],
        }


@app.get("/api/screener/real-estate/export")
def real_estate_export(
    category: str = "all",
    universe: str = "liquid",
    q: str = "",
    sort: str = "market_cap",
    order: str = "desc",
) -> StreamingResponse:
    try:
        csv_text = research.screener_csv(
            category=category,
            universe_mode=universe,
            query=q,
            sort=sort,
            order=order,
        )
    except Exception:
        csv_text = "symbol,name\n"
    filename = "ledger-real-estate-screener.csv"
    return StreamingResponse(
        iter([csv_text]),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f"attachment; filename=\"{filename}\"; filename*=UTF-8''{quote(filename)}"
        },
    )


@app.get("/api/compare")
def compare_symbols(symbols: str = "", range: str = "1Y") -> dict[str, Any]:
    tickers = _split_symbols(symbols, limit=research.COMPARE_LIMIT)
    try:
        return research.compare(tickers, range)
    except Exception as exc:
        return {
            "symbols": tickers,
            "range": range,
            "metrics": [],
            "series": {},
            "error": str(exc),
        }


@app.get("/api/macro")
def macro_map() -> dict[str, Any]:
    try:
        return research.macro()
    except Exception as exc:
        return {"sectors": [], "countries": [], "etf_categories": [], "error": str(exc)}


@app.get("/api/watchlist")
def watchlist_quotes(symbols: str = "") -> dict[str, Any]:
    tickers = _split_symbols(symbols, limit=50)
    try:
        return research.watchlist_quotes(tickers)
    except Exception as exc:
        return {"symbols": tickers, "rows": [], "error": str(exc)}


if (FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")


@app.get("/")
def landing_page() -> FileResponse:
    index = FRONTEND_DIST / "index.html"
    if not index.is_file():
        raise HTTPException(
            status_code=503,
            detail="Frontend is not built yet. Run `npm --prefix frontend run build`.",
        )
    return FileResponse(index)


@app.get("/{path:path}")
def spa_fallback(path: str) -> FileResponse:
    if path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not found")
    candidate = FRONTEND_DIST / path
    if candidate.is_file():
        return FileResponse(candidate)
    index = FRONTEND_DIST / "index.html"
    if not index.is_file():
        raise HTTPException(
            status_code=503,
            detail="Frontend is not built yet. Run `npm --prefix frontend run build`.",
        )
    return FileResponse(index)
