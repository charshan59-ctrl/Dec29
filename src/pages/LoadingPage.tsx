import React, { useState } from 'react';
import { PackagePlus, Printer } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { formatLKR } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';

export const LoadingPage: React.FC = () => {
  const { state, createStockLoading, openPrint, notify } = useERP();
  const [distributorId, setDistributorId] = useState(state.distributors[0]?.id || 'dist-1');
  const [date, setDate] = useState(getTodayColombo());
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const selectedItems = Object.entries(quantities)
    .filter(([, q]) => q > 0)
    .map(([productId, quantity]) => ({ productId, quantity }));

  const totalCost = selectedItems.reduce((s, item) => {
    const p = state.products.find((x) => x.id === item.productId);
    return s + (p ? p.productionCost * item.quantity : 0);
  }, 0);
  const totalSell = selectedItems.reduce((s, item) => {
    const p = state.products.find((x) => x.id === item.productId);
    return s + (p ? p.sellingPrice * item.quantity : 0);
  }, 0);

  const handleLoad = () => {
    const res = createStockLoading({ distributorId, date, items: selectedItems });
    if (!res.ok) {
      notify(res.error || 'Could not create loading note.', 'error');
      return;
    }
    setQuantities({});
    if (res.note) openPrint({ type: 'loading', data: res.note });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[#4A2C20] dark:text-[#DFB66E]">
              <PackagePlus className="h-5 w-5" />
              <h3 className="text-base font-extrabold">Morning Stock Loading</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={distributorId}
                onChange={(e) => setDistributorId(e.target.value)}
                className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold dark:bg-[#2E2521] dark:border-white/10"
              >
                {state.distributors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.vehicleNo})</option>
                ))}
              </select>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-xl border border-stone-200 px-3 py-2 text-xs dark:bg-white/5 dark:border-white/10"
              />
            </div>
          </div>

          <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto max-h-[460px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-white dark:bg-[#241D1A]">
                <tr className="border-b border-stone-200 text-stone-500 dark:border-white/10">
                  <th className="py-2">Product</th>
                  <th className="py-2 text-right">Bakery Stock</th>
                  <th className="py-2 text-right">Cost</th>
                  <th className="py-2 text-right">Sell Price</th>
                  <th className="py-2 text-right w-28">Load Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                {state.products.filter((p) => p.active).map((p) => {
                  const qty = quantities[p.id] || 0;
                  const exceeds = qty > p.stock;
                  return (
                    <tr key={p.id} className={exceeds ? 'bg-red-50 dark:bg-red-900/20' : ''}>
                      <td className="py-2">
                        <div className="font-bold">{p.name}</div>
                        <div className="text-[10px] text-stone-500">{p.code}</div>
                      </td>
                      <td className="py-2 text-right font-semibold">{p.stock} {p.unit}</td>
                      <td className="py-2 text-right">{formatLKR(p.productionCost)}</td>
                      <td className="py-2 text-right font-semibold">{formatLKR(p.sellingPrice)}</td>
                      <td className="py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={p.stock}
                          value={qty || ''}
                          placeholder="0"
                          onChange={(e) =>
                            setQuantities((prev) => ({
                              ...prev,
                              [p.id]: Math.max(0, Number(e.target.value)),
                            }))
                          }
                          className={`w-20 rounded-lg border px-2 py-1 text-right font-bold dark:bg-white/5 ${
                            exceeds ? 'border-[#C83C3C] text-[#C83C3C]' : 'border-stone-300 dark:border-white/15'
                          }`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3">
            <h4 className="font-extrabold text-[#4A2C20] dark:text-white">Loading Summary</h4>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-stone-500">Items Selected</span><b>{selectedItems.length}</b></div>
              <div className="flex justify-between"><span className="text-stone-500">Total Units</span><b>{selectedItems.reduce((s, x) => s + x.quantity, 0)}</b></div>
              <div className="flex justify-between"><span className="text-stone-500">Production Cost Value</span><b>{formatLKR(totalCost)}</b></div>
              <div className="flex justify-between border-t pt-2 text-base font-extrabold text-[#4A2C20] dark:text-[#DFB66E]">
                <span>Total Selling Value</span>
                <span>{formatLKR(totalSell)}</span>
              </div>
            </div>
            <button
              onClick={handleLoad}
              disabled={selectedItems.length === 0}
              className="w-full rounded-xl bg-[#4A2C20] py-3 text-sm font-bold text-white hover:bg-[#341E15] disabled:opacity-40"
            >
              Confirm Loading & Print Note
            </button>
          </div>

          <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-2">
            <h4 className="text-xs font-extrabold uppercase text-stone-500">Recent Loading Notes</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {state.stockLoadings.slice(0, 8).map((ln) => {
                const dist = state.distributors.find((d) => d.id === ln.distributorId);
                return (
                  <div key={ln.id} className="flex items-center justify-between rounded-xl bg-[#F8F4ED]/70 p-2.5 text-xs dark:bg-white/5">
                    <div>
                      <div className="font-bold">{ln.noteNo} • {dist?.name.split(' ')[0]}</div>
                      <div className="text-[10px] text-stone-500">{ln.date} • {formatLKR(ln.totalSellingValue)}</div>
                    </div>
                    <button
                      onClick={() => openPrint({ type: 'loading', data: ln })}
                      className="rounded-lg p-1.5 text-[#4A2C20] hover:bg-white dark:text-[#DFB66E]"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
