from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_classes_and_equity_options() -> None:
    classes = client.get("/api/classes")
    assert classes.status_code == 200
    keys = {item["key"] for item in classes.json()["classes"]}
    assert keys == {
        "equities",
        "etfs",
        "funds",
        "indices",
        "currencies",
        "cryptos",
        "moneymarkets",
    }

    options = client.get("/api/options/equities")
    assert options.status_code == 200
    payload = options.json()
    assert payload["source"] == "show_options"
    assert "United States" in payload["options"]["country"]
    assert "Insurance" in payload["options"]["industry"]


def test_currency_query_detail_and_export() -> None:
    query = client.get(
        "/api/query/currencies",
        params={"base_currency": "USD", "page_size": 10},
    )
    assert query.status_code == 200
    body = query.json()
    assert body["total"] > 0
    assert body["rows"][0]["symbol"]
    assert body["rows"][0]["base_currency"] == "USD"

    symbol = body["rows"][0]["symbol"]
    detail = client.get(f"/api/symbol/currencies/{symbol}")
    assert detail.status_code == 200
    fields = detail.json()["fields"]
    assert fields["symbol"] == symbol
    assert "quote_currency" in fields

    export = client.get("/api/export/currencies", params={"base_currency": "USD"})
    assert export.status_code == 200
    assert "text/csv" in export.headers["content-type"]
    lines = export.text.strip().splitlines()
    assert lines[0].startswith("symbol,")
    assert len(lines) > 1
