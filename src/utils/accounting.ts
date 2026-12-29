import type {
  DeliveryInvoice,
  DeliveryLine,
  DiscountRule,
  DiscountType,
  Product,
  ReturnClassification,
  ReturnNote,
} from '../types/erp';

export const roundCurrency = (value: number): number => {
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

export const formatLKR = (value: number, showDecimals = false): string => {
  const safe = Number.isFinite(value) ? value : 0;
  return `Rs.${safe.toLocaleString('en-LK', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 2,
  })}`;
};

export const isWriteOffClassification = (classification: ReturnClassification): boolean => {
  return (
    classification === 'damaged' ||
    classification === 'expired' ||
    classification === 'unsold_non_reusable'
  );
};

export interface EffectivePriceResult {
  standardPrice: number;
  discountType: DiscountType | null;
  discountValue: number;
  unitDiscountAmount: number;
  effectivePrice: number;
  unitProfit: number;
  belowCostWarning: boolean;
  appliedRuleId?: string;
}

/**
 * Resolves the single applicable discount for a product (and optional shop) on a given date.
 * Shop-specific override takes precedence over general product discount rule.
 * Prevents double-discounting.
 */
export function resolveEffectivePrice(
  product: Product,
  discountRules: DiscountRule[],
  dateStr: string,
  shopId?: string
): EffectivePriceResult {
  const standardPrice = product.sellingPrice;

  const eligible = discountRules.filter((r) => {
    if (!r.active) return false;
    if (r.productId !== product.id) return false;
    if (r.startDate && dateStr < r.startDate) return false;
    if (r.endDate && dateStr > r.endDate) return false;
    return true;
  });

  // 1. Shop-specific override wins over product-wide rule
  const shopOverride = shopId ? eligible.find((r) => r.shopId === shopId) : undefined;
  const generalRule = eligible.find((r) => !r.shopId);
  const chosenRule = shopOverride ?? generalRule;

  let discountType: DiscountType | null = null;
  let discountValue = 0;
  let appliedRuleId: string | undefined;

  if (chosenRule) {
    discountType = chosenRule.type;
    discountValue = Math.max(0, chosenRule.value);
    appliedRuleId = chosenRule.id;
  } else if (product.defaultDiscountValue && product.defaultDiscountValue > 0 && product.defaultDiscountType) {
    discountType = product.defaultDiscountType;
    discountValue = Math.max(0, product.defaultDiscountValue);
  }

  let unitDiscountAmount = 0;
  if (discountType === 'fixed') {
    unitDiscountAmount = Math.min(standardPrice, discountValue);
  } else if (discountType === 'percentage') {
    const pct = Math.min(100, discountValue);
    unitDiscountAmount = roundCurrency((standardPrice * pct) / 100);
  }

  const effectivePrice = roundCurrency(Math.max(0, standardPrice - unitDiscountAmount));
  const unitProfit = roundCurrency(effectivePrice - product.productionCost);

  return {
    standardPrice,
    discountType,
    discountValue,
    unitDiscountAmount,
    effectivePrice,
    unitProfit,
    belowCostWarning: effectivePrice < product.productionCost,
    appliedRuleId,
  };
}

/**
 * Builds an immutable delivery line snapshot so future price/cost changes never alter history.
 */
export function buildDeliveryLine(
  product: Product,
  quantity: number,
  priceInfo: EffectivePriceResult
): DeliveryLine {
  const safeQty = Math.max(0, Math.floor(quantity));
  const grossLineTotal = roundCurrency(priceInfo.standardPrice * safeQty);
  const discountLineTotal = roundCurrency(priceInfo.unitDiscountAmount * safeQty);
  const netLineTotal = roundCurrency(priceInfo.effectivePrice * safeQty);

  return {
    productId: product.id,
    productName: product.name,
    quantity: safeQty,
    returnedQty: 0,
    standardUnitPrice: priceInfo.standardPrice,
    discountType: priceInfo.discountType,
    discountValue: priceInfo.discountValue,
    unitDiscountAmount: priceInfo.unitDiscountAmount,
    effectiveUnitPrice: priceInfo.effectivePrice,
    unitProductionCost: product.productionCost,
    grossLineTotal,
    discountLineTotal,
    netLineTotal,
  };
}

export interface InvoiceProfitSummary {
  grossDistribution: number;
  totalDiscounts: number;
  invoiceSubtotal: number; // Net invoice before returns
  returnDeduction: number; // At original effective selling price
  netSalesRevenue: number; // invoiceSubtotal - returnDeduction
  soldQuantity: number;
  distributedQuantity: number;
  returnedQuantity: number;
  productionCostOfSold: number;
  salesProfitBeforeReturnLoss: number;
  returnedProductionCost: number;
  writeOffReturnCostLoss: number;
  actualNetProfit: number; // salesProfitBeforeReturnLoss - writeOffReturnCostLoss
}

/**
 * Computes exact, reconciled accounting values for an invoice and its linked returns.
 * Matches the mandatory Dilan Bake House example:
 * - Cost 100, Price 150, Distributed 100, Returned 10 (written off)
 *   Gross: 15,000 | Return deduction: 1,500 | Net sales: 13,500 | Sold qty: 90
 *   Cost of sold: 9,000 | Sales profit before loss: 4,500 | Return cost: 1,000 | Actual profit: 3,500
 */
export function calculateInvoiceAccounting(
  invoice: DeliveryInvoice,
  linkedReturns: ReturnNote[],
  treatAllReturnsAsWriteOff = false
): InvoiceProfitSummary {
  const grossDistribution = roundCurrency(
    invoice.lines.reduce((sum, l) => sum + l.standardUnitPrice * l.quantity, 0)
  );
  const totalDiscounts = roundCurrency(
    invoice.lines.reduce((sum, l) => sum + l.unitDiscountAmount * l.quantity, 0)
  );
  const invoiceSubtotal = roundCurrency(grossDistribution - totalDiscounts);
  const distributedQuantity = invoice.lines.reduce((sum, l) => sum + l.quantity, 0);

  let returnDeduction = 0;
  let returnedQuantity = 0;
  let returnedProductionCost = 0;
  let writeOffReturnCostLoss = 0;

  for (const ret of linkedReturns) {
    for (const rLine of ret.lines) {
      returnedQuantity += rLine.quantity;
      returnDeduction += rLine.quantity * rLine.originalEffectiveUnitPrice;
      const lineProdCost = rLine.quantity * rLine.originalUnitProductionCost;
      returnedProductionCost += lineProdCost;
      if (treatAllReturnsAsWriteOff || isWriteOffClassification(rLine.classification)) {
        writeOffReturnCostLoss += lineProdCost;
      }
    }
  }

  returnDeduction = roundCurrency(returnDeduction);
  returnedProductionCost = roundCurrency(returnedProductionCost);
  writeOffReturnCostLoss = roundCurrency(writeOffReturnCostLoss);

  const netSalesRevenue = roundCurrency(invoiceSubtotal - returnDeduction);
  const soldQuantity = Math.max(0, distributedQuantity - returnedQuantity);

  // Compute exact production cost of sold units per line (avoiding mixing different unit costs)
  const returnedByProduct: Record<string, number> = {};
  for (const ret of linkedReturns) {
    for (const rLine of ret.lines) {
      returnedByProduct[rLine.productId] = (returnedByProduct[rLine.productId] || 0) + rLine.quantity;
    }
  }

  let productionCostOfSold = 0;
  for (const line of invoice.lines) {
    const retQty = Math.min(line.quantity, returnedByProduct[line.productId] || 0);
    const soldQty = line.quantity - retQty;
    returnedByProduct[line.productId] = Math.max(0, (returnedByProduct[line.productId] || 0) - retQty);
    productionCostOfSold += soldQty * line.unitProductionCost;
  }
  productionCostOfSold = roundCurrency(productionCostOfSold);

  const salesProfitBeforeReturnLoss = roundCurrency(netSalesRevenue - productionCostOfSold);
  const actualNetProfit = roundCurrency(salesProfitBeforeReturnLoss - writeOffReturnCostLoss);

  return {
    grossDistribution,
    totalDiscounts,
    invoiceSubtotal,
    returnDeduction,
    netSalesRevenue,
    soldQuantity,
    distributedQuantity,
    returnedQuantity,
    productionCostOfSold,
    salesProfitBeforeReturnLoss,
    returnedProductionCost,
    writeOffReturnCostLoss,
    actualNetProfit,
  };
}

export function aggregateAccounting(
  invoices: DeliveryInvoice[],
  returns: ReturnNote[]
): InvoiceProfitSummary {
  const returnsByInvoice = new Map<string, ReturnNote[]>();
  for (const ret of returns) {
    const list = returnsByInvoice.get(ret.invoiceId) ?? [];
    list.push(ret);
    returnsByInvoice.set(ret.invoiceId, list);
  }

  return invoices.reduce<InvoiceProfitSummary>(
    (acc, inv) => {
      const s = calculateInvoiceAccounting(inv, returnsByInvoice.get(inv.id) ?? []);
      return {
        grossDistribution: roundCurrency(acc.grossDistribution + s.grossDistribution),
        totalDiscounts: roundCurrency(acc.totalDiscounts + s.totalDiscounts),
        invoiceSubtotal: roundCurrency(acc.invoiceSubtotal + s.invoiceSubtotal),
        returnDeduction: roundCurrency(acc.returnDeduction + s.returnDeduction),
        netSalesRevenue: roundCurrency(acc.netSalesRevenue + s.netSalesRevenue),
        soldQuantity: acc.soldQuantity + s.soldQuantity,
        distributedQuantity: acc.distributedQuantity + s.distributedQuantity,
        returnedQuantity: acc.returnedQuantity + s.returnedQuantity,
        productionCostOfSold: roundCurrency(acc.productionCostOfSold + s.productionCostOfSold),
        salesProfitBeforeReturnLoss: roundCurrency(
          acc.salesProfitBeforeReturnLoss + s.salesProfitBeforeReturnLoss
        ),
        returnedProductionCost: roundCurrency(acc.returnedProductionCost + s.returnedProductionCost),
        writeOffReturnCostLoss: roundCurrency(acc.writeOffReturnCostLoss + s.writeOffReturnCostLoss),
        actualNetProfit: roundCurrency(acc.actualNetProfit + s.actualNetProfit),
      };
    },
    {
      grossDistribution: 0,
      totalDiscounts: 0,
      invoiceSubtotal: 0,
      returnDeduction: 0,
      netSalesRevenue: 0,
      soldQuantity: 0,
      distributedQuantity: 0,
      returnedQuantity: 0,
      productionCostOfSold: 0,
      salesProfitBeforeReturnLoss: 0,
      returnedProductionCost: 0,
      writeOffReturnCostLoss: 0,
      actualNetProfit: 0,
    }
  );
}
