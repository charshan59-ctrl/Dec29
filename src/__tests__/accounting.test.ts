import { describe, expect, it } from 'vitest';
import {
  buildDeliveryLine,
  calculateInvoiceAccounting,
  resolveEffectivePrice,
} from '../utils/accounting';
import type { DeliveryInvoice, DiscountRule, Product, ReturnNote } from '../types/erp';

const breadProduct: Product = {
  id: 'p-bread',
  code: 'BRD-001',
  name: 'White Bread Loaf',
  nameSi: 'සුදු පාන්',
  category: 'Bread',
  productionCost: 100,
  sellingPrice: 150,
  retailPrice: 170,
  unit: 'Loaf',
  stock: 200,
  image: '/assets/products/bread-white.webp',
  active: true,
};

describe('Dilan Bake House Accounting Engine', () => {
  it('matches the mandatory bread distribution and return calculation example', () => {
    const priceInfo = resolveEffectivePrice(breadProduct, [], '2026-12-29');
    const line = buildDeliveryLine(breadProduct, 100, priceInfo);

    const invoice: DeliveryInvoice = {
      id: 'inv-1',
      invoiceNo: 'INV-1001',
      date: '2026-12-29',
      time: '07:30',
      distributorId: 'dist-1',
      shopId: 'shop-1',
      routeId: 'route-1',
      lines: [line],
      grossTotal: line.grossLineTotal,
      totalDiscount: line.discountLineTotal,
      invoiceSubtotal: line.netLineTotal,
      returnDeduction: 1500,
      netPayable: 13500,
      amountPaid: 13500,
      balanceDue: 0,
      paymentMethod: 'cash',
      totalProductionCost: 10000,
      createdAt: '2026-12-29T07:30:00+05:30',
    };

    const returnNote: ReturnNote = {
      id: 'ret-1',
      returnNo: 'RET-1001',
      date: '2026-12-29',
      time: '17:30',
      distributorId: 'dist-1',
      shopId: 'shop-1',
      invoiceId: 'inv-1',
      invoiceNo: 'INV-1001',
      lines: [
        {
          productId: 'p-bread',
          productName: 'White Bread Loaf',
          quantity: 10,
          classification: 'unsold_non_reusable',
          originalEffectiveUnitPrice: 150,
          originalStandardUnitPrice: 150,
          originalUnitDiscount: 0,
          originalUnitProductionCost: 100,
          customerAdjustment: 1500,
          productionCostValue: 1000,
          writeOffLoss: 1000,
        },
      ],
      totalCustomerAdjustment: 1500,
      totalProductionCostReturned: 1000,
      totalWriteOffLoss: 1000,
      createdAt: '2026-12-29T17:30:00+05:30',
    };

    const summary = calculateInvoiceAccounting(invoice, [returnNote]);

    expect(summary.grossDistribution).toBe(15000);
    expect(summary.returnDeduction).toBe(1500);
    expect(summary.netSalesRevenue).toBe(13500);
    expect(summary.soldQuantity).toBe(90);
    expect(summary.productionCostOfSold).toBe(9000);
    expect(summary.salesProfitBeforeReturnLoss).toBe(4500);
    expect(summary.returnedProductionCost).toBe(1000);
    expect(summary.writeOffReturnCostLoss).toBe(1000);
    expect(summary.actualNetProfit).toBe(3500);
  });

  it('reverses discounted product returns at effective selling price (Rs.140) and cost at Rs.100', () => {
    const discountRule: DiscountRule = {
      id: 'disc-1',
      productId: 'p-bread',
      type: 'fixed',
      value: 10,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      active: true,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    };

    const priceInfo = resolveEffectivePrice(breadProduct, [discountRule], '2026-12-29');
    expect(priceInfo.standardPrice).toBe(150);
    expect(priceInfo.unitDiscountAmount).toBe(10);
    expect(priceInfo.effectivePrice).toBe(140);
    expect(priceInfo.unitProfit).toBe(40);
    expect(priceInfo.belowCostWarning).toBe(false);

    const line = buildDeliveryLine(breadProduct, 50, priceInfo);
    const invoice: DeliveryInvoice = {
      id: 'inv-2',
      invoiceNo: 'INV-1002',
      date: '2026-12-29',
      time: '08:00',
      distributorId: 'dist-1',
      shopId: 'shop-1',
      routeId: 'route-1',
      lines: [line],
      grossTotal: line.grossLineTotal,
      totalDiscount: line.discountLineTotal,
      invoiceSubtotal: line.netLineTotal,
      returnDeduction: 700,
      netPayable: 6300,
      amountPaid: 6300,
      balanceDue: 0,
      paymentMethod: 'cash',
      totalProductionCost: 5000,
      createdAt: '2026-12-29T08:00:00+05:30',
    };

    const returnNote: ReturnNote = {
      id: 'ret-2',
      returnNo: 'RET-1002',
      date: '2026-12-29',
      time: '18:00',
      distributorId: 'dist-1',
      shopId: 'shop-1',
      invoiceId: 'inv-2',
      invoiceNo: 'INV-1002',
      lines: [
        {
          productId: 'p-bread',
          productName: 'White Bread Loaf',
          quantity: 5,
          classification: 'damaged',
          originalEffectiveUnitPrice: 140,
          originalStandardUnitPrice: 150,
          originalUnitDiscount: 10,
          originalUnitProductionCost: 100,
          customerAdjustment: 700,
          productionCostValue: 500,
          writeOffLoss: 500,
        },
      ],
      totalCustomerAdjustment: 700,
      totalProductionCostReturned: 500,
      totalWriteOffLoss: 500,
      createdAt: '2026-12-29T18:00:00+05:30',
    };

    const summary = calculateInvoiceAccounting(invoice, [returnNote]);
    expect(summary.grossDistribution).toBe(7500);
    expect(summary.totalDiscounts).toBe(500);
    expect(summary.invoiceSubtotal).toBe(7000);
    expect(summary.returnDeduction).toBe(700); // 5 * 140
    expect(summary.netSalesRevenue).toBe(6300); // 45 * 140
    expect(summary.productionCostOfSold).toBe(4500); // 45 * 100
    expect(summary.salesProfitBeforeReturnLoss).toBe(1800); // 45 * 40
    expect(summary.writeOffReturnCostLoss).toBe(500); // 5 * 100
    expect(summary.actualNetProfit).toBe(1300);
  });

  it('prefers shop-specific override and prevents double-discounting', () => {
    const rules: DiscountRule[] = [
      {
        id: 'd-gen',
        productId: 'p-bread',
        type: 'fixed',
        value: 10,
        startDate: '2026-12-01',
        endDate: '2026-12-31',
        active: true,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'd-shop',
        productId: 'p-bread',
        shopId: 'shop-vip',
        type: 'percentage',
        value: 10,
        startDate: '2026-12-01',
        endDate: '2026-12-31',
        active: true,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const vip = resolveEffectivePrice(breadProduct, rules, '2026-12-29', 'shop-vip');
    expect(vip.unitDiscountAmount).toBe(15); // 10% of 150, NOT 10 + 15
    expect(vip.effectivePrice).toBe(135);
    expect(vip.appliedRuleId).toBe('d-shop');
  });

  it('flags a below-cost warning when discount reduces price below production cost', () => {
    const rule: DiscountRule = {
      id: 'd-high',
      productId: 'p-bread',
      type: 'fixed',
      value: 60,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      active: true,
      createdAt: '',
      updatedAt: '',
    };
    const info = resolveEffectivePrice(breadProduct, [rule], '2026-12-29');
    expect(info.effectivePrice).toBe(90);
    expect(info.belowCostWarning).toBe(true);
    expect(info.unitProfit).toBe(-10);
  });

  it('does not count reusable returns as write-off losses', () => {
    const line = buildDeliveryLine(breadProduct, 20, resolveEffectivePrice(breadProduct, [], '2026-12-29'));
    const invoice: DeliveryInvoice = {
      id: 'inv-3',
      invoiceNo: 'INV-1003',
      date: '2026-12-29',
      time: '08:00',
      distributorId: 'dist-1',
      shopId: 'shop-1',
      routeId: 'route-1',
      lines: [line],
      grossTotal: 3000,
      totalDiscount: 0,
      invoiceSubtotal: 3000,
      returnDeduction: 750,
      netPayable: 2250,
      amountPaid: 2250,
      balanceDue: 0,
      paymentMethod: 'cash',
      totalProductionCost: 2000,
      createdAt: '',
    };
    const ret: ReturnNote = {
      id: 'ret-3',
      returnNo: 'RET-1003',
      date: '2026-12-29',
      time: '17:00',
      distributorId: 'dist-1',
      shopId: 'shop-1',
      invoiceId: 'inv-3',
      invoiceNo: 'INV-1003',
      lines: [
        {
          productId: 'p-bread',
          productName: 'White Bread Loaf',
          quantity: 5,
          classification: 'unsold_reusable',
          originalEffectiveUnitPrice: 150,
          originalStandardUnitPrice: 150,
          originalUnitDiscount: 0,
          originalUnitProductionCost: 100,
          customerAdjustment: 750,
          productionCostValue: 500,
          writeOffLoss: 0,
        },
      ],
      totalCustomerAdjustment: 750,
      totalProductionCostReturned: 500,
      totalWriteOffLoss: 0,
      createdAt: '',
    };
    const summary = calculateInvoiceAccounting(invoice, [ret]);
    expect(summary.salesProfitBeforeReturnLoss).toBe(750); // 15 sold * 50
    expect(summary.returnedProductionCost).toBe(500);
    expect(summary.writeOffReturnCostLoss).toBe(0);
    expect(summary.actualNetProfit).toBe(750);
  });
});
