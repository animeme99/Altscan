import { Navigate, useParams } from "react-router-dom";

export function DeepDiveHomePage() {
  return <Navigate to="/analysis/BTCUSDT" replace />;
}

export function LegacyCoinRedirectPage() {
  const { symbol } = useParams();
  const normalized = normalizeSymbol(symbol ?? "LINKUSDT");
  return <Navigate to={`/analysis/${normalized}`} replace />;
}

export function DeepDiveBtcRedirectPage() {
  return <Navigate to="/analysis/BTCUSDT" replace />;
}

export function DeepDiveTokenRedirectPage() {
  const { symbol } = useParams();
  return <Navigate to={`/analysis/${normalizeSymbol(symbol ?? "LINKUSDT")}`} replace />;
}

export function TokenDeepDivePage() {
  return <DeepDiveTokenRedirectPage />;
}

export function BtcDeepDivePage() {
  return <DeepDiveBtcRedirectPage />;
}

function normalizeSymbol(value: string): string {
  const cleaned = value.trim().toUpperCase().replace("/", "");
  if (!cleaned || cleaned === "BTC" || cleaned === "BTCUSDT") return "BTCUSDT";
  return cleaned.endsWith("USDT") ? cleaned : `${cleaned}USDT`;
}
