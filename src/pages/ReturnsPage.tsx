import React, { useRef, useState } from 'react';
import { RotateCcw, Printer, AlertCircle, Minus, Plus, Search, PackageCheck, Receipt, ArrowDown } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import type { ReturnClassification } from '../types/erp';
import { formatLKR, isWriteOffClassification } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';
import { getT } from '../i18n/translations';

const CLASSIFICATIONS: ReturnClassification[] = ['unsold_reusable', 'damaged', 'expired', 'unsold_non_reusable', 'pending_inspection'];
const initialEntry = { qty: 0, classification: 'unsold_non_reusable' as ReturnClassification };

export const ReturnsPage: React.FC = () => {
  const { state, createReturn, openPrint, notify } = useERP();
  const t = getT(state.settings.language);
  const si = state.settings.language === 'si';
  const orderedInvoices = [...state.deliveries].sort((a,b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const [invoiceId, setInvoiceId] = useState(orderedInvoices[0]?.id || '');
  const [date, setDate] = useState(getTodayColombo());
  const [search, setSearch] = useState('');
  const [returnInputs, setReturnInputs] = useState<Record<string, { qty: number; classification: ReturnClassification }>>({});
  const [notes, setNotes] = useState('');
  const summary = useRef<HTMLDivElement>(null);
  const selectedInvoice = state.deliveries.find(d => d.id === invoiceId);
  const shop = state.shops.find(s => s.id === selectedInvoice?.shopId);
  const distributor = state.distributors.find(d => d.id === selectedInvoice?.distributorId);
  const query = search.trim().toLowerCase();
  const matches = orderedInvoices.filter(inv => !query || [inv.invoiceNo, inv.date, state.shops.find(s => s.id === inv.shopId)?.name || ''].some(v => v.toLowerCase().includes(query)));
  const options = selectedInvoice && !matches.some(inv => inv.id === invoiceId) ? [selectedInvoice, ...matches] : matches;
  const totals = (selectedInvoice?.lines || []).reduce((acc, line) => {
    const entry = returnInputs[line.productId];
    const qty = Math.min(Math.max(0, line.quantity - line.returnedQty), entry?.qty || 0);
    const cost = qty * line.unitProductionCost;
    return { units: acc.units + qty, products: acc.products + (qty > 0 ? 1 : 0), deduction: acc.deduction + qty * line.effectiveUnitPrice, cost: acc.cost + cost, loss: acc.loss + (entry && isWriteOffClassification(entry.classification) ? cost : 0) };
  }, { units: 0, products: 0, deduction: 0, cost: 0, loss: 0 });
  const setQty = (productId: string, qty: number, max: number) => {
    setReturnInputs(prev => ({ ...prev, [productId]: { ...(prev[productId] || initialEntry), qty: Number.isFinite(qty) ? Math.min(max, Math.max(0, Math.floor(qty))) : 0 } }));
  };
  const handleSubmit = () => {
    if (!selectedInvoice || totals.units === 0) return;
    if (!date || date < selectedInvoice.date) { notify(si ? 'ඉන්වොයිස් දිනයට පසු දිනයක් තෝරන්න.' : 'Return date must be on or after the invoice date.', 'error'); return; }
    const items = Object.entries(returnInputs).filter(([, v]) => v.qty > 0).map(([productId, v]) => ({ productId, quantity: v.qty, classification: v.classification }));
    const res = createReturn({ invoiceId: selectedInvoice.id, date, items, notes });
    if (!res.ok) { notify(res.error || 'Return failed', 'error'); return; }
    setReturnInputs({}); setNotes('');
    if (res.note) openPrint({ type: 'return', data: res.note });
  };
  const jumpToSummary = () => {
    summary.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    summary.current?.focus({ preventScroll: true });
  };
  return (
    <div className="returns-workspace grid grid-cols-1 gap-5 xl:grid-cols-3">
      <div className="xl:col-span-2 space-y-4">
        <section className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-[#C89545]/15 p-2.5 text-[#8C621F] dark:text-[#DFB66E]"><RotateCcw className="h-5 w-5" /></span>
            <div><h2 className="text-lg font-extrabold text-[#4A2C20] dark:text-white">{si ? 'ආපසු භාණ්ඩ භාරගැනීම' : 'Collect returned items'}</h2><p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{si ? 'ඉන්වොයිසිය තෝරා ප්‍රමාණය හා හේතුව ඇතුළත් කරන්න.' : 'Choose an invoice, then enter the quantity and reason.'}</p></div>
          </div>
          <label className="block text-xs font-semibold text-stone-500">
            {si ? 'ඉන්වොයිස් අංකය හෝ කඩය සොයන්න' : 'Find invoice or shop'}
            <div className="relative mt-1.5"><Search className="absolute left-3 top-3.5 h-4 w-4" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder={si ? 'ඉන්වොයිස් අංකය / කඩය' : 'Invoice number or shop name'} className="w-full rounded-xl border border-stone-200 pl-9 pr-3 py-3 text-sm dark:bg-white/5 dark:border-white/10" /></div>
          </label>
          <label className="block text-xs font-semibold text-stone-500">
            {si ? 'මුල් ඉන්වොයිසිය' : 'Original invoice'}
            <select aria-label="Original invoice" value={invoiceId} onChange={e => {setInvoiceId(e.target.value);setReturnInputs({});setNotes('');}} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-bold text-[#4A2C20] dark:bg-[#2E2521] dark:text-white dark:border-white/10">
              {options.map(inv => <option key={inv.id} value={inv.id}>{inv.invoiceNo} · {state.shops.find(s => s.id === inv.shopId)?.name || inv.shopId}</option>)}
            </select>
          </label>
          {query && <p role="status" className="text-xs text-stone-500">{matches.length} {si ? 'ගැළපෙන ඉන්වොයිස්' : 'matching invoices'}{matches.length === 0 ? (si ? ' — දැනට තෝරා ඇති ඉන්වොයිසිය පෙන්වයි.' : ' — current invoice remains selected.') : ''}</p>}
          {selectedInvoice && <div className="rounded-xl bg-[#F8F4ED] p-3.5 dark:bg-white/5">
            <p className="font-bold text-sm break-words">{shop?.name || selectedInvoice.shopId}</p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{selectedInvoice.invoiceNo} · {selectedInvoice.date}</p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{distributor?.name} · {formatLKR(selectedInvoice.invoiceSubtotal)}</p>
          </div>}
          <label className="block text-xs font-semibold text-stone-500">{si ? 'ආපසු භාරගන්නා දිනය' : 'Return date'}<input aria-label="Return date" type="date" min={selectedInvoice?.date} value={date} onChange={e => setDate(e.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm dark:bg-white/5 dark:border-white/10" /></label>
        </section>

        <div className="flex items-center justify-between gap-2"><h3 className="font-extrabold text-[#4A2C20] dark:text-white">{si ? 'ඉන්වොයිස් භාණ්ඩ' : 'Invoice items'}</h3><span className="text-xs text-stone-500">{selectedInvoice?.lines.length || 0} {si ? 'භාණ්ඩ' : 'products'}</span></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {selectedInvoice?.lines.map(line => {
            const max = Math.max(0, line.quantity - line.returnedQty);
            const entry = returnInputs[line.productId] || initialEntry;
            const product = state.products.find(p => p.id === line.productId);
            const writeOff = isWriteOffClassification(entry.classification);
            return <article key={line.productId} className={`return-item rounded-2xl border bg-white p-4 dark:bg-[#241D1A] ${entry.qty > 0 ? 'border-[#C89545] ring-1 ring-[#C89545]/25' : 'border-[#4A2C20]/10 dark:border-white/10'}`}>
              <div className="flex items-start gap-3">
                {product?.image && <img src={product.image} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />}
                <div className="min-w-0"><h4 className="font-extrabold text-sm break-words">{si ? product?.nameSi || line.productName : line.productName}</h4><p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{si ? 'යැවූ' : 'Delivered'} {line.quantity} · {si ? 'ආපසු ගත්' : 'Returned'} {line.returnedQty}</p><p className={`mt-1 text-xs font-bold ${max === 0 ? 'text-stone-500' : 'text-[#16845B] dark:text-emerald-400'}`}>{max === 0 ? (si ? 'සියල්ල ආපසු භාරගෙන ඇත' : 'Fully returned') : `${max} ${si ? 'දක්වා භාරගත හැක' : 'available to return'}`}</p></div>
              </div>
              <div className="grid grid-cols-2 gap-2 my-4 rounded-xl bg-[#F8F4ED] p-3 text-xs dark:bg-white/5"><div><span className="text-stone-500">{si ? 'විකුණුම් මිල' : 'Invoice unit price'}</span><p className="mt-1 font-bold">{formatLKR(line.effectiveUnitPrice)}</p></div><div><span className="text-stone-500">{si ? 'මුල් නිෂ්පාදන පිරිවැය' : 'Production cost / unit'}</span><p className="mt-1 font-bold">{formatLKR(line.unitProductionCost)}</p></div></div>
              <label className="block text-xs font-semibold text-stone-500" htmlFor={`return-qty-${line.productId}`}>{si ? 'ආපසු ප්‍රමාණය' : 'Return quantity'}</label>
              <div className="return-stepper mt-1.5 grid gap-2" style={{ gridTemplateColumns: '48px minmax(0,1fr) 48px' }}>
                <button aria-label={`Decrease return ${line.productName}`} disabled={entry.qty === 0 || max === 0} onClick={() => setQty(line.productId,entry.qty-1,max)} className="grid place-items-center rounded-xl bg-[#F8F4ED] dark:bg-white/10 disabled:opacity-35"><Minus className="h-4 w-4" /></button>
                <input id={`return-qty-${line.productId}`} aria-label={`Return quantity ${line.productName}`} type="number" inputMode="numeric" min={0} max={max} step={1} disabled={max === 0} value={entry.qty || ''} placeholder="0" onChange={e => setQty(line.productId,Number(e.target.value),max)} className="w-full min-w-0 rounded-xl border border-stone-300 px-2 py-3 text-center font-extrabold dark:bg-white/5 dark:border-white/15" />
                <button aria-label={`Increase return ${line.productName}`} disabled={entry.qty >= max} onClick={() => setQty(line.productId,entry.qty+1,max)} className="grid place-items-center rounded-xl bg-[#4A2C20] text-white dark:bg-[#C89545] disabled:opacity-35"><Plus className="h-4 w-4" /></button>
              </div>
              <label className="mt-4 block text-xs font-semibold text-stone-500">{si ? 'හේතුව / භාණ්ඩ තත්ත්වය' : 'Reason / item condition'}<select aria-label={`Return reason ${line.productName}`} disabled={max===0} value={entry.classification} onChange={e => setReturnInputs(prev => ({...prev,[line.productId]:{...(prev[line.productId] || initialEntry),classification:e.target.value as ReturnClassification}}))} className="mt-1.5 w-full rounded-xl border border-stone-300 px-3 py-3 text-sm text-[#4A2C20] dark:text-white dark:bg-[#2E2521] dark:border-white/15">{CLASSIFICATIONS.map(c => <option key={c} value={c}>{t.classifications[c]}</option>)}</select></label>
              {entry.qty > 0 && <div className="mt-3 space-y-1.5 text-xs" aria-live="polite"><div className="flex justify-between gap-2"><span>{si ? 'ඉන්වොයිස් අඩු කිරීම' : 'Shop bill deduction'}</span><b>{formatLKR(entry.qty * line.effectiveUnitPrice)}</b></div><div className={`flex justify-between gap-2 ${writeOff ? 'text-[#C83C3C]' : 'text-[#16845B] dark:text-emerald-400'}`}><span>{si ? 'කපාහරින පිරිවැය' : 'Return loss (production cost)'}</span><b>{formatLKR(writeOff ? entry.qty * line.unitProductionCost : 0)}</b></div><p className="pt-1 text-stone-500 dark:text-stone-400">{entry.classification === 'pending_inspection' ? (si ? 'පරීක්ෂා කරන තුරු තොගය වෙනම තබයි.' : 'Held for inspection; no write-off recorded yet.') : writeOff ? (si ? 'මුල් නිෂ්පාදන පිරිවැය අනුව අලාභය සටහන් වේ.' : 'Loss uses the original production cost.') : (si ? 'නැවත භාවිත කළ හැකි තොගයට එකතු වේ.' : 'Moves to reusable returned inventory.')}</p></div>}
            </article>;
          })}
          {!selectedInvoice && <p className="text-sm text-stone-500">{si ? 'ඉන්වොයිස් නැත.' : 'No delivery invoices available.'}</p>}
        </div>
        <label className="block text-xs font-semibold text-stone-500">{si ? 'පරීක්ෂණ සටහන් (අවශ්‍ය නම්)' : 'Inspection notes (optional)'}<textarea rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder={si ? 'භාණ්ඩ ගැන අමතර විස්තර...' : 'Add condition details or collection notes…'} className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm dark:bg-[#241D1A] dark:border-white/10" /></label>
      </div>
      <div className="space-y-4">
        <section ref={summary} tabIndex={-1} id="return-summary" className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4 scroll-mt-24">
          <h3 className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white"><PackageCheck className="h-5 w-5 text-[#C89545]" />{si ? 'ආපසු භාණ්ඩ සාරාංශය' : 'Return summary'}</h3>
          <p className="text-sm font-semibold" aria-live="polite">{totals.units} {si ? 'ඒකක' : totals.units === 1 ? 'unit' : 'units'} · {totals.products} {si ? 'භාණ්ඩ' : totals.products === 1 ? 'product' : 'products'}</p>
          <div className="rounded-xl bg-[#F8F4ED] p-3.5 text-sm space-y-3 dark:bg-white/5">
            <div className="flex justify-between gap-3"><span>{si ? 'ඉන්වොයිස් අඩු කිරීම' : 'Shop bill deduction'}</span><b>{formatLKR(totals.deduction)}</b></div>
            <div className="flex justify-between gap-3 text-xs text-stone-500 dark:text-stone-400"><span>{si ? 'ආපසු භාණ්ඩ පිරිවැය' : 'Returned production cost'}</span><b>{formatLKR(totals.cost)}</b></div>
            <div className="flex justify-between gap-3 border-t border-stone-200 dark:border-white/10 pt-3 text-[#C83C3C]"><span className="font-semibold">{si ? 'කපාහරින අලාභය' : 'Return loss (production cost)'}</span><b>{formatLKR(totals.loss)}</b></div>
          </div>
          <p className="flex items-start gap-2 text-xs text-stone-500 dark:text-stone-400"><AlertCircle className="h-4 w-4 shrink-0 text-[#C89545]" /><span>{si ? 'ආපසු අලාභය = මුල් නිෂ්පාදන පිරිවැය × කපාහරින ප්‍රමාණය. නැවත භාවිත / පරීක්ෂා කළ යුතු භාණ්ඩ සඳහා දැන් අලාභයක් නැත.' : 'Return loss uses production cost, not selling price or profit margin. Reusable / pending items have no immediate loss.'}</span></p>
          <button onClick={handleSubmit} disabled={totals.units === 0 || !date || (!!selectedInvoice && date < selectedInvoice.date)} className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#4A2C20] px-3 py-3.5 text-sm font-bold text-white disabled:opacity-40"><Receipt className="h-4 w-4" />{si ? 'ආපසු සටහන සාදන්න' : 'Create return note'}</button>
          {totals.units > 0 && <button onClick={()=>setReturnInputs({})} className="w-full rounded-xl py-2 text-xs font-semibold text-stone-500">{si ? 'තෝරාගත් ප්‍රමාණ ඉවත් කරන්න' : 'Clear selected quantities'}</button>}
        </section>
        <section className="rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10">
          <h3 className="mb-3 font-bold text-sm">{si ? 'මෑත ආපසු සටහන්' : 'Recent return notes'}</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">{state.returns.slice(0,8).map(rn=><div key={rn.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F4ED] p-3 dark:bg-white/5"><div className="min-w-0"><p className="text-xs font-bold">{rn.returnNo}</p><p className="mt-1 text-[11px] text-stone-500">{rn.invoiceNo} · {rn.date}</p><p className="mt-1 text-xs">{si ? 'අඩු කිරීම' : 'Deduction'} {formatLKR(rn.totalCustomerAdjustment)}</p></div><button aria-label={`Print return ${rn.returnNo}`} onClick={()=>openPrint({type:'return',data:rn})} className="rounded-xl p-3 text-[#4A2C20] dark:text-[#DFB66E]"><Printer className="h-4 w-4" /></button></div>)}</div>
        </section>
      </div>
      {totals.units > 0 && <button onClick={jumpToSummary} className="mobile-cart-bar no-print xl:hidden"><span>{totals.units} {si ? 'ඒකක · සාරාංශය' : 'units · Review return'}</span><span className="flex items-center gap-2"><b>{formatLKR(totals.deduction)}</b><ArrowDown className="h-4 w-4" /></span></button>}
    </div>
  );
};
