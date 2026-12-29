import React, { useState } from 'react';
import { Truck, Phone, MapPin, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useERP } from '../context/ERPContext';
import { formatLKR } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';

export const DistributorsPage: React.FC = () => {
  const { state } = useERP();
  const [mobileViewId, setMobileViewId] = useState<string | null>(null);
  const today = getTodayColombo();

  const metrics = (distId: string) => {
    const loadings = state.stockLoadings.filter((l) => l.distributorId === distId && l.date === today);
    const invs = state.deliveries.filter((d) => d.distributorId === distId && d.date === today);
    const rets = state.returns.filter((r) => r.distributorId === distId && r.date === today);
    const pays = state.payments.filter((p) => p.distributorId === distId && p.date === today && p.method === 'cash');
    const settled = state.settlements.some((s) => s.distributorId === distId && s.date === today);
    const assignedShops = state.shops.filter((s) => s.distributorId === distId);
    const outstanding = assignedShops.reduce((s, sh) => s + sh.outstandingBalance, 0);

    return {
      loadedQty: loadings.reduce((s, l) => s + l.lines.reduce((a, x) => a + x.quantity, 0), 0),
      deliveredQty: invs.reduce((s, i) => s + i.lines.reduce((a, x) => a + x.quantity, 0), 0),
      returnedQty: rets.reduce((s, r) => s + r.lines.reduce((a, x) => a + x.quantity, 0), 0),
      cashCollected: pays.reduce((s, p) => s + p.amount, 0),
      outstanding,
      settled,
      shopCount: assignedShops.length,
    };
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {state.distributors.map((d) => {
          const m = metrics(d.id);
          const routes = state.routes.filter((r) => r.distributorId === d.id);
          return (
            <div
              key={d.id}
              className="overflow-hidden rounded-2xl border border-[#4A2C20]/10 bg-white shadow-card dark:bg-[#241D1A] dark:border-white/10"
            >
              <div className="relative h-32 bg-[#4A2C20]">
                <img
                  src="/assets/distribution/distributor-loading.webp"
                  alt="Distributor morning loading"
                  className="h-full w-full object-cover opacity-50"
                />
                <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-[#341E15]/95 to-transparent p-4 text-white">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-[#DFB66E]">{d.code} • {d.vehicleNo}</div>
                    <h3 className="text-xl font-extrabold">{d.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-white/80">
                      <Phone className="h-3 w-3" /> {d.phone}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                      m.settled ? 'bg-[#16845B] text-white' : 'bg-[#C89545] text-white'
                    }`}
                  >
                    {m.settled ? 'Settled' : 'Active Route'}
                  </span>
                </div>
              </div>

              <div className="p-4 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {routes.map((r) => (
                    <span
                      key={r.id}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F8F4ED] px-2.5 py-1 text-[11px] font-semibold text-[#4A2C20] dark:bg-white/10 dark:text-[#DFB66E]"
                    >
                      <MapPin className="h-3 w-3" /> {r.name}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-[#F8F4ED] p-2.5 dark:bg-white/5">
                    <div className="text-[10px] text-stone-500">Loaded Today</div>
                    <div className="text-base font-extrabold">{m.loadedQty}</div>
                  </div>
                  <div className="rounded-xl bg-[#F8F4ED] p-2.5 dark:bg-white/5">
                    <div className="text-[10px] text-stone-500">Delivered</div>
                    <div className="text-base font-extrabold text-[#16845B]">{m.deliveredQty}</div>
                  </div>
                  <div className="rounded-xl bg-[#F8F4ED] p-2.5 dark:bg-white/5">
                    <div className="text-[10px] text-stone-500">Returned</div>
                    <div className="text-base font-extrabold text-[#C83C3C]">{m.returnedQty}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-stone-200 p-3 dark:border-white/10">
                    <div className="text-xs text-stone-500">Cash Collected Today</div>
                    <div className="text-lg font-extrabold text-[#16845B]">{formatLKR(m.cashCollected)}</div>
                  </div>
                  <div className="rounded-xl border border-stone-200 p-3 dark:border-white/10">
                    <div className="text-xs text-stone-500">Route Outstanding</div>
                    <div className="text-lg font-extrabold text-[#C83C3C]">{formatLKR(m.outstanding)}</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setMobileViewId(mobileViewId === d.id ? null : d.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A2C20] px-3 py-2 text-xs font-bold text-white hover:bg-[#341E15]"
                  >
                    <Smartphone className="h-4 w-4" /> Mobile Van Stock View
                  </button>
                  <Link
                    to="/settlement"
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#C89545] px-3 py-2 text-xs font-bold text-[#8C621F] hover:bg-[#C89545]/10 dark:text-[#DFB66E]"
                  >
                    Settle Day
                  </Link>
                </div>

                {mobileViewId === d.id && (
                  <div className="rounded-xl bg-[#F8F4ED] p-3 dark:bg-white/5 space-y-2">
                    <div className="text-xs font-bold uppercase text-[#4A2C20] dark:text-[#DFB66E]">
                      Live Van Stock ({d.vehicleNo})
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      {Object.entries(state.inventoryBuckets.distributorStock[d.id] || {})
                        .filter(([, qty]) => qty > 0)
                        .map(([pid, qty]) => {
                          const p = state.products.find((x) => x.id === pid);
                          return (
                            <div key={pid} className="flex justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-black/20">
                              <span className="truncate pr-1">{p?.name || pid}</span>
                              <span className="font-extrabold">{qty}</span>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
