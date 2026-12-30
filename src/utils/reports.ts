import type { DeliveryInvoice, ERPState, ReturnNote } from '../types/erp';
import { aggregateAccounting, formatLKR, roundCurrency } from './accounting';

export interface ReportTable {
  columns: { label: string; type?: 'money' | 'number' }[];
  rows: (string | number)[][];
  total?: (string | number)[];
}

export interface ReportFilter { from: string; to: string; distributorId: string }

const sum = (xs: number[]) => roundCurrency(xs.reduce((a, b) => a + b, 0));
const qtyOf = (lines: { quantity: number }[]) => lines.reduce((a, l) => a + l.quantity, 0);

export function formatCell(value: string | number, type?: 'money' | 'number'): string {
  if (typeof value === 'string') return value;
  return type === 'money' ? formatLKR(value) : value.toLocaleString('en-LK');
}

/** Table behind every report except Profit and Loss. Used for the screen and the CSV alike. */
export function buildReport(name: string, state: ERPState, f: ReportFilter): ReportTable {
  const inDates = (x: { date: string }) => x.date >= f.from && x.date <= f.to;
  const inScope = (x: { date: string; distributorId?: string }) =>
    inDates(x) && (f.distributorId === 'all' || x.distributorId === f.distributorId);
  const invoices = state.deliveries.filter(inScope);
  const returns = state.returns.filter(inScope);
  const payments = state.payments.filter(inScope);
  const settlements = state.settlements.filter(inScope);
  const loadings = state.stockLoadings.filter(inScope);
  // Bakery-level records belong to no distributor.
  const productions = f.distributorId === 'all' ? state.productions.filter(inDates) : [];
  const purchases = f.distributorId === 'all' ? state.purchases.filter(inDates) : [];
  const distributors = state.distributors.filter((d) => f.distributorId === 'all' || d.id === f.distributorId);
  const shop = (id: string) => state.shops.find((s) => s.id === id)?.name || '—';
  const dist = (id?: string) => state.distributors.find((d) => d.id === id)?.name || '—';
  const money = (label: string) => ({ label, type: 'money' as const });
  const number = (label: string) => ({ label, type: 'number' as const });
  const col = (label: string) => ({ label });
  const withTotal = (columns: ReportTable['columns'], rows: ReportTable['rows']): ReportTable => ({
    columns,
    rows,
    total: rows.length ? columns.map((c, i) => (i === 0 ? 'Total' : c.type ? sum(rows.map((r) => Number(r[i]) || 0)) : '')) : undefined,
  });

  switch (name) {
    case 'Purchase Report':
      return withTotal([col('Ref'), col('Date'), col('Supplier'), col('Category'), col('Description'), money('Amount')],
        purchases.map((p) => [p.purchaseNo, p.date, p.supplier, p.category, p.description, p.amount]));

    case 'Day Book': {
      const dates = Array.from(new Set([...invoices, ...returns, ...payments, ...purchases].map((x) => x.date))).sort().reverse();
      return withTotal([col('Date'), money('Sales'), money('Returns'), money('Cash In'), money('Bank In'), money('Purchases'), money('Net Received')],
        dates.map((d) => {
          const on = <T extends { date: string }>(xs: T[]) => xs.filter((x) => x.date === d);
          const cash = sum(on(payments).filter((p) => p.method === 'cash').map((p) => p.amount));
          const bank = sum(on(payments).filter((p) => p.method === 'bank_transfer').map((p) => p.amount));
          const bought = sum(on(purchases).map((p) => p.amount));
          return [d, sum(on(invoices).map((i) => i.invoiceSubtotal)), sum(on(returns).map((r) => r.totalCustomerAdjustment)), cash, bank, bought, roundCurrency(cash + bank - bought)];
        }));
    }

    case 'All Transactions Report': {
      const all = [
        ...invoices.map((x) => ({ at: x.createdAt, row: [x.date, 'Invoice', x.invoiceNo, shop(x.shopId), x.invoiceSubtotal] })),
        ...returns.map((x) => ({ at: x.createdAt, row: [x.date, 'Return', x.returnNo, shop(x.shopId), x.totalCustomerAdjustment] })),
        ...payments.map((x) => ({ at: x.createdAt, row: [x.date, 'Payment', x.receiptNo, shop(x.shopId), x.amount] })),
        ...purchases.map((x) => ({ at: x.createdAt, row: [x.date, 'Purchase', x.purchaseNo, x.supplier, x.amount] })),
        ...productions.map((x) => ({ at: x.createdAt, row: [x.date, 'Production', x.batchNo, `${x.productName} x ${x.quantity}`, x.totalCost] })),
        ...loadings.map((x) => ({ at: x.createdAt, row: [x.date, 'Loading', x.noteNo, dist(x.distributorId), x.totalSellingValue] })),
        ...settlements.map((x) => ({ at: x.createdAt, row: [x.date, 'Settlement', x.settlementNo, dist(x.distributorId), x.actualCash] })),
      ].sort((a, b) => String(b.row[0]).localeCompare(String(a.row[0])) || b.at.localeCompare(a.at));
      return { columns: [col('Date'), col('Type'), col('Ref'), col('Details'), money('Amount')], rows: all.map((x) => x.row) };
    }

    case 'Stock Summary Report': {
      const b = state.inventoryBuckets;
      return withTotal([col('Product'), number('Bakery'), number('On Vans'), number('Reusable'), number('Pending'), number('Damaged'), money('Good Stock at Cost')],
        state.products.map((p) => {
          const vans = distributors.reduce((a, d) => a + (b.distributorStock[d.id]?.[p.id] || 0), 0);
          const reusable = b.reusableReturn[p.id] || 0;
          return [p.name, p.stock, vans, reusable, b.pendingInspection[p.id] || 0, b.damagedExpired[p.id] || 0, roundCurrency((p.stock + vans + reusable) * p.productionCost)];
        }));
    }

    case 'Item-wise Profit and Loss': {
      const names = new Map<string, string>();
      invoices.forEach((i) => i.lines.forEach((l) => names.set(l.productId, l.productName)));
      const only = <T extends { lines: { productId: string }[] }>(docs: T[], id: string) =>
        docs.map((d) => ({ ...d, lines: d.lines.filter((l) => l.productId === id) })).filter((d) => d.lines.length > 0) as T[];
      return withTotal([col('Product'), number('Sold Qty'), money('Net Sales'), money('Production Cost'), money('Return Loss'), money('Profit')],
        Array.from(names, ([id, label]) => {
          const a = aggregateAccounting(only<DeliveryInvoice>(invoices, id), only<ReturnNote>(returns, id));
          return [label, a.soldQuantity, a.netSalesRevenue, a.productionCostOfSold, a.writeOffReturnCostLoss, a.actualNetProfit];
        }).sort((x, y) => Number(y[5]) - Number(x[5])));
    }

    case 'Distributor Performance':
      return withTotal([col('Distributor'), number('Invoices'), number('Delivered'), number('Returned'), money('Net Sales'), money('Collected'), money('Profit')],
        distributors.map((d) => {
          const own = <T extends { distributorId?: string }>(xs: T[]) => xs.filter((x) => x.distributorId === d.id);
          const a = aggregateAccounting(own(invoices), own(returns));
          return [d.name, own(invoices).length, a.distributedQuantity, a.returnedQuantity, a.netSalesRevenue, sum(own(payments).map((p) => p.amount)), a.actualNetProfit];
        }));

    case 'Shop-wise Sales':
      return withTotal([col('Shop'), number('Invoices'), money('Gross'), money('Discounts'), money('Returns'), money('Net Sales'), money('Outstanding Now')],
        state.shops.filter((s) => invoices.some((i) => i.shopId === s.id)).map((s) => {
          const mine = invoices.filter((i) => i.shopId === s.id);
          const a = aggregateAccounting(mine, returns.filter((r) => r.shopId === s.id));
          return [s.name, mine.length, a.grossDistribution, a.totalDiscounts, a.returnDeduction, a.netSalesRevenue, s.outstandingBalance];
        }).sort((x, y) => Number(y[5]) - Number(x[5])));

    case 'Return Cost Report':
    case 'Return Note Report':
      return withTotal([col('Return #'), col('Invoice'), col('Date'), col('Shop'), money('Bill Deduction'), money('Returned Cost'), money('Write-off Loss')],
        returns.map((r) => [r.returnNo, r.invoiceNo, r.date, shop(r.shopId), r.totalCustomerAdjustment, r.totalProductionCostReturned, r.totalWriteOffLoss]));

    case 'Special Discount Report':
      return withTotal([col('Invoice'), col('Date'), col('Shop'), col('Product'), number('Qty'), money('Discount')],
        invoices.flatMap((i) => i.lines.filter((l) => l.unitDiscountAmount > 0).map((l) => [i.invoiceNo, i.date, shop(i.shopId), l.productName, l.quantity, l.discountLineTotal])));

    case 'Outstanding Payments':
      return withTotal([col('Shop'), col('Distributor'), col('Phone'), money('Credit Limit'), money('Outstanding')],
        state.shops.filter((s) => s.outstandingBalance > 0 && (f.distributorId === 'all' || s.distributorId === f.distributorId))
          .sort((a, b) => b.outstandingBalance - a.outstandingBalance)
          .map((s) => [s.name, dist(s.distributorId), s.phone, s.creditLimit, s.outstandingBalance]));

    case 'Daily Settlement Report':
      return withTotal([col('Ref'), col('Date'), col('Distributor'), number('Loaded'), number('Delivered'), number('Back to Bakery'), money('Expected Cash'), money('Actual Cash'), money('Difference')],
        settlements.map((s) => [s.settlementNo, s.date, dist(s.distributorId), s.loadedQty, s.deliveredQty, s.stockReturnedToBakeryQty, s.expectedCash, s.actualCash, s.cashDifference]));

    case 'Production Report':
      return withTotal([col('Batch'), col('Date'), col('Product'), number('Qty'), col('Unit Cost'), money('Total Cost')],
        productions.map((p) => [p.batchNo, p.date, p.productName, p.quantity, formatLKR(p.unitProductionCost), p.totalCost]));

    default: // Sales Report
      return withTotal([col('Invoice'), col('Date'), col('Shop'), money('Gross'), money('Discounts'), money('Returns'), money('Net'), money('Paid'), money('Due')],
        invoices.map((i) => [i.invoiceNo, i.date, shop(i.shopId), i.grossTotal, i.totalDiscount, i.returnDeduction, i.netPayable, i.amountPaid, i.balanceDue]));
  }
}
