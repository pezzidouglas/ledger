import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { useTerminal } from "../context/TerminalContext";

export function ResearchPage() {
  const { symbol } = useParams();
  const { openResearch } = useTerminal();

  useEffect(() => {
    if (symbol) openResearch(symbol);
  }, [openResearch, symbol]);

  return (
    <div className="min-h-svh bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-[11px] uppercase tracking-[0.16em] text-gold">Research terminal</p>
        <h1 className="mt-2 font-serif text-3xl text-ink">{symbol?.toUpperCase()}</h1>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          Quote, chart, valuation multiples, and sector peers open in the research drawer.
          Use Watch or Compare to keep this name on your desk.
        </p>
      </main>
    </div>
  );
}
