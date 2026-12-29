import { ResponsiveDialog } from '../components/ui/ResponsiveDialog';
import React, { useState } from 'react';
import { MapPin, Store, Plus, Phone } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { formatLKR } from '../utils/accounting';

export const RoutesShopsPage: React.FC = () => {
  const { state, upsertShop, upsertRoute } = useERP();
  const [selectedRoute, setSelectedRoute] = useState<string>('all');
  const [showShopModal, setShowShopModal] = useState(false);
  const [newShop, setNewShop] = useState({
    code: `SH-${state.shops.length + 1}`,
    name: '',
    ownerName: '',
    phone: '',
    address: '',
    routeId: state.routes[0]?.id || '',
    distributorId: state.distributors[0]?.id || '',
    creditLimit: 30000,
    active: true,
  });

  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteDist, setNewRouteDist] = useState(state.distributors[0]?.id || '');

  const visibleShops =
    selectedRoute === 'all' ? state.shops : state.shops.filter((s) => s.routeId === selectedRoute);

  const handleAddShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShop.name.trim()) return;
    upsertShop(newShop);
    setShowShopModal(false);
    setNewShop({
      ...newShop,
      code: `SH-${state.shops.length + 2}`,
      name: '',
      ownerName: '',
      phone: '',
      address: '',
    });
  };

  const handleAddRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRouteName.trim()) return;
    upsertRoute({
      code: `RT-0${state.routes.length + 1}`,
      name: newRouteName.trim(),
      nameSi: newRouteName.trim(),
      distributorId: newRouteDist,
      description: 'Custom delivery route',
    });
    setNewRouteName('');
  };

  return (
    <div className="space-y-5">
      {/* Routes Bar */}
      <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
            <MapPin className="h-5 w-5 text-[#C89545]" />
            Delivery Routes ({state.routes.length})
          </div>
          <form onSubmit={handleAddRoute} className="flex flex-wrap gap-2">
            <input
              value={newRouteName}
              onChange={(e) => setNewRouteName(e.target.value)}
              placeholder="New route name..."
              className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs dark:bg-white/5 dark:border-white/10"
            />
            <select
              value={newRouteDist}
              onChange={(e) => setNewRouteDist(e.target.value)}
              className="rounded-lg border border-stone-200 px-2 py-1.5 text-xs dark:bg-[#2E2521] dark:border-white/10"
            >
              {state.distributors.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <button type="submit" className="rounded-lg bg-[#4A2C20] px-3 py-1.5 text-xs font-bold text-white">
              + Route
            </button>
          </form>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedRoute('all')}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              selectedRoute === 'all' ? 'bg-[#C89545] text-white' : 'bg-[#F8F4ED] text-[#4A2C20] dark:bg-white/10 dark:text-white'
            }`}
          >
            All Shops ({state.shops.length})
          </button>
          {state.routes.map((r) => {
            const count = state.shops.filter((s) => s.routeId === r.id).length;
            const dist = state.distributors.find((d) => d.id === r.distributorId);
            return (
              <button
                key={r.id}
                onClick={() => setSelectedRoute(r.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                  selectedRoute === r.id ? 'bg-[#4A2C20] text-white' : 'bg-[#F8F4ED] text-[#4A2C20] dark:bg-white/10 dark:text-white'
                }`}
              >
                {r.name} ({count}) • {dist?.name.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Shops Table */}
      <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
            <Store className="h-5 w-5 text-[#C89545]" />
            Retail Shops ({visibleShops.length})
          </div>
          <button
            onClick={() => setShowShopModal(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#4A2C20] px-4 py-2 text-xs font-bold text-white hover:bg-[#341E15]"
          >
            <Plus className="h-4 w-4" /> Add Shop
          </button>
        </div>

        <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-white/10">
                <th className="py-2">Code</th>
                <th className="py-2">Shop & Owner</th>
                <th className="py-2">Contact</th>
                <th className="py-2">Route</th>
                <th className="py-2">Distributor</th>
                <th className="py-2 text-right">Credit Limit</th>
                <th className="py-2 text-right">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-white/5">
              {visibleShops.map((s) => {
                const route = state.routes.find((r) => r.id === s.routeId);
                const dist = state.distributors.find((d) => d.id === s.distributorId);
                return (
                  <tr key={s.id} className="hover:bg-[#F8F4ED]/40 dark:hover:bg-white/5">
                    <td className="py-2.5 font-mono text-[11px]">{s.code}</td>
                    <td className="py-2.5">
                      <div className="font-bold">{s.name}</div>
                      <div className="text-[11px] text-stone-500">{s.ownerName} • {s.address}</div>
                    </td>
                    <td className="py-2.5"><span className="inline-flex items-center gap-1"><Phone className="h-3 w-3 text-stone-400" />{s.phone}</span></td>
                    <td className="py-2.5">{route?.name}</td>
                    <td className="py-2.5">{dist?.name}</td>
                    <td className="py-2.5 text-right">{formatLKR(s.creditLimit)}</td>
                    <td className={`py-2.5 text-right font-extrabold ${s.outstandingBalance > 0 ? 'text-[#C83C3C]' : 'text-[#16845B]'}`}>
                      {formatLKR(s.outstandingBalance)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showShopModal && (
        <ResponsiveDialog label="Add retail shop" onClose={() => setShowShopModal(false)}>
          <form onSubmit={handleAddShop} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#241D1A] space-y-3">
            <h3 className="text-lg font-extrabold text-[#4A2C20] dark:text-white">Add Retail Shop</h3>
            <input required placeholder="Shop Name" value={newShop.name} onChange={(e) => setNewShop({ ...newShop, name: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-white/5 dark:border-white/10" />
            <input placeholder="Owner Name" value={newShop.ownerName} onChange={(e) => setNewShop({ ...newShop, ownerName: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-white/5 dark:border-white/10" />
            <input placeholder="Contact Number" value={newShop.phone} onChange={(e) => setNewShop({ ...newShop, phone: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-white/5 dark:border-white/10" />
            <input placeholder="Address" value={newShop.address} onChange={(e) => setNewShop({ ...newShop, address: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-white/5 dark:border-white/10" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select value={newShop.routeId} onChange={(e) => setNewShop({ ...newShop, routeId: e.target.value })} className="rounded-xl border px-2 py-2 text-xs dark:bg-[#2E2521] dark:border-white/10">
                {state.routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <select value={newShop.distributorId} onChange={(e) => setNewShop({ ...newShop, distributorId: e.target.value })} className="rounded-xl border px-2 py-2 text-xs dark:bg-[#2E2521] dark:border-white/10">
                {state.distributors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowShopModal(false)} className="rounded-xl border px-4 py-2 text-sm font-semibold">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#4A2C20] px-4 py-2 text-sm font-bold text-white">Save Shop</button>
            </div>
          </form>
        </ResponsiveDialog>
      )}
    </div>
  );
};
