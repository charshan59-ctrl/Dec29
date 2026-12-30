import React, { useState } from 'react';
import { Factory, Plus } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { formatLKR } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';

export const ProductionPage: React.FC = () => {
  const { state, recordProduction, notify } = useERP();
  const [date, setDate] = useState(getTodayColombo());
  const [productId, setProductId] = useState(state.products.find((p) => p.active)?.id || '');
  const [quantity, setQuantity] = useState(100);
  const [batchNo, setBatchNo] = useState(`B-${getTodayColombo().replace(/-/g, '')}-A`);
  const [notes, setNotes] = useState('Morning oven batch');

  const selectedProduct = state.products.find((p) => p.id === productId);
  const estimatedCost = selectedProduct ? quantity * selectedProduct.productionCost : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordProduction({ date, productId, quantity, batchNo, notes });
    if (!res.ok) notify(res.error || 'Failed to record production', 'error');
    else setBatchNo(`B-${date.replace(/-/g, '')}-${Math.floor(100 + Math.random() * 899)}`);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#4A2C20] dark:text-[#DFB66E]">
            <Factory className="h-5 w-5" />
            <h3 className="text-base font-extrabold">Record Daily Production</h3>
          </div>
          <div className="space-y-3 text-sm">
            <label className="block">
              <span className="text-xs font-semibold text-stone-500">Production Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-500">Product</span>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-[#2E2521] dark:border-white/10"
              >
                {state.products.filter((p) => p.active).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name} (Cost: {formatLKR(p.productionCost)})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-500">Batch Number</span>
              <input
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-500">Quantity Produced</span>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-bold dark:bg-white/5 dark:border-white/10"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-500">Notes</span>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
              />
            </label>
          </div>
          <div className="rounded-xl bg-[#F8F4ED] p-3 text-sm dark:bg-white/5">
            <div className="flex justify-between text-xs text-stone-500">
              <span>Unit Manual Cost</span>
              <span>{formatLKR(selectedProduct?.productionCost || 0)}</span>
            </div>
            <div className="mt-1 flex justify-between font-extrabold text-[#4A2C20] dark:text-[#DFB66E]">
              <span>Total Batch Cost</span>
              <span>{formatLKR(estimatedCost)}</span>
            </div>
          </div>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#4A2C20] py-2.5 text-sm font-bold text-white hover:bg-[#341E15]"
          >
            <Plus className="h-4 w-4" /> Record Batch & Update Stock
          </button>
        </form>

        <div className="lg:col-span-2 rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
          <h3 className="mb-3 text-base font-extrabold text-[#4A2C20] dark:text-white">
            Recent Production Batches
          </h3>
          <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 dark:border-white/10">
                  <th className="py-2">Date</th>
                  <th className="py-2">Batch #</th>
                  <th className="py-2">Product</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Unit Cost</th>
                  <th className="py-2 text-right">Total Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                {state.productions.slice(0, 25).map((rec) => (
                  <tr key={rec.id}>
                    <td className="py-2.5">{rec.date}</td>
                    <td className="py-2.5 font-mono text-[11px]">{rec.batchNo}</td>
                    <td className="py-2.5 font-semibold">{rec.productName}</td>
                    <td className="py-2.5 text-right font-bold">{rec.quantity}</td>
                    <td className="py-2.5 text-right">{formatLKR(rec.unitProductionCost)}</td>
                    <td className="py-2.5 text-right font-extrabold text-[#4A2C20] dark:text-[#DFB66E]">
                      {formatLKR(rec.totalCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
