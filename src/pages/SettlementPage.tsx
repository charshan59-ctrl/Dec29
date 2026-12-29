import React, { useMemo, useState } from 'react';
import { Scale, Printer, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { formatLKR, roundCurrency } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';

export const SettlementPage: React.FC = () => {
  const { state, completeSettlement, openPrint, notify } = useERP();
  const [distributorId, setDistributorId] = useState(state.distributors[0]?.id || 'dist-1');
  const [date, setDate] = useState(getTodayColombo());
  const [notes, setNotes] = useState('');

  const live = useMemo(() => {
    const loadings = state.stockLoadings.filter((l) => l.distributorId === distributorId && l.date === date);
    const invs = state.deliveries.filter((d) => d.distributorId === distributorId && d.date === date);
    const rets = state.returns.filter((r) => r.distributorId === distributorId && r.date === date);
    const cashPays = state.payments.filter(
      (p) => p.distributorId === distributorId && p.date === date && p.method === 'cash'
    );
    const alreadySettled = state.settlements.find((s) => s.distributorId === distributorId && s.date === date);

    const loadedQty = loadings.reduce((s, l) => s + l.lines.reduce((a, x) => a + x.quantity, 0), 0);
    const deliveredQty = invs.reduce((s, i) => s + i.lines.reduce((a, x) => a + x.quantity, 0), 0);
    const returnedQty = rets.reduce((s, r) => s + r.lines.reduce((a, x) => a + x.quantity, 0), 0);
    const vanStockQty = Object.values(state.inventoryBuckets.distributorStock[distributorId] || {}).reduce((s, q) => s + q, 0);

    const gross = roundCurrency(invs.reduce((s, i) => s + i.grossTotal, 0));
    const discounts = roundCurrency(invs.reduce((s, i) => s + i.totalDiscount, 0));
    const returnVal = roundCurrency(rets.reduce((s, r) => s + r.totalCustomerAdjustment, 0));
    const netSales = roundCurrency(gross - discounts - returnVal);
    const creditSales = roundCurrency(invs.reduce((s, i) => s + i.balanceDue, 0));
    const expectedCash = roundCurrency(cashPays.reduce((s, p) => s + p.amount, 0));
    const returnCostLoss = roundCurrency(rets.reduce((s, r) => s + r.totalWriteOffLoss, 0));

    return {
      loadedQty, deliveredQty, returnedQty, vanStockQty,
      gross, discounts, returnVal, netSales, creditSales, expectedCash, returnCostLoss,
      alreadySettled,
    };
  }, [state, distributorId, date]);

  const [actualCash, setActualCash] = useState<string>('');
  const [returnedToBakery, setReturnedToBakery] = useState<string>('');

  const parsedActual = actualCash === '' ? live.expectedCash : Number(actualCash);
  const parsedReturned = returnedToBakery === '' ? live.vanStockQty : Number(returnedToBakery);
  const cashDiff = roundCurrency(parsedActual - live.expectedCash);

  const handleSettle = () => {
    const res = completeSettlement({
      distributorId,
      date,
      actualCash: parsedActual,
      stockReturnedToBakeryQty: parsedReturned,
      notes,
    });
    if (!res.ok) {
      notify(res.error || 'Settlement failed', 'error');
      return;
    }
    setActualCash('');
    setNotes('');
    if (res.settlement) openPrint({ type: 'settlement', data: res.settlement });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#4A2C20] dark:text-[#DFB66E]">
              <Scale className="h-5 w-5" />
              <h3 className="text-base font-extrabold">Daily Distributor Settlement</h3>
            </div>
            <div className="flex gap-2">
              <select value={distributorId} onChange={(e) => { setDistributorId(e.target.value); setActualCash(''); }} className="rounded-xl border px-3 py-1.5 text-xs font-bold dark:bg-[#2E2521] dark:border-white/10">
                {state.distributors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border px-3 py-1.5 text-xs dark:bg-white/5 dark:border-white/10" />
            </div>
          </div>

          {live.alreadySettled && (
            <div className="flex items-center justify-between rounded-xl bg-[#16845B]/10 p-3 text-xs font-bold text-[#16845B]">
              <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Completed ({live.alreadySettled.settlementNo}). Duplicate settlement prevented.</span>
              <button onClick={() => openPrint({ type: 'settlement', data: live.alreadySettled! })} className="flex items-center gap-1 underline">
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-xl bg-[#F8F4ED] p-3 dark:bg-white/5"><div className="text-stone-500">Morning Loaded</div><div className="text-lg font-extrabold">{live.loadedQty}</div></div>
            <div className="rounded-xl bg-[#F8F4ED] p-3 dark:bg-white/5"><div className="text-stone-500">Delivered</div><div className="text-lg font-extrabold text-[#16845B]">{live.deliveredQty}</div></div>
            <div className="rounded-xl bg-[#F8F4ED] p-3 dark:bg-white/5"><div className="text-stone-500">Shop Returns</div><div className="text-lg font-extrabold text-[#C83C3C]">{live.returnedQty}</div></div>
            <div className="rounded-xl bg-[#F8F4ED] p-3 dark:bg-white/5"><div className="text-stone-500">Remaining Van</div><div className="text-lg font-extrabold">{live.vanStockQty}</div></div>
          </div>

          <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 p-4 text-sm dark:border-white/10 dark:divide-white/5">
            <div className="flex justify-between py-1.5"><span className="text-stone-500">Gross Distribution Value</span><b>{formatLKR(live.gross)}</b></div>
            <div className="flex justify-between py-1.5"><span className="text-stone-500">Discounts Applied</span><b className="text-[#16845B]">-{formatLKR(live.discounts)}</b></div>
            <div className="flex justify-between py-1.5"><span className="text-stone-500">Return Note Deductions</span><b className="text-[#C83C3C]">-{formatLKR(live.returnVal)}</b></div>
            <div className="flex justify-between py-2 font-extrabold text-base"><span>Net Sales Revenue</span><span>{formatLKR(live.netSales)}</span></div>
            <div className="flex justify-between py-1.5"><span className="text-stone-500">Credit Sales (Unpaid)</span><b>{formatLKR(live.creditSales)}</b></div>
            <div className="flex justify-between py-1.5"><span className="text-stone-500">Return Prod. Cost Loss</span><b className="text-[#C83C3C]">{formatLKR(live.returnCostLoss)}</b></div>
            <div className="flex justify-between py-2 font-extrabold text-[#16845B] text-base"><span>Expected Cash to Hand Over</span><span>{formatLKR(live.expectedCash)}</span></div>
          </div>

          {!live.alreadySettled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="block">
                <span className="font-semibold text-stone-500">Actual Cash Handed Over (LKR)</span>
                <input
                  type="number"
                  value={actualCash}
                  placeholder={String(live.expectedCash)}
                  onChange={(e) => setActualCash(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-extrabold dark:bg-white/5 dark:border-white/15"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-stone-500">Stock Returned to Bakery (Qty)</span>
                <input
                  type="number"
                  value={returnedToBakery}
                  placeholder={String(live.vanStockQty)}
                  onChange={(e) => setReturnedToBakery(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-extrabold dark:bg-white/5 dark:border-white/15"
                />
              </label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Settlement notes..." className="sm:col-span-2 rounded-xl border border-stone-300 px-3 py-2 dark:bg-white/5 dark:border-white/15" />
              <div className="sm:col-span-2 flex items-center justify-between rounded-xl bg-[#F8F4ED] p-3 font-bold dark:bg-white/5">
                <span className="flex items-center gap-1.5">
                  {cashDiff !== 0 && <AlertTriangle className="h-4 w-4 text-[#C89545]" />}
                  Cash Difference (Actual − Expected)
                </span>
                <span className={cashDiff < 0 ? 'text-[#C83C3C]' : cashDiff > 0 ? 'text-[#16845B]' : ''}>
                  {formatLKR(cashDiff)}
                </span>
              </div>
              <button
                onClick={handleSettle}
                className="sm:col-span-2 rounded-xl bg-[#4A2C20] py-3 text-sm font-extrabold text-white hover:bg-[#341E15]"
              >
                Complete Daily Settlement & Print
              </button>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3">
          <h4 className="font-extrabold text-[#4A2C20] dark:text-white">Completed Settlements</h4>
          <div className="space-y-2 max-h-[540px] overflow-y-auto">
            {state.settlements.slice(0, 15).map((s) => {
              const dist = state.distributors.find((d) => d.id === s.distributorId);
              return (
                <div key={s.id} className="flex items-center justify-between rounded-xl bg-[#F8F4ED]/70 p-2.5 text-xs dark:bg-white/5">
                  <div>
                    <div className="font-bold">{s.settlementNo} • {dist?.name.split(' ')[0]}</div>
                    <div className="text-[10px] text-stone-500">{s.date} • Net: {formatLKR(s.netSalesRevenue)}</div>
                  </div>
                  <button onClick={() => openPrint({ type: 'settlement', data: s })} className="rounded-lg p-1.5 text-[#4A2C20] hover:bg-white dark:text-[#DFB66E]">
                    <Printer className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
