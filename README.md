# Ledger — Market Research Terminal

A web app that keeps the open-source [`financedatabase`](https://github.com/JerBouma/FinanceDatabase) catalog (300,000+ symbols across equities, ETFs, funds, indices, currencies, cryptocurrencies, and money markets) and adds a research terminal on top of free delayed market data.

The backend is FastAPI. Catalog queries wrap `import financedatabase as fd`. Quotes, history, and fundamentals come from [`yfinance`](https://github.com/ranaroussi/yfinance) with in-memory TTL caching, timeouts, and graceful blanks when Yahoo Finance is missing a ticker or rate-limits. The frontend is Vite + React + TypeScript + Tailwind. **No paid API key is required.**

## What you can do

- Browse the original explorer: all 7 asset classes, native filters, search, pagination, and CSV export
- Click any ticker to open a research drawer with delayed quote, 52-week range, interactive chart (`1D`/`5D`/`1M`/`6M`/`1Y`/`5Y`), valuation multiples, and sector/industry peers
- Screen US REITs, homebuilders, and building/construction names with live metrics and CSV export
- Keep a `localStorage` watchlist and compare up to 5 tickers on a normalized performance chart
- Scan a macro map of sector ETFs, country ETFs, and top ETF categories, with jumps back into the catalog

## Requirements

- Python 3.10–3.12
- Node.js 20+ (to build the UI)
- Network access — FinanceDatabase CSVs download from GitHub on first catalog load; Yahoo Finance is used for quotes and history

## Install

```bash
python3 -m pip install -r requirements.txt
npm --prefix frontend install
npm --prefix frontend run build
```

`financedatabase` is pinned to **2.4.0**. Installing it also pulls `financetoolkit` as an upstream dependency; Ledger does not call `to_toolkit()` and does not need an FMP key.

## Run

From the repo root, after the frontend build:

```bash
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 48217
```

Or:

```bash
python3 -m app
```

Then open [http://127.0.0.1:48217](http://127.0.0.1:48217).

### Development (hot reload)

Terminal 1 — API:

```bash
python3 -m uvicorn app.main:app --reload --host 0.0.0.0 --port 48217
```

Terminal 2 — UI (proxies `/api` to the backend):

```bash
npm --prefix frontend run dev
```

The Vite dev server listens on [http://127.0.0.1:48218](http://127.0.0.1:48218).

## Deploy

The image builds the React UI and serves FastAPI on `$PORT` (default **8080**). `GET /api/health` returns `{"status":"ok"}` immediately and does not wait on catalog downloads or Yahoo Finance.

```bash
docker build -t ledger .
docker run --rm -p 8080:8080 ledger
```

Railway (from this repo, after linking the GitHub remote):

```bash
railway login
railway init
railway up
```

Or in the Railway dashboard: New Project → Deploy from GitHub repo → this repository. Railway reads `railway.toml` and the Dockerfile.

Render: New Web Service → this GitHub repo → Docker. Set the health check path to `/api/health`.

## First-load delay

`fd.Equities()`, `fd.ETFs()`, and the other class constructors download compressed CSVs from GitHub the first time they run. Equities and indices are the large files.

- Filter **dropdowns** are available immediately via `fd.show_options("equities")` (small category files).
- The first **query** for a class loads that class into memory. Expect about 10–30 seconds on a typical connection.
- The API starts a background warmup for every class on boot. Once a class is loaded, filters, search, pagination, and CSV export are in-process and fast.
- Market-data endpoints do not wait on that warmup. Quotes still work for liquid tickers while the catalog is loading; peer tables fill in after equities are in memory.
- Restarting the server repeats the catalog download unless you later point the package at a local copy (`use_local_location` is not wired in this app).

Market responses are cached in memory: about 8–12 minutes for quotes and fundamentals, about 30 minutes for history. Missing fields render as `—` instead of failing the request.

## Usage tour

1. Open the landing page and choose **Explorer**, **Real Estate**, **Watchlist**, or **Macro**.
2. On Equities, set **Country** = `United States` and **Industry** = `Insurance`. Leave **Primary listings only** on. Click a row to open research.
3. Use the header quote box for a ticker such as `AAPL` or `PLD`.
4. On Real Estate, start with the liquid set, then enable the full FinanceDatabase universe if you want the broader catalog.
5. Add names to the watchlist or comparator from any table. Compare is capped at five tickers.
6. Click **Export CSV** on the explorer or screener to download the current set.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness |
| `GET` | `/api/classes` | Asset-class metadata and load state |
| `GET` | `/api/options/{class}` | Filter dropdowns (`show_options`, or cascaded `select` once loaded) |
| `GET` | `/api/query/{class}` | Paginated `select` + optional `search` |
| `GET` | `/api/symbol/{class}/{symbol}` | Full field map for one symbol |
| `GET` | `/api/export/{class}` | Same query as CSV |
| `GET` | `/api/quote/{symbol}` | Delayed quote and fundamentals |
| `GET` | `/api/history/{symbol}` | Price history (`range=1D\|5D\|1M\|6M\|1Y\|5Y`) |
| `GET` | `/api/research/{symbol}` | Quote, catalog fields, and peers when the equity catalog is loaded |
| `GET` | `/api/peers/{symbol}` | Industry/sector peers with live metrics |
| `GET` | `/api/screener/real-estate` | US real-estate screener |
| `GET` | `/api/compare` | Up to 5 tickers, normalized history + fundamentals |
| `GET` | `/api/watchlist` | Live metrics for a comma-separated symbol list |
| `GET` | `/api/macro` | Sector, country, and ETF-category snapshot |

Query parameters for catalog routes match package fields: `country`, `sector`, `industry_group`, `industry`, `exchange`, `market`, `market_cap`, `currency`, `mic`, `category_group`, `category`, `family`, `base_currency`, `quote_currency`, `cryptocurrency`, plus `q`, `page`, `page_size`, and `only_primary_listing`.

## Project layout

```
app/                 FastAPI app, FinanceDatabase wrappers, and market-data cache
frontend/            Vite + React + Tailwind UI
requirements.txt     Python pins (including financedatabase==2.4.0 and yfinance)
tests/               API tests
```

## Data notes

FinanceDatabase remains a categorization catalog. Prices, returns, and fundamentals are delayed Yahoo Finance figures and can be incomplete for obscure listings. This is a research aid, not a brokerage feed.
