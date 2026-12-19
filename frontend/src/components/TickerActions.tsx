import { useTerminal } from "../context/TerminalContext";

export function TickerActions({
  symbol,
  compact = false,
}: {
  symbol: string;
  compact?: boolean;
}) {
  const { watchlist, compare, toggleWatch, toggleCompare } = useTerminal();
  const watched = watchlist.includes(symbol.toUpperCase());
  const compared = compare.includes(symbol.toUpperCase());
  const size = compact ? "px-2 py-1 text-xs" : "px-2.5 py-1.5 text-sm";

  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          toggleWatch(symbol);
        }}
        className={`rounded-md border ${size} ${
          watched ? "border-gold bg-gold/15 text-gold" : "border-rule text-ink-soft hover:text-ink"
        }`}
      >
        {watched ? "Watching" : "Watch"}
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          toggleCompare(symbol);
        }}
        className={`rounded-md border ${size} ${
          compared ? "border-pine bg-pine/15 text-pine" : "border-rule text-ink-soft hover:text-ink"
        }`}
      >
        {compared ? "In compare" : "Compare"}
      </button>
    </div>
  );
}
