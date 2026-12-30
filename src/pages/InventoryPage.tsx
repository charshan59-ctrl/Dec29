import React, { useState } from 'react';
import { Boxes, ArrowRightLeft, SlidersHorizontal } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import type { StockMovement } from '../types/erp';

export const InventoryPage: React.FC = () => {
  const { state, adjustStock, reclassifyPendingReturn, notify } = useERP();
  const [adjProd, setAdjProd] = useState(state.products[0]?.id || '');
  const [adjBucket, setAdjBucket] = useState<StockMovement['bucket']>('bakery');
  const [adjQty, setAdjQty] = useState(0);
  const [adjReason, setAdjReason] = useState('');

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adjustStock({ productId: adjProd, bucket: adjBucket, changeQty: adjQty, reason: adjReason });
    if (!res.ok) notify(res.error || 'Adjustment failed', 'error');
    else { setAdjQty(0); setAdjReason(''); }
  };

  const bucketLabel = (bucket: StockMovement['bucket']) =>
    bucket.startsWith('van:')
      ? `Van: ${state.distributors.find((d) => d.id === bucket.slice(4))?.name || '—'}`
      : bucket.replace(/_/g, ' ');

  const pendingEntries = Object.entries(state.inventoryBuckets.pendingInspection).filter(([, q]) => q > 0);

  return (
    <div className="space-y-5">
      {/* Stock Summary Table across 6 buckets */}
      <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
        <div className="mb-3 flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
          <Boxes className="h-5 w-5 text-[#C89545]" />
          Multi-Location Stock Overview
        </div>
        <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-white/10">
                <th className="py-2">Product</th>
                <th className="py-2 text-right">Bakery</th>
                {state.distributors.map((d) => <th key={d.id} className="py-2 pl-3 text-right">{d.name}</th>)}
                <th className="py-2 text-right text-[#16845B]">Reusable Ret.</th>
                <th className="py-2 text-right text-[#8C621F]">Pending Insp.</th>
                <th className="py-2 text-right text-[#C83C3C]">Damaged/Exp.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-white/5">
              {state.products.map((p) => {
                const reuse = state.inventoryBuckets.reusableReturn[p.id] || 0;
                const pend = state.inventoryBuckets.pendingInspection[p.id] || 0;
                const dmg = state.inventoryBuckets.damagedExpired[p.id] || 0;
                return (
                  <tr key={p.id}>
                    <td className="py-2 font-bold">{p.name} <span className="font-normal text-stone-400">({p.code})</span></td>
                    <td className="py-2 text-right font-extrabold">{p.stock}</td>
                    {state.distributors.map((d) => (
                      <td key={d.id} className="py-2 text-right">{state.inventoryBuckets.distributorStock[d.id]?.[p.id] || 0}</td>
                    ))}
                    <td className="py-2 text-right text-[#16845B] font-semibold">{reuse}</td>
                    <td className="py-2 text-right text-[#8C621F] font-semibold">{pend}</td>
                    <td className="py-2 text-right text-[#C83C3C] font-semibold">{dmg}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Pending Inspection Reclassification */}
        <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3">
          <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
            <ArrowRightLeft className="h-5 w-5 text-[#C89545]" />
            Pending Inspection Returns ({pendingEntries.length})
          </div>
          {pendingEntries.length === 0 ? (
            <div className="py-6 text-center text-xs text-stone-400">No items pending inspection.</div>
          ) : (
            <div className="space-y-2">
              {pendingEntries.map(([pid, qty]) => {
                const p = state.products.find((x) => x.id === pid);
                return (
                  <div key={pid} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8F4ED] p-3 text-xs dark:bg-white/5">
                    <div>
                      <div className="font-bold">{p?.name || pid}</div>
                      <div className="text-stone-500">{qty} units waiting inspection</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => reclassifyPendingReturn({ productId: pid, quantity: qty, target: 'reusable_return', reason: 'Passed inspection' })}
                        className="rounded-lg bg-[#16845B] px-2.5 py-1.5 font-bold text-white"
                      >
                        Mark Reusable
                      </button>
                      <button
                        onClick={() => reclassifyPendingReturn({ productId: pid, quantity: qty, target: 'damaged_expired', reason: 'Failed inspection' })}
                        className="rounded-lg bg-[#C83C3C] px-2.5 py-1.5 font-bold text-white"
                      >
                        Write Off
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Stock Adjustment with Mandatory Reason */}
        <form onSubmit={handleAdjust} className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3">
          <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
            <SlidersHorizontal className="h-5 w-5 text-[#C89545]" />
            Manual Stock Adjustment
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <select value={adjProd} onChange={(e) => setAdjProd(e.target.value)} className="rounded-xl border px-3 py-2 dark:bg-[#2E2521] dark:border-white/10">
              {state.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={adjBucket} onChange={(e) => setAdjBucket(e.target.value as StockMovement['bucket'])} className="rounded-xl border px-3 py-2 dark:bg-[#2E2521] dark:border-white/10">
              <option value="bakery">Bakery Stock</option>
              {state.distributors.map((d) => <option key={d.id} value={`van:${d.id}`}>Van: {d.name}</option>)}
              <option value="reusable_return">Reusable Return</option>
              <option value="pending_inspection">Pending Inspection</option>
              <option value="damaged_expired">Damaged / Expired</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <input type="number" value={adjQty} onChange={(e) => setAdjQty(Number(e.target.value))} placeholder="+/- Qty" className="rounded-xl border px-3 py-2 font-bold dark:bg-white/5 dark:border-white/10" />
            <input required value={adjReason} onChange={(e) => setAdjReason(e.target.value)} placeholder="Mandatory reason..." className="sm:col-span-2 rounded-xl border px-3 py-2 dark:bg-white/5 dark:border-white/10" />
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#4A2C20] py-2.5 text-sm font-bold text-white hover:bg-[#341E15]">
            Apply Adjustment & Log
          </button>
        </form>
      </div>

      {/* Movement Log */}
      <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
        <h4 className="mb-3 text-sm font-extrabold text-[#4A2C20] dark:text-white">Stock Movement History</h4>
        <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto max-h-64">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-white/10">
                <th className="py-1.5">Date</th>
                <th className="py-1.5">Ref</th>
                <th className="py-1.5">Product</th>
                <th className="py-1.5">Bucket</th>
                <th className="py-1.5 text-right">Change</th>
                <th className="py-1.5">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-white/5">
              {state.stockMovements.slice(0, 25).map((m) => (
                <tr key={m.id}>
                  <td className="py-2">{m.date}</td>
                  <td className="py-2 font-mono text-[10px]">{m.referenceNo}</td>
                  <td className="py-2 font-semibold">{m.productName}</td>
                  <td className="py-2 uppercase text-[10px]">{bucketLabel(m.bucket)}</td>
                  <td className={`py-2 text-right font-extrabold ${m.changeQty >= 0 ? 'text-[#16845B]' : 'text-[#C83C3C]'}`}>
                    {m.changeQty > 0 ? `+${m.changeQty}` : m.changeQty}
                  </td>
                  <td className="py-2 text-stone-500">{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
