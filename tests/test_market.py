from fastapi.testclient import TestClient

from app import market, research
from app.cache import market_cache
from app.main import app

client = TestClient(app)


def _quote(symbol: str, price: float = 100.0) -> dict:
    payload = market._empty_quote(symbol)
    payload.update(
        {
            "name": f"{symbol} Inc.",
            "price": price,
            "previous_close": price - 1,
            "change": 1.0,
            "change_pct": 1.01,
            "market_cap": 1_000_000_000,
            "volume": 1_000_000,
            "week52_low": 80.0,
            "week52_high": 120.0,
            "week52_position": 50.0,
            "return_1m": 2.5,
            "return_1y": 12.0,
            "pe_trailing": 18.2,
            "pe_forward": 16.0,
            "price_sales": 4.1,
            "price_book": 3.2,
            "ev_ebitda": 11.0,
            "dividend_yield": 1.4,
            "beta": 1.05,
            "profit_margin": 22.0,
            "revenue_growth": 8.0,
            "available": True,
        }
    )
    return payload


def setup_function() -> None:
    market_cache.clear()


def test_yahoo_symbol_maps_class_shares() -> None:
    assert market.yahoo_symbol("BRK.B") == "BRK-B"
    assert market.yahoo_symbol("AAPL") == "AAPL"
    assert market.yahoo_symbol("VOD.L") == "VOD.L"
    assert market.yahoo_symbol("7203.T") == "7203.T"


def test_screener_sort_keeps_missing_metrics_last() -> None:
    rows = [
        {"symbol": "AAA", "market_cap": None},
        {"symbol": "BBB", "market_cap": 10},
        {"symbol": "CCC", "market_cap": 30},
    ]
    descending = research._sort_rows(rows, "market_cap", "desc")
    assert [row["symbol"] for row in descending] == ["CCC", "BBB", "AAA"]
    ascending = research._sort_rows(rows, "market_cap", "asc")
    assert [row["symbol"] for row in ascending] == ["BBB", "CCC", "AAA"]


def test_normalize_series_base_100() -> None:
    points = [{"t": "a", "close": 50.0}, {"t": "b", "close": 75.0}]
    normalized = market.normalize_series(points)
    assert normalized[0]["value"] == 100.0
    assert normalized[1]["value"] == 150.0


def test_quote_history_and_research_degrade(monkeypatch) -> None:
    monkeypatch.setattr(market, "quote", lambda symbol, fundamentals=True: _quote(symbol, 190.0))
    monkeypatch.setattr(
        market,
        "history",
        lambda symbol, range_key="1Y": {
            "symbol": symbol,
            "range": range_key,
            "points": [{"t": "2026-01-01", "close": 180.0}, {"t": "2026-01-02", "close": 190.0}],
            "available": True,
        },
    )
    monkeypatch.setattr(
        research,
        "research",
        lambda symbol: {**_quote(symbol, 190.0), "peers": [], "catalog": None},
    )
    monkeypatch.setattr(
        research,
        "peers",
        lambda symbol, limit=8: {
            "symbol": symbol,
            "peers": [{"symbol": "MSFT", "price": 400.0, "change_pct": 0.4}],
        },
    )

    quote = client.get("/api/quote/AAPL")
    assert quote.status_code == 200
    assert quote.json()["price"] == 190.0

    history = client.get("/api/history/AAPL", params={"range": "1M"})
    assert history.status_code == 200
    assert history.json()["available"] is True
    assert len(history.json()["points"]) == 2

    detail = client.get("/api/research/AAPL")
    assert detail.status_code == 200
    assert detail.json()["symbol"] == "AAPL"

    peers = client.get("/api/peers/AAPL")
    assert peers.status_code == 200
    assert peers.json()["peers"][0]["symbol"] == "MSFT"


def test_missing_market_data_returns_nulls_not_500(monkeypatch) -> None:
    monkeypatch.setattr(market, "snapshot", lambda symbols, fundamentals=True: {})
    monkeypatch.setattr(
        market,
        "quote",
        lambda symbol, fundamentals=True: market._empty_quote(symbol),
    )
    response = client.get("/api/quote/NOTAREALTICKERXYZ")
    assert response.status_code == 200
    body = response.json()
    assert body["price"] is None
    assert body["available"] is False


def test_screener_compare_watchlist_macro(monkeypatch) -> None:
    def fake_snapshot(symbols, fundamentals=True):
        return {symbol: _quote(symbol, 50.0 + idx) for idx, symbol in enumerate(symbols)}

    monkeypatch.setattr(market, "snapshot", fake_snapshot)
    monkeypatch.setattr(market, "quote", lambda symbol, fundamentals=True: _quote(symbol))
    monkeypatch.setattr(
        market,
        "history_many",
        lambda symbols, range_key="1Y": {
            symbol: [{"t": "2026-01-01", "close": 10.0}, {"t": "2026-06-01", "close": 12.0}]
            for symbol in symbols
        },
    )

    screener = client.get("/api/screener/real-estate", params={"category": "reits"})
    assert screener.status_code == 200
    body = screener.json()
    assert body["total"] > 0
    assert body["rows"][0]["symbol"]
    assert "price" in body["rows"][0]
    symbols = {row["symbol"] for row in body["rows"]}
    assert "PLD" in symbols

    export = client.get("/api/screener/real-estate/export", params={"category": "homebuilders"})
    assert export.status_code == 200
    assert "text/csv" in export.headers["content-type"]
    assert "DHI" in export.text

    compare = client.get("/api/compare", params={"symbols": "AAPL,MSFT,NVDA,PLD,DHI,GOOG", "range": "1Y"})
    assert compare.status_code == 200
    compared = compare.json()
    assert compared["symbols"] == ["AAPL", "MSFT", "NVDA", "PLD", "DHI"]
    assert compared["series"]["AAPL"][0]["value"] == 100.0
    assert len(compared["metrics"]) == 5

    watch = client.get("/api/watchlist", params={"symbols": "AAPL,PLD"})
    assert watch.status_code == 200
    assert [row["symbol"] for row in watch.json()["rows"]] == ["AAPL", "PLD"]

    macro = client.get("/api/macro")
    assert macro.status_code == 200
    payload = macro.json()
    sector_symbols = {item["symbol"] for item in payload["sectors"]}
    assert {"XLK", "XLF", "XLRE"} <= sector_symbols
    country_symbols = {item["symbol"] for item in payload["countries"]}
    assert {"SPY", "EWJ", "INDA"} <= country_symbols
    assert payload["etf_categories"]


def test_compare_rejects_empty_gracefully() -> None:
    response = client.get("/api/compare")
    assert response.status_code == 200
    assert response.json()["symbols"] == []
