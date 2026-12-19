export const WATCHLIST_KEY = "ledger.watchlist";
export const COMPARE_KEY = "ledger.compare";
export const STARTER_WATCHLIST = ["AAPL", "MSFT", "NVDA", "PLD", "DHI"];
export const COMPARE_LIMIT = 5;

export function readTickers(key: string, fallback: string[] = []): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return fallback;
    const tickers = parsed
      .map((item) => String(item).trim().toUpperCase())
      .filter(Boolean);
    return tickers.length ? Array.from(new Set(tickers)) : fallback;
  } catch {
    return fallback;
  }
}

export function writeTickers(key: string, tickers: string[]): void {
  localStorage.setItem(key, JSON.stringify(Array.from(new Set(tickers))));
}
