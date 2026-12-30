import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  TrendingUp,
  Factory,
  Receipt,
  RotateCcw,
  Tag,
  Wallet,
  BadgeDollarSign,
  ArrowUpRight,
  Truck,
  CalendarDays,
  PackagePlus,
  Boxes,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Link } from 'react-router-dom';
import { useERP } from '../context/ERPContext';
import { getT } from '../i18n/translations';
import { aggregateAccounting, formatLKR, roundCurrency } from '../utils/accounting';
import { ProductImage } from '../components/ui/ProductImage';
import { SetupGuide } from '../components/ui/SetupGuide';
import { getTodayColombo } from '../services/erpService';

export const DashboardPage: React.FC = () => {
  const { state } = useERP();
  const t = getT(state.settings.language);
  const [range, setRange] = useState<'today' | '7d' | '30d'>('30d');
  const today = getTodayColombo();
  const reducedMotion = useReducedMotion();
  const si = state.settings.language === 'si';
  const todayLabel = new Intl.DateTimeFormat(si ? 'si-LK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' }).format(new Date(today + 'T12:00:00+05:30'));

  const filteredData = useMemo(() => {
    const cutoff = new Date(Date.parse(today + 'T00:00:00Z') - (range === 'today' ? 0 : range === '7d' ? 6 : 29) * 86400000).toISOString().slice(0, 10);

    const invs = state.deliveries.filter((d) => d.date >= cutoff && d.date <= today);
    const rets = state.returns.filter((r) => r.date >= cutoff && r.date <= today);
    const prods = state.productions.filter((p) => p.date >= cutoff && p.date <= today);
    const todayProds = state.productions.filter((p) => p.date === today);

    const acc = aggregateAccounting(invs, rets);
    const todayProdCost = roundCurrency(todayProds.reduce((s, p) => s + p.totalCost, 0));
    const totalProdCost = roundCurrency(prods.reduce((s, p) => s + p.totalCost, 0));
    const outstanding = roundCurrency(state.shops.reduce((s, sh) => s + sh.outstandingBalance, 0));
    const returnRate = acc.distributedQuantity > 0 ? (acc.returnedQuantity / acc.distributedQuantity) * 100 : 0;

    return { invs, rets, acc, todayProdCost, totalProdCost, outstanding, returnRate };
  }, [state, range, today]);

  // Daily trend chart (last 14 days)
  const dailyTrend = useMemo(() => {
    const map = new Map<string, { date: string; netSales: number; profit: number; returnLoss: number }>();
    const recentDates = Array.from(new Set(state.deliveries.map((d) => d.date)))
      .sort()
      .slice(-14);

    for (const dt of recentDates) {
      const invs = state.deliveries.filter((d) => d.date === dt);
      const rets = state.returns.filter((r) => r.date === dt);
      const acc = aggregateAccounting(invs, rets);
      map.set(dt, {
        date: dt.slice(5),
        netSales: acc.netSalesRevenue,
        profit: acc.actualNetProfit,
        returnLoss: acc.writeOffReturnCostLoss,
      });
    }
    return Array.from(map.values());
  }, [state.deliveries, state.returns]);

  // Distributor comparison
  const distPerf = useMemo(() => {
    return state.distributors.map((d) => {
      const invs = filteredData.invs.filter((x) => x.distributorId === d.id);
      const rets = filteredData.rets.filter((x) => x.distributorId === d.id);
      const acc = aggregateAccounting(invs, rets);
      return {
        name: d.name.split(' ')[0],
        fullName: d.name,
        netSales: acc.netSalesRevenue,
        profit: acc.actualNetProfit,
        returnLoss: acc.writeOffReturnCostLoss,
        invoices: invs.length,
      };
    });
  }, [state.distributors, filteredData]);

  // Best-selling products
  const topProducts = useMemo(() => {
    const totals = new Map<string, { name: string; qty: number; revenue: number; image: string }>();
    for (const inv of filteredData.invs) {
      for (const l of inv.lines) {
        const sold = Math.max(0, l.quantity - l.returnedQty);
        const existing = totals.get(l.productId);
        const prod = state.products.find((p) => p.id === l.productId);
        const rev = sold * l.effectiveUnitPrice;
        if (existing) {
          existing.qty += sold;
          existing.revenue += rev;
        } else {
          totals.set(l.productId, {
            name: l.productName,
            qty: sold,
            revenue: rev,
            image: prod?.image || '',
          });
        }
      }
    }
    return Array.from(totals.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredData.invs, state.products]);

  const kpis = [
    { label: t.kpi.productionCost, value: formatLKR(filteredData.todayProdCost), sub: 'Today manual cost', icon: Factory, color: 'text-[#4A2C20] bg-[#4A2C20]/10 dark:text-[#DFB66E]' },
    { label: t.kpi.grossDist, value: formatLKR(filteredData.acc.grossDistribution), sub: `${filteredData.acc.distributedQuantity} units`, icon: Truck, color: 'text-[#8C621F] bg-[#C89545]/15' },
    { label: t.kpi.netSales, value: formatLKR(filteredData.acc.netSalesRevenue), sub: `${filteredData.acc.soldQuantity} sold units`, icon: Receipt, color: 'text-[#16845B] bg-[#16845B]/10' },
    { label: t.kpi.salesProfit, value: formatLKR(filteredData.acc.salesProfitBeforeReturnLoss), sub: 'Before return loss', icon: TrendingUp, color: 'text-[#16845B] bg-[#16845B]/10' },
    { label: t.kpi.returnCost, value: formatLKR(filteredData.acc.writeOffReturnCostLoss), sub: `${filteredData.returnRate.toFixed(1)}% return rate`, icon: RotateCcw, color: 'text-[#C83C3C] bg-[#C83C3C]/10' },
    { label: t.kpi.actualProfit, value: formatLKR(filteredData.acc.actualNetProfit), sub: 'After return write-offs', icon: BadgeDollarSign, color: 'text-white bg-[#16845B]', highlight: true },
    { label: t.kpi.discounts, value: formatLKR(filteredData.acc.totalDiscounts), sub: 'Applied product promos', icon: Tag, color: 'text-[#8C621F] bg-[#C89545]/15' },
    { label: t.kpi.outstanding, value: formatLKR(filteredData.outstanding), sub: 'Total shop credit due', icon: Wallet, color: 'text-[#C83C3C] bg-[#C83C3C]/10' },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace overview and operational shortcuts */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-500 dark:text-stone-400"><CalendarDays className="h-3.5 w-3.5"/> {todayLabel}</div>
          <h2 className="mt-1.5 text-2xl sm:text-[32px] leading-tight font-extrabold tracking-tight text-[#38271d] dark:text-[#f7f1e9]">{si ? 'ව්‍යාපාර දළ විශ්ලේෂණය' : 'Business overview'}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div aria-label="Dashboard date range" className="inline-flex rounded-[14px] border border-[#e6ded1] bg-white p-1 dark:border-white/10 dark:bg-[#241d1a]">
            {(['today', '7d', '30d'] as const).map(r => (
              <button key={r} onClick={() => setRange(r)} aria-pressed={range === r}
                className={`rounded-[10px] px-3.5 py-2 text-xs font-bold ${range === r ? 'bg-[#4A2C20] text-white shadow-sm' : 'text-stone-600 dark:text-stone-300 hover:bg-[#F8F4ED] dark:hover:bg-white/10'}`}>
                {r === 'today' ? (si ? 'අද' : 'Today') : r === '7d' ? (si ? 'දින 7' : '7 Days') : (si ? 'දින 30' : '30 Days')}
              </button>
            ))}
          </div>
        </div>
      </div>
      <SetupGuide />
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: .38, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[25px] bg-[#39251c] text-white ring-1 ring-[#4A2C20]/10 shadow-card"
      >
        <img src="/assets/bakery/bakery-interior.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[center_60%] opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#281a13] via-[#39251c]/95 to-[#39251c]/30" />
        <div className="relative flex flex-col gap-4 p-5 sm:px-8 sm:py-7 md:flex-row md:items-end md:justify-between">
          <div className="max-w-md">
            <div className="text-[11px] font-bold uppercase tracking-[.16em] text-[#e9bb75]">{t.brandName}</div>
            <h3 className="mt-2 text-[24px] sm:text-[30px] font-extrabold tracking-tight leading-[1.2]">{si ? 'දෛනික බේකරි මෙහෙයුම්' : 'Your bakery, in sync.'}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#f0e1d1]">{si ? 'නිෂ්පාදන, බෙදාහැරීම් සහ ගිණුම් එකම තැනක.' : 'Manage production, follow every delivery and reconcile your daily accounts.'}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/billing" className="inline-flex items-center gap-2 rounded-xl bg-[#e9b96c] px-4 py-2.5 text-xs font-extrabold text-[#2c1d13] shadow-md hover:bg-[#f6d39e]">
                <Receipt className="h-4 w-4"/> {si ? 'බිල්පත්' : 'New invoice'} <ArrowUpRight className="h-3.5 w-3.5"/>
              </Link>
              <Link to="/production" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 backdrop-blur-sm">
                <Factory className="h-4 w-4"/> {si ? 'නිෂ්පාදන' : 'Production'}
              </Link>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:justify-end">
            <Link to="/loading" className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/35 px-3 py-2 text-xs font-semibold hover:bg-black/55 backdrop-blur-md"><PackagePlus className="h-4 w-4"/> {t.nav.loading} <ArrowRight className="h-3.5 w-3.5"/></Link>
            <Link to="/inventory" className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/35 px-3 py-2 text-xs font-semibold hover:bg-black/55 backdrop-blur-md"><Boxes className="h-4 w-4"/> {t.nav.inventory} <ArrowRight className="h-3.5 w-3.5"/></Link>
          </div>
        </div>
      </motion.div>

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-extrabold tracking-tight text-[#4A2C20] dark:text-white">{si ? 'මූල්‍ය සාරාංශය' : 'Financial snapshot'}</h3>
        <span className="text-xs text-stone-500 dark:text-stone-400">{si ? 'රුපියල්' : 'All values in LKR'}</span>
      </div>
      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reducedMotion ? 0 : idx * 0.035, duration: 0.3 }}
              className={`dashboard-kpi rounded-2xl p-3 sm:p-4 shadow-card border transition hover:shadow-elevated min-w-0 ${
                k.highlight
                  ? 'bg-gradient-to-br from-[#315747] to-[#173c2c] border-[#315747] text-white'
                  : 'bg-white dark:bg-[#241D1A] border-[#4A2C20]/8 dark:border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className={`text-xs font-semibold ${k.highlight ? 'text-[#DFB66E]' : 'text-stone-500 dark:text-stone-400'}`}>
                    {k.label}
                  </div>
                  <div className="kpi-value mt-1.5 text-[16px] sm:text-[22px] font-extrabold tracking-tight tabular-nums break-words">
                    {k.value}
                  </div>
                </div>
                <div className={`kpi-icon rounded-xl p-2 sm:p-2.5 shrink-0 ${k.color}`}>
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <div className={`mt-2 text-[11px] font-medium ${k.highlight ? 'text-white/85' : 'text-stone-500 dark:text-stone-400'}`}>
                {k.sub}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      {state.deliveries.length > 0 && <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-[#4A2C20]/8 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-[#4A2C20] dark:text-white">
                Sales & profit trend
              </h3>
              <p className="text-xs text-stone-500">Last 14 available days · Net sales and profit after return write-offs</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrend}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C89545" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C89545" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16845B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#16845B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(74,44,32,0.08)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis width={56} tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toLocaleString()}k`} />
                <Tooltip formatter={(val: number) => formatLKR(val)} />
                <Legend />
                <Area isAnimationActive={!reducedMotion} type="monotone" dataKey="netSales" name="Net Sales" stroke="#C89545" strokeWidth={2.5} fill="url(#salesGrad)" />
                <Area isAnimationActive={!reducedMotion} type="monotone" dataKey="profit" name="Actual Profit" stroke="#16845B" strokeWidth={2.5} fill="url(#profitGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#4A2C20]/8 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
          <h3 className="text-base font-extrabold text-[#4A2C20] dark:text-white">
            Distributor Performance
          </h3>
          <p className="mb-4 text-xs text-stone-500">Net sales vs. actual profit by van</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distPerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(74,44,32,0.08)" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis width={46} tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toLocaleString()}k`} />
                <Tooltip formatter={(val: number) => formatLKR(val)} />
                <Bar isAnimationActive={!reducedMotion} dataKey="netSales" name="Net Sales" fill="#4A2C20" radius={[6, 6, 0, 0]} />
                <Bar isAnimationActive={!reducedMotion} dataKey="profit" name="Actual Profit" fill="#C89545" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-2 border-t border-stone-100 pt-3 dark:border-white/10">
            {distPerf.map((d) => (
              <div key={d.fullName} className="flex items-center justify-between text-xs">
                <span className="font-semibold">{d.fullName} ({d.invoices} inv)</span>
                <span className="font-bold text-[#16845B]">{formatLKR(d.profit)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>}

      {/* Bottom Row: Best-Selling Products & Recent Transactions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#4A2C20]/8 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#4A2C20] dark:text-white">Best-Selling Products</h3>
            <Link to="/products" className="text-xs font-bold text-[#C89545] hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {topProducts.length === 0 && <p className="py-6 text-center text-sm text-stone-500">{si ? 'තවම විකුණුම් නැත.' : 'No sales yet.'}</p>}
            {topProducts.map((p, i) => (
              <div key={p.name} className="flex items-center gap-3 rounded-xl bg-[#F8F4ED]/65 p-2.5 dark:bg-white/5">
                <span className="w-5 text-center text-xs font-extrabold text-[#C89545]">#{i + 1}</span>
                <ProductImage src={p.image} alt={p.name} className="h-11 w-11 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{p.name}</div>
                  <div className="text-xs text-stone-500">{p.qty.toLocaleString()} units sold</div>
                </div>
                <div className="text-right text-sm font-extrabold text-[#4A2C20] dark:text-[#DFB66E]">
                  {formatLKR(p.revenue)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#4A2C20]/8 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#4A2C20] dark:text-white">Recent Delivery Invoices</h3>
            <Link to="/billing" className="text-xs font-bold text-[#C89545] hover:underline">New invoice</Link>
          </div>
          <div tabIndex={0} role="region" aria-label="Scrollable data table" className="table-scroll overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 dark:border-white/10">
                  <th className="py-2">Invoice</th>
                  <th className="py-2">Shop</th>
                  <th className="py-2 text-right">Net Payable</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                {state.deliveries.length === 0 && (
                  <tr><td colSpan={4} className="py-6 text-center text-sm text-stone-500">{si ? 'තවම බිල්පත් නැත.' : 'No invoices yet.'}</td></tr>
                )}
                {state.deliveries.slice(0, 6).map((inv) => {
                  const shop = state.shops.find((s) => s.id === inv.shopId);
                  return (
                    <tr key={inv.id} className="hover:bg-[#F8F4ED]/50 dark:hover:bg-white/5">
                      <td className="py-2.5 font-bold">{inv.invoiceNo}</td>
                      <td className="py-2.5 truncate max-w-[140px]">{shop?.name || inv.shopId}</td>
                      <td className="py-2.5 text-right font-semibold">{formatLKR(inv.netPayable)}</td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            inv.balanceDue === 0
                              ? 'bg-[#16845B]/15 text-[#16845B]'
                              : 'bg-[#C89545]/20 text-[#8C621F] dark:text-[#DFB66E]'
                          }`}
                        >
                          {inv.balanceDue === 0 ? 'Paid' : `Due ${formatLKR(inv.balanceDue)}`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
