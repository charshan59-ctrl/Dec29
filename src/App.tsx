import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { ERPProvider } from './context/ERPContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
const ProductsPage = lazy(() => import('./pages/ProductsPage').then(m => ({ default: m.ProductsPage })));
const ProductionPage = lazy(() => import('./pages/ProductionPage').then(m => ({ default: m.ProductionPage })));
const DistributorsPage = lazy(() => import('./pages/DistributorsPage').then(m => ({ default: m.DistributorsPage })));
const RoutesShopsPage = lazy(() => import('./pages/RoutesShopsPage').then(m => ({ default: m.RoutesShopsPage })));
const LoadingPage = lazy(() => import('./pages/LoadingPage').then(m => ({ default: m.LoadingPage })));
const BillingPage = lazy(() => import('./pages/BillingPage').then(m => ({ default: m.BillingPage })));
const ReturnsPage = lazy(() => import('./pages/ReturnsPage').then(m => ({ default: m.ReturnsPage })));
const DiscountsPage = lazy(() => import('./pages/DiscountsPage').then(m => ({ default: m.DiscountsPage })));
const PaymentsPage = lazy(() => import('./pages/PaymentsPage').then(m => ({ default: m.PaymentsPage })));
const SettlementPage = lazy(() => import('./pages/SettlementPage').then(m => ({ default: m.SettlementPage })));
const InventoryPage = lazy(() => import('./pages/InventoryPage').then(m => ({ default: m.InventoryPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then(m => ({ default: m.ReportsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));

export function App() {
  return (
    <ERPProvider>
      <BrowserRouter>
        <AppShell>
          <Suspense fallback={<div role="status" aria-live="polite" className="rounded-2xl border border-stone-200 dark:border-white/10 p-6 text-sm text-stone-500">Loading module…</div>}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/production" element={<ProductionPage />} />
            <Route path="/distributors" element={<DistributorsPage />} />
            <Route path="/routes" element={<RoutesShopsPage />} />
            <Route path="/loading" element={<LoadingPage />} />
            <Route path="/billing" element={<BillingPage />} />
            <Route path="/returns" element={<ReturnsPage />} />
            <Route path="/discounts" element={<DiscountsPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/settlement" element={<SettlementPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </AppShell>
      </BrowserRouter>
    </ERPProvider>
  );
}

export default App;
