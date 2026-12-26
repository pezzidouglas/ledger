import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  COMPARE_KEY,
  COMPARE_LIMIT,
  STARTER_WATCHLIST,
  WATCHLIST_KEY,
  readTickers,
  writeTickers,
} from "../watchlist";

type TerminalContextValue = {
  watchlist: string[];
  compare: string[];
  researchSymbol: string | null;
  openResearch: (symbol: string) => void;
  closeResearch: () => void;
  addWatch: (symbol: string) => void;
  removeWatch: (symbol: string) => void;
  toggleWatch: (symbol: string) => void;
  addCompare: (symbol: string) => void;
  removeCompare: (symbol: string) => void;
  toggleCompare: (symbol: string) => void;
  setCompare: (symbols: string[]) => void;
};

const TerminalContext = createContext<TerminalContextValue | null>(null);

function normalize(symbol: string): string {
  return symbol.trim().toUpperCase();
}

export function TerminalProvider({ children }: { children: ReactNode }) {
  const [watchlist, setWatchlist] = useState<string[]>(() =>
    readTickers(WATCHLIST_KEY, STARTER_WATCHLIST),
  );
  const [compare, setCompareState] = useState<string[]>(() =>
    readTickers(COMPARE_KEY, []).slice(0, COMPARE_LIMIT),
  );
  const [researchSymbol, setResearchSymbol] = useState<string | null>(null);

  const persistWatch = useCallback((next: string[]) => {
    setWatchlist(next);
    writeTickers(WATCHLIST_KEY, next);
  }, []);

  const persistCompare = useCallback((next: string[]) => {
    const clipped = next.slice(0, COMPARE_LIMIT);
    setCompareState(clipped);
    writeTickers(COMPARE_KEY, clipped);
  }, []);

  const openResearch = useCallback((symbol: string) => {
    setResearchSymbol(normalize(symbol));
  }, []);

  const closeResearch = useCallback(() => {
    setResearchSymbol(null);
  }, []);

  const value = useMemo<TerminalContextValue>(
    () => ({
      watchlist,
      compare,
      researchSymbol,
      openResearch,
      closeResearch,
      addWatch: (symbol: string) => {
        const ticker = normalize(symbol);
        if (!ticker || watchlist.includes(ticker)) return;
        persistWatch([...watchlist, ticker]);
      },
      removeWatch: (symbol: string) => {
        persistWatch(watchlist.filter((item) => item !== normalize(symbol)));
      },
      toggleWatch: (symbol: string) => {
        const ticker = normalize(symbol);
        if (watchlist.includes(ticker)) {
          persistWatch(watchlist.filter((item) => item !== ticker));
        } else {
          persistWatch([...watchlist, ticker]);
        }
      },
      addCompare: (symbol: string) => {
        const ticker = normalize(symbol);
        if (!ticker || compare.includes(ticker) || compare.length >= COMPARE_LIMIT) {
          return;
        }
        persistCompare([...compare, ticker]);
      },
      removeCompare: (symbol: string) => {
        persistCompare(compare.filter((item) => item !== normalize(symbol)));
      },
      toggleCompare: (symbol: string) => {
        const ticker = normalize(symbol);
        if (compare.includes(ticker)) {
          persistCompare(compare.filter((item) => item !== ticker));
        } else if (compare.length < COMPARE_LIMIT) {
          persistCompare([...compare, ticker]);
        }
      },
      setCompare: persistCompare,
    }),
    [closeResearch, compare, openResearch, persistCompare, persistWatch, researchSymbol, watchlist],
  );

  return (
    <TerminalContext.Provider value={value}>{children}</TerminalContext.Provider>
  );
}

export function useTerminal(): TerminalContextValue {
  const value = useContext(TerminalContext);
  if (!value) {
    throw new Error("useTerminal must be used within TerminalProvider");
  }
  return value;
}
