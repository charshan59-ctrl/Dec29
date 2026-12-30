import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Printer, Plus } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { aggregateAccounting, formatLKR, roundCurrency } from '../utils/accounting';
import { downloadCSV, getTodayColombo } from '../services/erpService';

const REPORTS = [
  'Sales Report',
  'Purchase Report',
  'Day Book',
  'Profit and Loss Report',
  'All Transactions Report',
  'Stock Summary Report',
  'Item-wise Profit and Loss',
  'Distributor Performance',
  'Shop-wise Sales',
  'Return Cost Report',
  'Return Note Report',
  'Special Discount Report',
  'Outstanding Payments',
  'Daily Settlement Report',
  'Production Report',
] as const;

type ReportName = (typeof REPORTS)[number];

export const ReportsPage: React.FC = () => {
  const { state, recordPurchase, openPrint } = useERP();
  const [active, setActive] = useState<ReportName>('Profit and Loss Report');
  const [fromDate, setFromDate] = useState(getTodayColombo().slice(0, 8) + '01');
  const [toDate, setToDate] = useState(getTodayColombo());
  const [distFilter, setDistFilter] = useState('all');

  // Purchase entry state
  const [purSupplier, setPurSupplier] = useState('');
  const [purDesc, setPurDesc] = useState('');
  const [purCat, setPurCat] = useState('Raw Materials');
  const [purAmt, setPurAmt] = useState(0);

  const filtered = useMemo(() => {
    const invs = state.deliveries.filter(
      (d) => d.date >= fromDate && d.date <= toDate && (distFilter === 'all' || d.distributorId === distFilter)
    );
    const rets = state.returns.filter(
      (r) => r.date >= fromDate && r.date <= toDate && (distFilter === 'all' || r.distributorId === distFilter)
    );
    const prods = state.productions.filter((p) => p.date >= fromDate && p.date <= toDate);
    const purs = state.purchases.filter((p) => p.date >= fromDate && p.date <= toDate);
    const acc = aggregateAccounting(invs, rets);
    return { invs, rets, prods, purs, acc };
  }, [state, fromDate, toDate, distFilter]);

  const handleExport = () => {
    if (active === 'Sales Report' || active === 'All Transactions Report') {
      downloadCSV(
        `dilan-bake-house-${active.toLowerCase().replace(/\s+/g, '-')}.csv`,
        ['Invoice #', 'Date', 'Shop', 'Gross', 'Discount', 'Return Ded.', 'Net Payable', 'Paid', 'Due'],
        filtered.invs.map((i) => [
          i.invoiceNo,
          i.date,
          state.shops.find((s) => s.id === i.shopId)?.name || i.shopId,
          i.grossTotal,
          i.totalDiscount,
          i.returnDeduction,
          i.netPayable,
          i.amountPaid,
          i.balanceDue,
        ])
      );
    } else if (active === 'Return Cost Report' || active === 'Return Note Report') {
      downloadCSV(
        'dilan-bake-house-return-cost-report.csv',
        ['Return #', 'Invoice #', 'Date', 'Customer Adjustment', 'Prod Cost Returned', 'Write-Off Loss'],
        filtered.rets.map((r) => [
          r.returnNo, r.invoiceNo, r.date, r.totalCustomerAdjustment, r.totalProductionCostReturned, r.totalWriteOffLoss,
        ])
      );
    } else if (active === 'Purchase Report') {
      downloadCSV(
        'dilan-bake-house-purchases.csv',
        ['Purchase #', 'Date', 'Supplier', 'Category', 'Description', 'Amount'],
        filtered.purs.map((p) => [p.purchaseNo, p.date, p.supplier, p.category, p.description, p.amount])
      );
    } else {
      downloadCSV(
        `dilan-bake-house-pnl.csv`,
        ['Metric', 'Amount (LKR)'],
        [
          ['Gross Distribution Value', filtered.acc.grossDistribution],
          ['Special Discounts', -filtered.acc.totalDiscounts],
          ['Return Note Deductions', -filtered.acc.returnDeduction],
          ['Net Sales Revenue', filtered.acc.netSalesRevenue],
          ['Production Cost of Sold Items', -filtered.acc.productionCostOfSold],
          ['Sales Profit Before Return Loss', filtered.acc.salesProfitBeforeReturnLoss],
          ['Return Production Cost Write-Off Loss', -filtered.acc.writeOffReturnCostLoss],
          ['Actual Net Profit', filtered.acc.actualNetProfit],
        ]
      );
    }
  };

  const handlePrintPnL = () => {
    openPrint({
      type: 'pnl',
      title: 'Profit & Loss Statement',
      subtitle: `Period: ${fromDate} to ${toDate}`,
      rows: [
        { label: 'Gross Distribution Value', value: formatLKR(filtered.acc.grossDistribution) },
        { label: 'Less: Special Product Discounts', value: `-${formatLKR(filtered.acc.totalDiscounts)}`, danger: true },
        { label: 'Less: Return Note Deductions (Eff. Price)', value: `-${formatLKR(filtered.acc.returnDeduction)}`, danger: true },
        { label: 'Net Sales Revenue', value: formatLKR(filtered.acc.netSalesRevenue), highlight: true },
        { label: 'Less: Production Cost of Sold Items', value: `-${formatLKR(filtered.acc.productionCostOfSold)}` },
        { label: 'Sales Profit Before Return Loss', value: formatLKR(filtered.acc.salesProfitBeforeReturnLoss), success: true },
        { label: 'Less: Write-Off Return Cost Loss (Manual Cost)', value: `-${formatLKR(filtered.acc.writeOffReturnCostLoss)}`, danger: true },
        { label: 'Actual Net Profit', value: formatLKR(filtered.acc.actualNetProfit), highlight: true, success: true },
      ],
    });
  };

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purSupplier.trim() || purAmt <= 0) return;
    recordPurchase({
      date: getTodayColombo(),
      supplier: purSupplier.trim(),
      category: purCat,
      description: purDesc.trim() || purCat,
      amount: purAmt,
      paymentMethod: 'cash',
    });
    setPurSupplier('');
    setPurDesc('');
    setPurAmt(0);
  };

  return (
    <div className="space-y-5">
      {/* Filters & Report Picker */}
      <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
            <BarChart3 className="h-5 w-5 text-[#C89545]" />
            15 Business & Accounting Reports
          </div>
          <div className="flex flex-wrap gap-2">
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-lg border px-2.5 py-1.5 text-xs dark:bg-white/5 dark:border-white/10" />
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-lg border px-2.5 py-1.5 text-xs dark:bg-white/5 dark:border-white/10" />
            <select value={distFilter} onChange={(e) => setDistFilter(e.target.value)} className="rounded-lg border px-2.5 py-1.5 text-xs dark:bg-[#2E2521] dark:border-white/10">
              <option value="all">All Distributors</option>
              {state.distributors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <button onClick={handleExport} className="flex items-center gap-1 rounded-lg bg-[#16845B] px-3 py-1.5 text-xs font-bold text-white">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button onClick={handlePrintPnL} className="flex items-center gap-1 rounded-lg bg-[#4A2C20] px-3 py-1.5 text-xs font-bold text-white">
              <Printer className="h-3.5 w-3.5" /> Print P&L
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {REPORTS.map((r) => (
            <button
              key={r}
              onClick={() => setActive(r)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                active === r ? 'bg-[#C89545] text-white' : 'bg-[#F8F4ED] text-[#4A2C20] hover:bg-[#EDE5D8] dark:bg-white/10 dark:text-stone-200'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Report Body */}
      <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
        <h3 className="mb-4 text-lg font-extrabold text-[#4A2C20] dark:text-white">{active}</h3>

        {active === 'Profit and Loss Report' && (
          <div className="max-w-2xl space-y-2 divide-y divide-stone-100 text-sm dark:divide-white/5">
            <div className="flex justify-between py-2"><span>Gross Distribution Value</span><b>{formatLKR(filtered.acc.grossDistribution)}</b></div>
            <div className="flex justify-between py-2 text-[#16845B]"><span>Less: Special Product Discounts</span><b>-{formatLKR(filtered.acc.totalDiscounts)}</b></div>
            <div className="flex justify-between py-2 text-[#C83C3C]"><span>Less: Return Note Deductions (Eff. Selling Price)</span><b>-{formatLKR(filtered.acc.returnDeduction)}</b></div>
            <div className="flex justify-between py-2.5 text-base font-extrabold"><span>Net Sales Revenue ({filtered.acc.soldQuantity} sold units)</span><span>{formatLKR(filtered.acc.netSalesRevenue)}</span></div>
            <div className="flex justify-between py-2"><span>Less: Production Cost of Sold Items (Manual Cost)</span><b>-{formatLKR(filtered.acc.productionCostOfSold)}</b></div>
            <div className="flex justify-between py-2 font-bold text-[#16845B]"><span>Sales Profit Before Return Losses</span><span>{formatLKR(filtered.acc.salesProfitBeforeReturnLoss)}</span></div>
            <div className="flex justify-between py-2 text-[#C83C3C]"><span>Less: Returned Product Write-Off Loss (Prod. Cost Only)</span><b>-{formatLKR(filtered.acc.writeOffReturnCostLoss)}</b></div>
            <div className="flex justify-between py-3 text-xl font-extrabold text-[#4A2C20] dark:text-[#DFB66E] bg-[#F8F4ED] dark:bg-white/5 rounded-xl px-4 mt-2">
              <span>Actual Net Profit</span>
              <span>{formatLKR(filtered.acc.actualNetProfit)}</span>
            </div>
            <p className="pt-3 text-[11px] text-stone-500">
              Note: Raw-material purchases recorded in the Purchase Report ({formatLKR(roundCurrency(filtered.purs.reduce((s, p) => s + p.amount, 0)))}) are tracked separately and NOT subtracted again here to prevent double-counting against manual product production costs.
            </p>
          </div>
        )}

        {active === 'Purchase Report' && (
          <div className="space-y-4">
            <form onSubmit={handleAddPurchase} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2 rounded-xl bg-[#F8F4ED] p-3 text-xs dark:bg-white/5">
              <input required placeholder="Supplier" value={purSupplier} onChange={(e) => setPurSupplier(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:bg-black/20 dark:border-white/10" />
              <select value={purCat} onChange={(e) => setPurCat(e.target.value)} className="rounded-lg border px-2 py-1.5 dark:bg-[#2E2521] dark:border-white/10">
                <option>Raw Materials</option><option>Utilities & Fuel</option><option>Packaging</option><option>Transport Fuel</option><option>Other</option>
              </select>
              <input placeholder="Description" value={purDesc} onChange={(e) => setPurDesc(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:bg-black/20 dark:border-white/10" />
              <input required type="number" min={1} placeholder="Amount LKR" value={purAmt || ''} onChange={(e) => setPurAmt(Number(e.target.value))} className="rounded-lg border px-2.5 py-1.5 font-bold dark:bg-black/20 dark:border-white/10" />
              <button type="submit" className="flex items-center justify-center gap-1 rounded-lg bg-[#4A2C20] px-3 py-1.5 font-bold text-white"><Plus className="h-3.5 w-3.5" /> Add</button>
            </form>
            <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead><tr className="border-b text-stone-500"><th className="py-2">Ref</th><th className="py-2">Date</th><th className="py-2">Supplier</th><th className="py-2">Category</th><th className="py-2">Description</th><th className="py-2 text-right">Amount</th></tr></thead>
                <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                  {filtered.purs.map((p) => (
                    <tr key={p.id}><td className="py-2 font-mono">{p.purchaseNo}</td><td className="py-2">{p.date}</td><td className="py-2 font-bold">{p.supplier}</td><td className="py-2">{p.category}</td><td className="py-2">{p.description}</td><td className="py-2 text-right font-extrabold">{formatLKR(p.amount)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(active === 'Return Cost Report' || active === 'Return Note Report') && (
          <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b text-stone-500"><th className="py-2">Return #</th><th className="py-2">Invoice</th><th className="py-2">Date</th><th className="py-2 text-right">Customer Ded.</th><th className="py-2 text-right">Prod Cost Value</th><th className="py-2 text-right">Write-Off Loss</th></tr></thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                {filtered.rets.slice(0, 40).map((r) => (
                  <tr key={r.id}><td className="py-2 font-mono font-bold">{r.returnNo}</td><td className="py-2">{r.invoiceNo}</td><td className="py-2">{r.date}</td><td className="py-2 text-right">{formatLKR(r.totalCustomerAdjustment)}</td><td className="py-2 text-right">{formatLKR(r.totalProductionCostReturned)}</td><td className="py-2 text-right font-extrabold text-[#C83C3C]">{formatLKR(r.totalWriteOffLoss)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {active === 'Outstanding Payments' && (
          <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b text-stone-500"><th className="py-2">Shop</th><th className="py-2">Distributor</th><th className="py-2">Phone</th><th className="py-2 text-right">Credit Limit</th><th className="py-2 text-right">Outstanding</th></tr></thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                {state.shops.filter((s) => s.outstandingBalance > 0).sort((a, b) => b.outstandingBalance - a.outstandingBalance).map((s) => (
                  <tr key={s.id}><td className="py-2 font-bold">{s.name}</td><td className="py-2">{state.distributors.find((d) => d.id === s.distributorId)?.name}</td><td className="py-2">{s.phone}</td><td className="py-2 text-right">{formatLKR(s.creditLimit)}</td><td className="py-2 text-right font-extrabold text-[#C83C3C]">{formatLKR(s.outstandingBalance)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {active !== 'Profit and Loss Report' &&
          active !== 'Purchase Report' &&
          active !== 'Return Cost Report' &&
          active !== 'Return Note Report' &&
          active !== 'Outstanding Payments' && (
            <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-stone-500">
                    <th className="py-2">Ref / Date</th>
                    <th className="py-2">Entity</th>
                    <th className="py-2 text-right">Gross</th>
                    <th className="py-2 text-right">Discounts</th>
                    <th className="py-2 text-right">Returns</th>
                    <th className="py-2 text-right">Net Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                  {filtered.invs.slice(0, 40).map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-2 font-bold">{inv.invoiceNo} <span className="font-normal text-stone-400">• {inv.date}</span></td>
                      <td className="py-2">{state.shops.find((s) => s.id === inv.shopId)?.name}</td>
                      <td className="py-2 text-right">{formatLKR(inv.grossTotal)}</td>
                      <td className="py-2 text-right text-[#16845B]">-{formatLKR(inv.totalDiscount)}</td>
                      <td className="py-2 text-right text-[#C83C3C]">-{formatLKR(inv.returnDeduction)}</td>
                      <td className="py-2 text-right font-extrabold">{formatLKR(inv.netPayable)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  );
};
