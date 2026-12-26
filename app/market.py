"""Free Yahoo Finance market data via yfinance, with TTL caching and timeouts."""

from __future__ import annotations

import math
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeout
from concurrent.futures import as_completed
from typing import Any, Iterable

import pandas as pd

from app.cache import FUNDAMENTAL_TTL, HISTORY_TTL, SNAPSHOT_TTL, market_cache

DOWNLOAD_TIMEOUT = 18
INFO_TIMEOUT = 10
HISTORY_TIMEOUT = 16
MAX_INFO_WORKERS = 8

RANGE_SPEC: dict[str, dict[str, str]] = {
    "1D": {"period": "1d", "interval": "5m"},
    "5D": {"period": "5d", "interval": "15m"},
    "1M": {"period": "1mo", "interval": "1d"},
    "6M": {"period": "6mo", "interval": "1d"},
    "1Y": {"period": "1y", "interval": "1d"},
    "5Y": {"period": "5y", "interval": "1wk"},
}

_timeout_pool = ThreadPoolExecutor(max_workers=4, thread_name_prefix="yf-timeout")
_info_pool = ThreadPoolExecutor(max_workers=MAX_INFO_WORKERS, thread_name_prefix="yf-info")


def yahoo_symbol(symbol: str) -> str:
    text = str(symbol or "").strip().upper()
    if not text:
        return text
    if text.endswith("=X") or "-" in text or text.startswith("^"):
        return text
    if "." in text:
        root, suffix = text.rsplit(".", 1)
        # US share-class notation only (BRK.B -> BRK-B). Keep exchange suffixes such as VOD.L.
        if suffix in {"A", "B", "C"} and root.isalpha() and 1 <= len(root) <= 5:
            return f"{root}-{suffix}"
    return text


def _finite(value: Any) -> float | None:
    if value is None:
        return None
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if math.isnan(number) or math.isinf(number):
        return None
    return number


def _pct(current: float | None, previous: float | None) -> float | None:
    if current is None or previous is None or previous == 0:
        return None
    return ((current - previous) / previous) * 100.0


def _run_with_timeout(fn, timeout: float):
    future = _timeout_pool.submit(fn)
    try:
        return future.result(timeout=timeout)
    except FuturesTimeout:
        return None
    except Exception:
        return None


def _empty_quote(symbol: str) -> dict[str, Any]:
    return {
        "symbol": symbol,
        "yahoo_symbol": yahoo_symbol(symbol),
        "name": None,
        "price": None,
        "previous_close": None,
        "change": None,
        "change_pct": None,
        "market_cap": None,
        "volume": None,
        "week52_low": None,
        "week52_high": None,
        "week52_position": None,
        "currency": None,
        "exchange": None,
        "return_1m": None,
        "return_1y": None,
        "pe_trailing": None,
        "pe_forward": None,
        "price_sales": None,
        "price_book": None,
        "ev_ebitda": None,
        "dividend_yield": None,
        "beta": None,
        "profit_margin": None,
        "revenue_growth": None,
        "sector": None,
        "industry": None,
        "available": False,
        "error": None,
    }


def _week52_position(price: float | None, low: float | None, high: float | None) -> float | None:
    if price is None or low is None or high is None or high <= low:
        return None
    return max(0.0, min(100.0, ((price - low) / (high - low)) * 100.0))


def _normalize_yield(info: dict[str, Any]) -> float | None:
    trailing = _finite(info.get("trailingAnnualDividendYield"))
    if trailing is not None:
        return trailing * 100.0 if trailing <= 1 else trailing
    raw = _finite(info.get("dividendYield"))
    if raw is None:
        return None
    # yfinance 1.x typically already returns percent (AAPL ~0.33, PLD ~3.3).
    return raw


def _as_percent(value: Any) -> float | None:
    number = _finite(value)
    if number is None:
        return None
    return number * 100.0 if abs(number) <= 1.5 else number


def _closes_from_download(frame: pd.DataFrame | None, symbols: list[str]) -> dict[str, pd.Series]:
    result: dict[str, pd.Series] = {}
    if frame is None or frame.empty:
        return result

    yahoo_symbols = [yahoo_symbol(symbol) for symbol in symbols]
    if isinstance(frame.columns, pd.MultiIndex):
        level0 = set(map(str, frame.columns.get_level_values(0)))
        # group_by='ticker' -> (TICKER, Close); default -> (Close, TICKER)
        ticker_first = any(sym in level0 for sym in yahoo_symbols)
        for original, yahoo in zip(symbols, yahoo_symbols):
            try:
                if ticker_first:
                    series = frame[yahoo]["Close"] if yahoo in frame.columns.get_level_values(0) else None
                else:
                    series = frame["Close"][yahoo] if "Close" in frame.columns.get_level_values(0) else None
            except Exception:
                series = None
            if series is None:
                continue
            cleaned = pd.to_numeric(series, errors="coerce").dropna()
            if not cleaned.empty:
                result[original] = cleaned
        return result

    if len(symbols) == 1 and "Close" in frame.columns:
        cleaned = pd.to_numeric(frame["Close"], errors="coerce").dropna()
        if not cleaned.empty:
            result[symbols[0]] = cleaned
    return result


def _volume_from_download(frame: pd.DataFrame | None, symbols: list[str]) -> dict[str, float | None]:
    volumes: dict[str, float | None] = {symbol: None for symbol in symbols}
    if frame is None or frame.empty:
        return volumes
    yahoo_symbols = [yahoo_symbol(symbol) for symbol in symbols]
    try:
        if isinstance(frame.columns, pd.MultiIndex):
            level0 = set(map(str, frame.columns.get_level_values(0)))
            ticker_first = any(sym in level0 for sym in yahoo_symbols)
            for original, yahoo in zip(symbols, yahoo_symbols):
                try:
                    if ticker_first:
                        series = frame[yahoo]["Volume"]
                    else:
                        series = frame["Volume"][yahoo]
                    cleaned = pd.to_numeric(series, errors="coerce").dropna()
                    volumes[original] = _finite(cleaned.iloc[-1]) if not cleaned.empty else None
                except Exception:
                    continue
        elif len(symbols) == 1 and "Volume" in frame.columns:
            cleaned = pd.to_numeric(frame["Volume"], errors="coerce").dropna()
            volumes[symbols[0]] = _finite(cleaned.iloc[-1]) if not cleaned.empty else None
    except Exception:
        return volumes
    return volumes


def _download(symbols: list[str], period: str, interval: str) -> pd.DataFrame | None:
    if not symbols:
        return None
    yahoo = [yahoo_symbol(symbol) for symbol in symbols]
    unique = list(dict.fromkeys(yahoo))

    def _fetch():
        import yfinance as yf

        return yf.download(
            unique if len(unique) > 1 else unique[0],
            period=period,
            interval=interval,
            group_by="ticker",
            threads=True,
            progress=False,
            auto_adjust=True,
            timeout=DOWNLOAD_TIMEOUT,
        )

    return _run_with_timeout(_fetch, DOWNLOAD_TIMEOUT + 4)


def _history_metrics(closes: pd.Series) -> dict[str, float | None]:
    if closes is None or closes.empty:
        return {
            "price": None,
            "previous_close": None,
            "change": None,
            "change_pct": None,
            "week52_low": None,
            "week52_high": None,
            "week52_position": None,
            "return_1m": None,
            "return_1y": None,
        }
    price = _finite(closes.iloc[-1])
    previous = _finite(closes.iloc[-2]) if len(closes) >= 2 else None
    change = (price - previous) if price is not None and previous is not None else None
    window = closes.tail(252)
    low = _finite(window.min())
    high = _finite(window.max())
    month_ago = _finite(closes.iloc[-22]) if len(closes) >= 22 else _finite(closes.iloc[0])
    year_ago = _finite(closes.iloc[0])
    return {
        "price": price,
        "previous_close": previous,
        "change": change,
        "change_pct": _pct(price, previous),
        "week52_low": low,
        "week52_high": high,
        "week52_position": _week52_position(price, low, high),
        "return_1m": _pct(price, month_ago),
        "return_1y": _pct(price, year_ago) if len(closes) >= 40 else None,
    }


def _fetch_info(symbol: str) -> dict[str, Any]:
    cache_key = f"info:{yahoo_symbol(symbol)}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    def _load() -> dict[str, Any]:
        import yfinance as yf

        ticker = yf.Ticker(yahoo_symbol(symbol))
        info = ticker.info or {}
        return info if isinstance(info, dict) else {}

    info = _run_with_timeout(_load, INFO_TIMEOUT) or {}
    market_cache.set(cache_key, info, FUNDAMENTAL_TTL)
    return info


def _apply_info(quote: dict[str, Any], info: dict[str, Any]) -> dict[str, Any]:
    if not info:
        return quote
    price = quote.get("price") or _finite(info.get("currentPrice") or info.get("regularMarketPrice"))
    previous = quote.get("previous_close") or _finite(
        info.get("previousClose") or info.get("regularMarketPreviousClose")
    )
    low = quote.get("week52_low") or _finite(info.get("fiftyTwoWeekLow"))
    high = quote.get("week52_high") or _finite(info.get("fiftyTwoWeekHigh"))
    quote.update(
        {
            "name": quote.get("name") or info.get("shortName") or info.get("longName"),
            "price": price,
            "previous_close": previous,
            "change": (price - previous) if price is not None and previous is not None else quote.get("change"),
            "change_pct": _pct(price, previous) if price is not None and previous is not None else quote.get("change_pct"),
            "market_cap": quote.get("market_cap") or _finite(info.get("marketCap")),
            "volume": quote.get("volume") or _finite(info.get("volume") or info.get("regularMarketVolume")),
            "week52_low": low,
            "week52_high": high,
            "week52_position": _week52_position(price, low, high),
            "currency": quote.get("currency") or info.get("currency"),
            "exchange": quote.get("exchange") or info.get("exchange"),
            "pe_trailing": _finite(info.get("trailingPE")),
            "pe_forward": _finite(info.get("forwardPE")),
            "price_sales": _finite(info.get("priceToSalesTrailing12Months")),
            "price_book": _finite(info.get("priceToBook")),
            "ev_ebitda": _finite(info.get("enterpriseToEbitda")),
            "dividend_yield": _normalize_yield(info),
            "beta": _finite(info.get("beta")),
            "profit_margin": _as_percent(info.get("profitMargins")),
            "revenue_growth": _as_percent(info.get("revenueGrowth")),
            "sector": info.get("sector"),
            "industry": info.get("industry"),
        }
    )
    quote["available"] = quote.get("price") is not None or bool(info)
    return quote


def snapshot(
    symbols: Iterable[str],
    *,
    fundamentals: bool = True,
) -> dict[str, dict[str, Any]]:
    cleaned = [str(symbol).strip() for symbol in symbols if str(symbol).strip()]
    unique = list(dict.fromkeys(cleaned))
    if not unique:
        return {}

    cache_key = f"snap:{int(fundamentals)}:{','.join(unique)}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    quotes = {symbol: _empty_quote(symbol) for symbol in unique}
    frame = _download(unique, period="1y", interval="1d")
    closes = _closes_from_download(frame, unique)
    volumes = _volume_from_download(frame, unique)

    for symbol in unique:
        metrics = _history_metrics(closes.get(symbol, pd.Series(dtype=float)))
        quotes[symbol].update(metrics)
        quotes[symbol]["volume"] = volumes.get(symbol)
        quotes[symbol]["available"] = metrics["price"] is not None

    if fundamentals:
        missing = [symbol for symbol in unique]
        futures = {_info_pool.submit(_fetch_info, symbol): symbol for symbol in missing}
        try:
            for future in as_completed(futures, timeout=INFO_TIMEOUT + 10):
                symbol = futures[future]
                try:
                    info = future.result()
                except Exception:
                    info = {}
                quotes[symbol] = _apply_info(quotes[symbol], info or {})
        except Exception:
            for symbol in unique:
                cached_info = market_cache.get(f"info:{yahoo_symbol(symbol)}")
                if cached_info:
                    quotes[symbol] = _apply_info(quotes[symbol], cached_info)

    market_cache.set(cache_key, quotes, SNAPSHOT_TTL)
    return quotes


def quote(symbol: str, *, fundamentals: bool = True) -> dict[str, Any]:
    payload = snapshot([symbol], fundamentals=fundamentals)
    return payload.get(symbol) or _empty_quote(symbol)


def history(symbol: str, range_key: str = "1Y") -> dict[str, Any]:
    key = range_key.upper() if range_key else "1Y"
    if key not in RANGE_SPEC:
        key = "1Y"
    cache_key = f"hist:{yahoo_symbol(symbol)}:{key}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    spec = RANGE_SPEC[key]
    frame = _download([symbol], period=spec["period"], interval=spec["interval"])
    closes = _closes_from_download(frame, [symbol]).get(symbol)
    points: list[dict[str, Any]] = []
    if closes is not None:
        for stamp, value in closes.items():
            price = _finite(value)
            if price is None:
                continue
            if hasattr(stamp, "isoformat"):
                label = stamp.isoformat()
            else:
                label = str(stamp)
            points.append({"t": label, "close": price})

    payload = {
        "symbol": symbol,
        "yahoo_symbol": yahoo_symbol(symbol),
        "range": key,
        "points": points,
        "available": bool(points),
    }
    market_cache.set(cache_key, payload, HISTORY_TTL)
    return payload


def history_many(symbols: Iterable[str], range_key: str = "1Y") -> dict[str, list[dict[str, Any]]]:
    key = range_key.upper() if range_key else "1Y"
    if key not in RANGE_SPEC:
        key = "1Y"
    cleaned = [str(symbol).strip() for symbol in symbols if str(symbol).strip()]
    unique = list(dict.fromkeys(cleaned))
    cache_key = f"histmany:{key}:{','.join(unique)}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    spec = RANGE_SPEC[key]
    frame = _download(unique, period=spec["period"], interval=spec["interval"])
    closes = _closes_from_download(frame, unique)
    payload: dict[str, list[dict[str, Any]]] = {}
    for symbol in unique:
        series = closes.get(symbol)
        points: list[dict[str, Any]] = []
        if series is not None:
            for stamp, value in series.items():
                price = _finite(value)
                if price is None:
                    continue
                label = stamp.isoformat() if hasattr(stamp, "isoformat") else str(stamp)
                points.append({"t": label, "close": price})
        payload[symbol] = points
    market_cache.set(cache_key, payload, HISTORY_TTL)
    return payload


def normalize_series(points: list[dict[str, Any]]) -> list[dict[str, Any]]:
    if not points:
        return []
    base = _finite(points[0].get("close"))
    if base is None or base == 0:
        return []
    normalized = []
    for point in points:
        close = _finite(point.get("close"))
        if close is None:
            continue
        normalized.append({"t": point["t"], "value": (close / base) * 100.0, "close": close})
    return normalized
