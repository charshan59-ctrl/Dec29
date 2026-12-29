import React, { useState } from 'react';
import { Wallet, Printer } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { formatLKR } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';

export const PaymentsPage: React.FC = () => {
  const { state, recordPayment, openPrint, notify } = useERP();
  const [shopId, setShopId] = useState(state.shops.find((s) => s.outstandingBalance > 0)?.id || state.shops[0]?.id || '');
  const [invoiceId, setInvoiceId] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [method, setMethod] = useState<'cash' | 'bank_transfer'>('cash');
  const [reference, setReference] = useState('');
  const [date, setDate] = useState(getTodayColombo());

  const shop = state.shops.find((s) => s.id === shopId);
  const unpaidInvoices = state.deliveries.filter((d) => d.shopId === shopId && d.balanceDue > 0);

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordPayment({ shopId, invoiceId: invoiceId || undefined, amount, method, date, reference });
    if (!res.ok) {
      notify(res.error || 'Payment failed', 'error');
      return;
    }
    setAmount(0);
    setReference('');
    setInvoiceId('');
    if (res.receipt) openPrint({ type: 'receipt', data: res.receipt });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <form onSubmit={handlePay} className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3">
        <div className="flex items-center gap-2 text-[#4A2C20] dark:text-[#DFB66E]">
          <Wallet className="h-5 w-5" />
          <h3 className="text-base font-extrabold">Collect Payment</h3>
        </div>
        <label className="block text-xs">
          <span className="font-semibold text-stone-500">Shop</span>
          <select value={shopId} onChange={(e) => { setShopId(e.target.value); setInvoiceId(''); }} className="mt-1 w-full rounded-xl border px-3 py-2 dark:bg-[#2E2521] dark:border-white/10">
            {state.shops.map((s) => (
              <option key={s.id} value={s.id}>{s.name} — Due: {formatLKR(s.outstandingBalance)}</option>
            ))}
          </select>
        </label>
        <div className="rounded-xl bg-[#F8F4ED] p-3 text-xs flex justify-between dark:bg-white/5">
          <span>Current Shop Balance</span>
          <b className="text-[#C83C3C]">{formatLKR(shop?.outstandingBalance || 0)}</b>
        </div>
        <label className="block text-xs">
          <span className="font-semibold text-stone-500">Optional Linked Invoice</span>
          <select value={invoiceId} onChange={(e) => {
            const id = e.target.value;
            setInvoiceId(id);
            const inv = unpaidInvoices.find((i) => i.id === id);
            if (inv) setAmount(inv.balanceDue);
          }} className="mt-1 w-full rounded-xl border px-3 py-2 dark:bg-[#2E2521] dark:border-white/10">
            <option value="">General Outstanding Balance</option>
            {unpaidInvoices.map((i) => (
              <option key={i.id} value={i.id}>{i.invoiceNo} (Due {formatLKR(i.balanceDue)})</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="block">
            <span className="font-semibold text-stone-500">Amount (LKR)</span>
            <input required type="number" min={1} value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 font-bold dark:bg-white/5 dark:border-white/10" />
          </label>
          <label className="block">
            <span className="font-semibold text-stone-500">Method</span>
            <select value={method} onChange={(e) => setMethod(e.target.value as 'cash' | 'bank_transfer')} className="mt-1 w-full rounded-xl border px-2 py-2 dark:bg-[#2E2521] dark:border-white/10">
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </label>
        </div>
        <input value={date} type="date" onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs dark:bg-white/5 dark:border-white/10" />
        <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Bank ref / notes (optional)" className="w-full rounded-xl border px-3 py-2 text-xs dark:bg-white/5 dark:border-white/10" />
        <button type="submit" className="w-full rounded-xl bg-[#4A2C20] py-2.5 text-sm font-bold text-white hover:bg-[#341E15]">
          Record Payment & Print Receipt
        </button>
      </form>

      <div className="lg:col-span-2 rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
        <h3 className="mb-3 text-base font-extrabold text-[#4A2C20] dark:text-white">Payment History</h3>
        <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-white/10">
                <th className="py-2">Receipt #</th>
                <th className="py-2">Date</th>
                <th className="py-2">Shop</th>
                <th className="py-2">Method</th>
                <th className="py-2 text-right">Amount</th>
                <th className="py-2 text-right">Print</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-white/5">
              {state.payments.slice(0, 25).map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 font-mono font-bold">{p.receiptNo}</td>
                  <td className="py-2.5">{p.date}</td>
                  <td className="py-2.5 font-semibold">{state.shops.find((s) => s.id === p.shopId)?.name}</td>
                  <td className="py-2.5 uppercase text-[10px] font-bold">{p.method.replace('_', ' ')}</td>
                  <td className="py-2.5 text-right font-extrabold text-[#16845B]">{formatLKR(p.amount)}</td>
                  <td className="py-2.5 text-right">
                    <button onClick={() => openPrint({ type: 'receipt', data: p })} className="rounded-lg p-1 text-[#4A2C20] hover:bg-[#F8F4ED] dark:text-[#DFB66E]">
                      <Printer className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
