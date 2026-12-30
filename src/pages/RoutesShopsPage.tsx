import { ResponsiveDialog } from '../components/ui/ResponsiveDialog';
import { SetupGate } from '../components/ui/SetupGate';
import React, { useState } from 'react';
import { MapPin, Store, Plus, Phone, Edit2, Trash2 } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import type { Route, Shop } from '../types/erp';
import { formatLKR } from '../utils/accounting';

const FIELD = 'mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm dark:bg-[#2E2521] dark:border-white/10';
const CARD = 'rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 sm:p-5';

function nextCode(prefix: string, existing: string[]): string {
  let n = existing.length + 1;
  const code = () => `${prefix}-${String(n).padStart(2, '0')}`;
  while (existing.includes(code())) n += 1;
  return code();
}

export const RoutesShopsPage: React.FC = () => {
  const { state, upsertShop, upsertRoute, removeShop, removeRoute, notify } = useERP();
  const si = state.settings.language === 'si';
  const [selectedRoute, setSelectedRoute] = useState<string>('all');
  const [shop, setShop] = useState<Partial<Shop> | null>(null);
  const [route, setRoute] = useState<Partial<Route> | null>(null);

  const activeRoute = state.routes.find((r) => r.id === selectedRoute);
  const visibleShops = activeRoute ? state.shops.filter((s) => s.routeId === activeRoute.id) : state.shops;
  const distName = (id?: string) => state.distributors.find((d) => d.id === id)?.name || '—';

  const saveRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!route?.name?.trim() || !route.distributorId) return;
    upsertRoute({
      id: route.id,
      code: route.code || '',
      name: route.name.trim(),
      nameSi: route.name.trim(),
      distributorId: route.distributorId,
      description: route.description || '',
    });
    setRoute(null);
  };

  const saveShop = (e: React.FormEvent) => {
    e.preventDefault();
    const shopRoute = state.routes.find((r) => r.id === shop?.routeId);
    if (!shop?.name?.trim() || !shopRoute) return;
    upsertShop({
      id: shop.id,
      code: shop.code || '',
      name: shop.name.trim(),
      ownerName: shop.ownerName?.trim() || '',
      phone: shop.phone?.trim() || '',
      address: shop.address?.trim() || '',
      routeId: shopRoute.id,
      distributorId: shopRoute.distributorId,
      creditLimit: Math.max(0, Number(shop.creditLimit) || 0),
      outstandingBalance: Math.max(0, Number(shop.outstandingBalance) || 0),
      active: shop.active ?? true,
    });
    setShop(null);
  };

  const remove = (kind: 'route' | 'shop', id: string, name?: string) => {
    if (!window.confirm(`Delete ${name}?`)) return;
    const res = kind === 'route' ? removeRoute(id) : removeShop(id);
    if (!res.ok) { notify(res.error || 'Delete failed', 'error'); return; }
    setRoute(null);
    setShop(null);
    if (kind === 'route') setSelectedRoute('all');
  };

  const newRoute = () => setRoute({ code: nextCode('RT', state.routes.map((r) => r.code)), distributorId: state.distributors[0]?.id });
  const newShop = () =>
    setShop({ code: nextCode('SH', state.shops.map((s) => s.code)), routeId: activeRoute?.id || state.routes[0]?.id });

  const footer = (onCancel: () => void, onDelete?: () => void) => (
    <div className="flex items-center justify-end gap-2 pt-2">
      {onDelete && (
        <button type="button" onClick={onDelete} className="mr-auto inline-flex items-center gap-1 px-2 py-2 text-sm font-semibold text-[#C83C3C]">
          <Trash2 className="h-4 w-4" /> Delete
        </button>
      )}
      <button type="button" onClick={onCancel} className="rounded-xl border px-4 py-2 text-sm font-semibold dark:border-white/15">Cancel</button>
      <button type="submit" className="rounded-xl bg-[#4A2C20] px-4 py-2 text-sm font-bold text-white">Save</button>
    </div>
  );

  const textFields = [
    { key: 'name', label: si ? 'කඩේ නම *' : 'Shop name *', required: true, type: 'text' },
    { key: 'ownerName', label: si ? 'හිමිකරු' : 'Owner', required: false, type: 'text' },
    { key: 'phone', label: si ? 'දුරකථන අංකය' : 'Phone', required: false, type: 'tel' },
    { key: 'address', label: si ? 'ලිපිනය' : 'Address', required: false, type: 'text' },
  ] as const;

  return (
    <SetupGate needs={['distributors']}>
      <div className="space-y-5">
        <div className={`${CARD} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
              <MapPin className="h-5 w-5 text-[#C89545]" /> {si ? 'බෙදාහැරීමේ මාර්ග' : 'Delivery Routes'} ({state.routes.length})
            </div>
            <button onClick={newRoute} className="inline-flex items-center gap-1 rounded-xl bg-[#4A2C20] px-4 py-2 text-xs font-bold text-white hover:bg-[#341E15]">
              <Plus className="h-4 w-4" /> {si ? 'මාර්ගයක් එක් කරන්න' : 'Add Route'}
            </button>
          </div>
          {state.routes.length === 0 ? (
            <p className="text-sm text-stone-500">{si ? 'මුලින්ම මාර්ගයක් එක් කරන්න. ඉන්පසු කඩ එක් කළ හැක.' : 'Add a route first, then add the shops on it.'}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedRoute('all')}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold ${!activeRoute ? 'bg-[#C89545] text-white' : 'bg-[#F8F4ED] text-[#4A2C20] dark:bg-white/10 dark:text-white'}`}
              >
                {si ? 'සියලු කඩ' : 'All Shops'} ({state.shops.length})
              </button>
              {state.routes.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedRoute(r.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold ${activeRoute?.id === r.id ? 'bg-[#4A2C20] text-white' : 'bg-[#F8F4ED] text-[#4A2C20] dark:bg-white/10 dark:text-white'}`}
                >
                  {r.name} ({state.shops.filter((s) => s.routeId === r.id).length}) • {distName(r.distributorId)}
                </button>
              ))}
              {activeRoute && (
                <button onClick={() => setRoute(activeRoute)} className="inline-flex items-center gap-1 rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold dark:border-white/15">
                  <Edit2 className="h-3.5 w-3.5" /> {si ? 'මාර්ගය වෙනස් කරන්න' : 'Edit route'}
                </button>
              )}
            </div>
          )}
        </div>

        {state.routes.length > 0 && (
          <div className={CARD}>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
                <Store className="h-5 w-5 text-[#C89545]" /> {si ? 'කඩ' : 'Retail Shops'} ({visibleShops.length})
              </div>
              <button onClick={newShop} className="inline-flex items-center gap-1 rounded-xl bg-[#4A2C20] px-4 py-2 text-xs font-bold text-white hover:bg-[#341E15]">
                <Plus className="h-4 w-4" /> {si ? 'කඩයක් එක් කරන්න' : 'Add Shop'}
              </button>
            </div>
            {visibleShops.length === 0 ? (
              <p className="py-6 text-center text-sm text-stone-500">{si ? 'තවම කඩ නැත.' : 'No shops here yet.'}</p>
            ) : (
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
                      <th className="py-2" aria-label="Edit"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                    {visibleShops.map((s) => (
                      <tr key={s.id} className="hover:bg-[#F8F4ED]/40 dark:hover:bg-white/5">
                        <td className="py-2.5 font-mono text-[11px]">{s.code}</td>
                        <td className="py-2.5">
                          <div className="font-bold">{s.name}</div>
                          <div className="text-[11px] text-stone-500">{[s.ownerName, s.address].filter(Boolean).join(' • ')}</div>
                        </td>
                        <td className="py-2.5">{s.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3 text-stone-400" />{s.phone}</span>}</td>
                        <td className="py-2.5">{state.routes.find((r) => r.id === s.routeId)?.name}</td>
                        <td className="py-2.5">{distName(s.distributorId)}</td>
                        <td className="py-2.5 text-right">{formatLKR(s.creditLimit)}</td>
                        <td className={`py-2.5 text-right font-extrabold ${s.outstandingBalance > 0 ? 'text-[#C83C3C]' : 'text-[#16845B]'}`}>{formatLKR(s.outstandingBalance)}</td>
                        <td className="py-2.5 pl-3 text-right">
                          <button onClick={() => setShop(s)} aria-label={`Edit ${s.name}`} className="rounded-lg p-2 hover:bg-[#F8F4ED] dark:hover:bg-white/10"><Edit2 className="h-4 w-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {route && (
          <ResponsiveDialog label="Route editor" onClose={() => setRoute(null)}>
            <form onSubmit={saveRoute} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#241D1A]">
              <h3 className="text-lg font-extrabold text-[#4A2C20] dark:text-white">{route.id ? 'Edit Route' : 'Add Route'}</h3>
              <label className="block text-xs font-semibold text-stone-500">
                {si ? 'මාර්ගයේ නම *' : 'Route name *'}
                <input required name="routeName" value={route.name || ''} onChange={(e) => setRoute({ ...route, name: e.target.value })} className={FIELD} />
              </label>
              <label className="block text-xs font-semibold text-stone-500">
                {si ? 'බෙදාහරින්නා' : 'Distributor'}
                <select value={route.distributorId || ''} onChange={(e) => setRoute({ ...route, distributorId: e.target.value })} className={FIELD}>
                  {state.distributors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              {footer(() => setRoute(null), route.id ? () => remove('route', route.id!, route.name) : undefined)}
            </form>
          </ResponsiveDialog>
        )}

        {shop && (
          <ResponsiveDialog label="Shop editor" onClose={() => setShop(null)}>
            <form onSubmit={saveShop} className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#241D1A]">
              <h3 className="text-lg font-extrabold text-[#4A2C20] dark:text-white">{shop.id ? 'Edit Shop' : 'Add Shop'}</h3>
              {textFields.map((f) => (
                <label key={f.key} className="block text-xs font-semibold text-stone-500">
                  {f.label}
                  <input required={f.required} type={f.type} name={f.key} value={shop[f.key] || ''} onChange={(e) => setShop({ ...shop, [f.key]: e.target.value })} className={FIELD} />
                </label>
              ))}
              <label className="block text-xs font-semibold text-stone-500">
                {si ? 'මාර්ගය' : 'Route'}
                <select value={shop.routeId || ''} onChange={(e) => setShop({ ...shop, routeId: e.target.value })} className={FIELD}>
                  {state.routes.map((r) => <option key={r.id} value={r.id}>{r.name} — {distName(r.distributorId)}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs font-semibold text-stone-500">
                  {si ? 'ණය සීමාව' : 'Credit limit'}
                  <input type="number" min={0} value={shop.creditLimit ?? ''} onChange={(e) => setShop({ ...shop, creditLimit: e.target.value === '' ? undefined : Number(e.target.value) })} className={FIELD} />
                </label>
                {!shop.id && (
                  <label className="block text-xs font-semibold text-stone-500">
                    {si ? 'දැනට ණය මුදල' : 'Opening balance'}
                    <input type="number" min={0} value={shop.outstandingBalance ?? ''} onChange={(e) => setShop({ ...shop, outstandingBalance: e.target.value === '' ? undefined : Number(e.target.value) })} className={FIELD} />
                  </label>
                )}
              </div>
              {footer(() => setShop(null), shop.id ? () => remove('shop', shop.id!, shop.name) : undefined)}
            </form>
          </ResponsiveDialog>
        )}
      </div>
    </SetupGate>
  );
};
