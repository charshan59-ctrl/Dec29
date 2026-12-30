import React, { useState } from 'react';
import { Tag, Plus, Trash2, Power, AlertTriangle } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import type { DiscountType } from '../types/erp';
import { formatLKR, roundCurrency } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';

export const DiscountsPage: React.FC = () => {
  const { state, upsertDiscount, toggleDiscountActive, deleteDiscount } = useERP();
  const [productId, setProductId] = useState(state.products[0]?.id || '');
  const [shopId, setShopId] = useState('');
  const [type, setType] = useState<DiscountType>('fixed');
  const [value, setValue] = useState(10);
  const [startDate, setStartDate] = useState(getTodayColombo());
  const [endDate, setEndDate] = useState(getTodayColombo(30));
  const [note, setNote] = useState('');

  const prod = state.products.find((p) => p.id === productId);
  const discAmt = prod
    ? type === 'fixed'
      ? Math.min(prod.sellingPrice, value)
      : roundCurrency((prod.sellingPrice * Math.min(100, value)) / 100)
    : 0;
  const effPrice = prod ? roundCurrency(prod.sellingPrice - discAmt) : 0;
  const belowCost = prod ? effPrice < prod.productionCost : false;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prod || value <= 0) return;
    upsertDiscount({
      productId,
      shopId: shopId || undefined,
      type,
      value,
      startDate,
      endDate,
      active: true,
      note,
    });
    setNote('');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3"
      >
        <div className="flex items-center gap-2 text-[#4A2C20] dark:text-[#DFB66E]">
          <Tag className="h-5 w-5" />
          <h3 className="text-base font-extrabold">Add Special Discount</h3>
        </div>
        <label className="block text-xs">
          <span className="font-semibold text-stone-500">Product</span>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-[#2E2521] dark:border-white/10"
          >
            {state.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Std {formatLKR(p.sellingPrice)} / Cost {formatLKR(p.productionCost)})
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs">
          <span className="font-semibold text-stone-500">Optional Shop Override</span>
          <select
            value={shopId}
            onChange={(e) => setShopId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-[#2E2521] dark:border-white/10"
          >
            <option value="">All Shops (Product-Wide)</option>
            {state.shops.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="block">
            <span className="font-semibold text-stone-500">Type</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as DiscountType)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-2 py-2 dark:bg-[#2E2521] dark:border-white/10"
            >
              <option value="fixed">Fixed LKR</option>
              <option value="percentage">Percentage %</option>
            </select>
          </label>
          <label className="block">
            <span className="font-semibold text-stone-500">Value</span>
            <input
              type="number"
              min={0}
              step="0.5"
              value={value}
              onChange={(e) => setValue(Math.max(0, Number(e.target.value)))}
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-bold dark:bg-white/5 dark:border-white/10"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="block">
            <span className="font-semibold text-stone-500">Start Date</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 w-full rounded-xl border px-2 py-2 dark:bg-white/5 dark:border-white/10" />
          </label>
          <label className="block">
            <span className="font-semibold text-stone-500">End Date</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 w-full rounded-xl border px-2 py-2 dark:bg-white/5 dark:border-white/10" />
          </label>
        </div>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Promotion note..."
          className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs dark:bg-white/5 dark:border-white/10"
        />

        {prod && (
          <div className={`rounded-xl p-3 text-xs space-y-1 ${belowCost ? 'bg-[#C83C3C]/10 border border-[#C83C3C]/30' : 'bg-[#F8F4ED] dark:bg-white/5'}`}>
            <div className="flex justify-between"><span>Standard Price</span><b>{formatLKR(prod.sellingPrice)}</b></div>
            <div className="flex justify-between text-[#16845B]"><span>Discount</span><b>-{formatLKR(discAmt)}</b></div>
            <div className="flex justify-between font-extrabold"><span>Effective Price</span><span>{formatLKR(effPrice)}</span></div>
            <div className="flex justify-between"><span>Unit Profit (vs Cost {formatLKR(prod.productionCost)})</span><b className={belowCost ? 'text-[#C83C3C]' : 'text-[#16845B]'}>{formatLKR(effPrice - prod.productionCost)}</b></div>
            {belowCost && (
              <div className="flex items-center gap-1 pt-1 font-bold text-[#C83C3C]">
                <AlertTriangle className="h-4 w-4" /> Warning: Effective price is below production cost!
              </div>
            )}
          </div>
        )}

        <button type="submit" className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#4A2C20] py-2.5 text-sm font-bold text-white hover:bg-[#341E15]">
          <Plus className="h-4 w-4" /> Save Discount Rule
        </button>
      </form>

      <div className="lg:col-span-2 rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
        <h3 className="mb-3 text-base font-extrabold text-[#4A2C20] dark:text-white">Active & Scheduled Discounts</h3>
        <div className="space-y-3">
          {state.discountRules.map((rule) => {
            const p = state.products.find((x) => x.id === rule.productId);
            const sh = rule.shopId ? state.shops.find((x) => x.id === rule.shopId) : undefined;
            const amt = p
              ? rule.type === 'fixed'
                ? rule.value
                : roundCurrency((p.sellingPrice * rule.value) / 100)
              : 0;
            const eff = p ? p.sellingPrice - amt : 0;
            const warn = p ? eff < p.productionCost : false;
            return (
              <div key={rule.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 p-3.5 text-xs dark:border-white/10">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 font-extrabold text-sm">
                    <span>{p?.name || rule.productId}</span>
                    <span className="rounded-md bg-[#C89545]/20 px-2 py-0.5 text-[10px] text-[#8C621F] dark:text-[#DFB66E]">
                      {rule.type === 'fixed' ? `-${formatLKR(rule.value)}` : `-${rule.value}%`}
                    </span>
                    {sh && <span className="rounded-md bg-[#4A2C20]/10 px-2 py-0.5 text-[10px]">Override: {sh.name}</span>}
                  </div>
                  <div className="text-stone-500">
                    Std {formatLKR(p?.sellingPrice || 0)} → Effective <b className={warn ? 'text-[#C83C3C]' : 'text-[#16845B]'}>{formatLKR(eff)}</b> • Valid {rule.startDate} to {rule.endDate}
                  </div>
                  {rule.note && <div className="text-[11px] text-stone-400">{rule.note}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleDiscountActive(rule.id)}
                    className={`rounded-lg px-2.5 py-1.5 font-bold flex items-center gap-1 ${rule.active ? 'bg-[#16845B]/15 text-[#16845B]' : 'bg-stone-200 text-stone-600'}`}
                  >
                    <Power className="h-3.5 w-3.5" /> {rule.active ? 'Enabled' : 'Disabled'}
                  </button>
                  <button
                    onClick={() => deleteDiscount(rule.id)}
                    className="rounded-lg p-1.5 text-[#C83C3C] hover:bg-[#C83C3C]/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
