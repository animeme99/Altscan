import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/app-layout";
import {
  DeepDiveBtcRedirectPage,
  DeepDiveHomePage,
  DeepDiveTokenRedirectPage,
  LegacyCoinRedirectPage
} from "./pages/deep-dive";

const DashboardPage = lazy(() => import("./pages/dashboard").then((module) => ({ default: module.DashboardPage })));
const ScannerPage = lazy(() => import("./pages/scanner").then((module) => ({ default: module.ScannerPage })));
const AnalysisPage = lazy(() => import("./pages/analysis").then((module) => ({ default: module.AnalysisPage })));
const MarketLabPage = lazy(() => import("./pages/market-lab").then((module) => ({ default: module.MarketLabPage })));
const AlertsPage = lazy(() => import("./pages/alerts").then((module) => ({ default: module.AlertsPage })));
const JournalPage = lazy(() => import("./pages/journal").then((module) => ({ default: module.JournalPage })));
const DataHealthPage = lazy(() => import("./pages/data-health").then((module) => ({ default: module.DataHealthPage })));

export function App() {
  return (
    <AppLayout>
      <Suspense fallback={<div className="rounded-[8px] border border-border bg-panel p-4 text-sm text-muted">Loading workspace...</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/scanner" element={<ScannerPage />} />
          <Route path="/analysis" element={<Navigate to="/analysis/BTCUSDT" replace />} />
          <Route path="/analysis/:symbol" element={<AnalysisPage />} />
          <Route path="/coin/:symbol" element={<LegacyCoinRedirectPage />} />
          <Route path="/deep-dive" element={<DeepDiveHomePage />} />
          <Route path="/deep-dive/btc" element={<DeepDiveBtcRedirectPage />} />
          <Route path="/deep-dive/token/:symbol" element={<DeepDiveTokenRedirectPage />} />
          <Route path="/market-lab" element={<MarketLabPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/watchlist-alerts" element={<AlertsPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/settings/data-health" element={<DataHealthPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </AppLayout>
  );
}
