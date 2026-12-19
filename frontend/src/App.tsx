import { Navigate, Route, Routes } from "react-router-dom";
import { ResearchDrawer } from "./components/ResearchDrawer";
import { TerminalProvider } from "./context/TerminalContext";
import { Explorer } from "./pages/Explorer";
import { Landing } from "./pages/Landing";
import { MacroPage } from "./pages/Macro";
import { ReitsPage } from "./pages/Reits";
import { ResearchPage } from "./pages/Research";
import { WatchlistPage } from "./pages/Watchlist";

export default function App() {
  return (
    <TerminalProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/explorer" element={<Navigate to="/explorer/equities" replace />} />
        <Route path="/explorer/:assetClass" element={<Explorer />} />
        <Route path="/real-estate" element={<ReitsPage />} />
        <Route path="/watchlist" element={<WatchlistPage />} />
        <Route path="/macro" element={<MacroPage />} />
        <Route path="/research/:symbol" element={<ResearchPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ResearchDrawer />
    </TerminalProvider>
  );
}
