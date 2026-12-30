import { describe, expect, it } from 'vitest';
import { createEmptyState } from '../data/initialState';
import type { DeliveryInvoice, Product, ReturnNote } from '../types/erp';
import { aggregateAccounting, buildDeliveryLine, resolveEffectivePrice } from '../utils/accounting';
import { buildReport } from '../utils/reports';

const product = (id: string, cost: number, price: number): Product => ({
  id, code: id, name: id, nameSi: id, category: 'Buns', productionCost: cost, sellingPrice: price, unit: 'Unit', stock: 10, image: '', active: true,
});
const date = '2026-12-30';
const a = product('A', 50, 80);
const b = product('B', 100, 150);
const lines = [a, b].map((p) => buildDeliveryLine(p, 20, resolveEffectivePrice(p, [], date)));
const invoice = {
  id: 'i1', invoiceNo: 'INV-1', date, distributorId: 'd1', shopId: 's1', lines, grossTotal: 4600, totalDiscount: 0,
  invoiceSubtotal: 4600, returnDeduction: 400, netPayable: 4200, amountPaid: 0, balanceDue: 4200, createdAt: '2026-12-30T01:00:00Z',
} as DeliveryInvoice;
const returned = {
  id: 'r1', returnNo: 'RET-1', date, distributorId: 'd1', shopId: 's1', invoiceId: 'i1', invoiceNo: 'INV-1',
  lines: [{ productId: 'A', productName: 'A', quantity: 5, classification: 'damaged', originalEffectiveUnitPrice: 80, originalUnitProductionCost: 50 }],
  totalCustomerAdjustment: 400, totalProductionCostReturned: 250, totalWriteOffLoss: 250, createdAt: '2026-12-30T02:00:00Z',
} as ReturnNote;
const state = { ...createEmptyState(), products: [a, b], deliveries: [invoice], returns: [returned] };
state.distributors = [{ id: 'd1', code: 'D', name: 'Kamal', nameSi: '', phone: '', vehicleNo: '', routeIds: [], active: true }];
state.shops = [{ id: 's1', code: 'S', name: 'Shop', ownerName: '', phone: '', address: '', routeId: 'x', distributorId: 'd1', creditLimit: 0, outstandingBalance: 4200, active: true }];
const all = { from: date, to: date, distributorId: 'all' };

describe('reports', () => {
  const pnl = aggregateAccounting([invoice], [returned]);

  it('item, distributor and shop reports add up to the P&L', () => {
    expect(buildReport('Item-wise Profit and Loss', state, all).total?.[5]).toBe(pnl.actualNetProfit);
    expect(buildReport('Distributor Performance', state, all).total?.[6]).toBe(pnl.actualNetProfit);
    expect(buildReport('Shop-wise Sales', state, all).total?.[5]).toBe(pnl.netSalesRevenue);
  });

  it('each report shows its own data', () => {
    expect(buildReport('Stock Summary Report', state, all).rows).toHaveLength(2);
    expect(buildReport('Production Report', state, all).rows).toHaveLength(0);
    expect(buildReport('Day Book', state, all).rows[0].slice(0, 3)).toEqual([date, 4600, 400]);
    expect(buildReport('All Transactions Report', state, all).rows.map((r) => r[1])).toEqual(['Return', 'Invoice']);
  });

  it('respects the date and distributor filters', () => {
    expect(buildReport('Sales Report', state, { ...all, from: '2026-12-31', to: '2026-12-31' }).rows).toEqual([]);
    expect(buildReport('Sales Report', state, { ...all, distributorId: 'other' }).rows).toEqual([]);
  });
});
