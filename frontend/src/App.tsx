import { Navigate, Route, Routes } from "react-router-dom";
import { Explorer } from "./pages/Explorer";
import { Landing } from "./pages/Landing";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/explorer" element={<Navigate to="/explorer/equities" replace />} />
      <Route path="/explorer/:assetClass" element={<Explorer />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
