# Ledger — FinanceDatabase Explorer

A local web app for browsing the open-source [`financedatabase`](https://github.com/JerBouma/FinanceDatabase) catalog: 300,000+ symbols across equities, ETFs, funds, indices, currencies, cryptocurrencies, and money markets.

The backend is FastAPI wrapping `import financedatabase as fd`. The frontend is a Vite + React explorer. **No Finance Toolkit or FinancialModelingPrep API key is required.** This app only uses the categorization metadata.

## What you can do

- Open a landing page with live/published counts for every asset class
- Filter with the package’s native `select()` fields (country, sector, industry, ETF family, and so on)
- Load dropdown values from `fd.show_options` so option lists stay aligned with the package
- Search name, summary, and symbol through `FinanceDatabase.search`
- Page through results, open a symbol drawer with every available field, and export the current set as CSV
- Restrict equities, ETFs, and funds to primary listings (`only_primary_listing`)

## Requirements

- Python 3.10–3.12
- Node.js 20+ (to build the UI)
- Network access on first run — each asset class is downloaded from the FinanceDatabase GitHub repo (`equities.bz2`, `etfs.bz2`, …)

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

The image builds the React UI and serves FastAPI on `$PORT` (default **8080**).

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

The first request per asset class still downloads FinanceDatabase CSVs from GitHub; `/api/health` is available immediately.

## First-load delay

`fd.Equities()`, `fd.ETFs()`, and the other class constructors download compressed CSVs from GitHub the first time they run. Equities and indices are the large files.

- Filter **dropdowns** are available immediately via `fd.show_options("equities")` (small category files).
- The first **query** for a class loads that class into memory. Expect about 10–30 seconds on a typical connection.
- The API starts a background warmup for every class on boot. Once a class is loaded, filters, search, pagination, and CSV export are in-process and fast.
- Restarting the server repeats the download unless you later point the package at a local copy (`use_local_location` is not wired in this app).

## Usage tour

1. Open the landing page and click **Open the explorer**, or pick **US insurance equities**.
2. On Equities, set **Country** = `United States` and **Industry** = `Insurance`. Leave **Primary listings only** on.
3. You should see real rows (AFL, AJG, BRO, …). Click a row to open the detail drawer — name, GICS fields, exchange, identifiers, website, and anything else in that record.
4. Click **Export CSV** to download the current filtered set.
5. Switch to **ETFs**, choose **Category group** = `Fixed Income`, or search `pension` on **Funds**. The same pattern works for indices, currencies, cryptos, and money markets.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness |
| `GET` | `/api/classes` | Asset-class metadata and load state |
| `GET` | `/api/options/{class}` | Filter dropdowns (`show_options`, or cascaded `select` once loaded) |
| `GET` | `/api/query/{class}` | Paginated `select` + optional `search` |
| `GET` | `/api/symbol/{class}/{symbol}` | Full field map for one symbol |
| `GET` | `/api/export/{class}` | Same query as CSV |

Query parameters match package fields: `country`, `sector`, `industry_group`, `industry`, `exchange`, `market`, `market_cap`, `currency`, `mic`, `category_group`, `category`, `family`, `base_currency`, `quote_currency`, `cryptocurrency`, plus `q`, `page`, `page_size`, and `only_primary_listing`.

## Project layout

```
app/                 FastAPI app and FinanceDatabase wrappers
frontend/            Vite + React + Tailwind UI
requirements.txt     Python pins (including financedatabase==2.4.0)
```

## Out of scope

Price history, fundamentals, and the Finance Toolkit / FinancialModelingPrep integration are intentionally omitted. The database is a categorization catalog, not a market-data feed.
