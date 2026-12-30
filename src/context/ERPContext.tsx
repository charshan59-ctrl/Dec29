import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import type {
  BusinessSettings,
  DailySettlement,
  DeliveryInvoice,
  DiscountRule,
  Distributor,
  ERPState,
  PaymentMethod,
  PaymentRecord,
  PrinterFormat,
  Product,
  ProductionRecord,
  PurchaseRecord,
  ReturnClassification,
  ReturnLine,
  ReturnNote,
  Route,
  Shop,
  StockLoadingNote,
  StockMovement,
} from '../types/erp';
import {
  getNowTime,
  getTodayColombo,
  loadERPState,
  makeId,
  clearedState,
  parseERPState,
  saveERPState,
} from '../services/erpService';
import {
  buildDeliveryLine,
  isWriteOffClassification,
  resolveEffectivePrice,
  roundCurrency,
} from '../utils/accounting';

export type PrintDocPayload =
  | { type: 'invoice'; data: DeliveryInvoice }
  | { type: 'return'; data: ReturnNote }
  | { type: 'receipt'; data: PaymentRecord }
  | { type: 'loading'; data: StockLoadingNote }
  | { type: 'settlement'; data: DailySettlement }
  | { type: 'pnl'; title: string; subtitle: string; rows: { label: string; value: string; highlight?: boolean; danger?: boolean; success?: boolean }[] };

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'warning' | 'info';
}

interface ERPContextValue {
  state: ERPState;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  printDoc: PrintDocPayload | null;
  openPrint: (doc: PrintDocPayload) => void;
  closePrint: () => void;
  // Actions
  updateSettings: (patch: Partial<BusinessSettings>) => void;
  clearAllData: () => void;
  restoreBackup: (raw: string) => { ok: boolean; error?: string };
  removeProduct: (id: string) => { ok: boolean; error?: string };
  removeDistributor: (id: string) => { ok: boolean; error?: string };
  removeRoute: (id: string) => { ok: boolean; error?: string };
  removeShop: (id: string) => { ok: boolean; error?: string };
  upsertProduct: (product: Omit<Product, 'id'> & { id?: string }) => void;
  toggleProductActive: (id: string) => void;
  recordProduction: (payload: { date: string; productId: string; quantity: number; batchNo: string; notes?: string }) => { ok: boolean; error?: string };
  upsertDistributor: (dist: Omit<Distributor, 'id'> & { id?: string }) => void;
  upsertRoute: (route: Omit<Route, 'id'> & { id?: string }) => void;
  upsertShop: (shop: Omit<Shop, 'id' | 'outstandingBalance'> & { id?: string; outstandingBalance?: number }) => void;
  createStockLoading: (payload: { distributorId: string; date: string; items: { productId: string; quantity: number }[] }) => { ok: boolean; error?: string; note?: StockLoadingNote };
  createDelivery: (payload: {
    distributorId: string;
    shopId: string;
    date: string;
    items: { productId: string; quantity: number }[];
    paymentMethod: PaymentMethod;
    amountPaid: number;
    notes?: string;
  }) => { ok: boolean; error?: string; invoice?: DeliveryInvoice };
  createReturn: (payload: {
    invoiceId: string;
    date: string;
    items: { productId: string; quantity: number; classification: ReturnClassification }[];
    notes?: string;
  }) => { ok: boolean; error?: string; note?: ReturnNote };
  upsertDiscount: (rule: Omit<DiscountRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  toggleDiscountActive: (id: string) => void;
  deleteDiscount: (id: string) => void;
  recordPayment: (payload: {
    shopId: string;
    invoiceId?: string;
    distributorId?: string;
    amount: number;
    method: 'cash' | 'bank_transfer';
    date: string;
    reference?: string;
    notes?: string;
  }) => { ok: boolean; error?: string; receipt?: PaymentRecord };
  recordPurchase: (payload: Omit<PurchaseRecord, 'id' | 'purchaseNo' | 'createdAt'>) => void;
  completeSettlement: (payload: {
    distributorId: string;
    date: string;
    actualCash: number;
    returnedItems: { productId: string; quantity: number }[];
    notes?: string;
  }) => { ok: boolean; error?: string; settlement?: DailySettlement };
  adjustStock: (payload: {
    productId: string;
    bucket: StockMovement['bucket'];
    changeQty: number;
    reason: string;
  }) => { ok: boolean; error?: string };
  reclassifyPendingReturn: (payload: {
    productId: string;
    quantity: number;
    target: 'reusable_return' | 'damaged_expired';
    reason: string;
  }) => { ok: boolean; error?: string };
}

const ERPContext = createContext<ERPContextValue | null>(null);

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ERPState>(() => loadERPState());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [printDoc, setPrintDoc] = useState<PrintDocPayload | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (state.settings.language === 'si') {
      root.classList.add('lang-si');
    } else {
      root.classList.remove('lang-si');
    }
  }, [state.settings.theme, state.settings.language]);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const saveFailed = useRef(false);
  useEffect(() => {
    const ok = saveERPState(state);
    if (!ok && !saveFailed.current) {
      notify('Browser storage is full. New changes are NOT being saved — remove some product photos.', 'error');
    }
    saveFailed.current = !ok;
  }, [state, notify]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateSettings = useCallback((patch: Partial<BusinessSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const clearAllData = useCallback(() => {
    setState((prev) => clearedState(prev.settings));
    notify('All data cleared.', 'info');
  }, [notify]);

  const restoreBackup = useCallback((raw: string) => {
    const restored = parseERPState(raw);
    if (!restored) return { ok: false, error: 'This file is not a valid backup.' };
    setState(restored);
    notify('Backup restored.');
    return { ok: true };
  }, [notify]);

  const removeProduct = useCallback((id: string) => {
    const used =
      state.productions.some((p) => p.productId === id) ||
      state.stockLoadings.some((l) => l.lines.some((x) => x.productId === id)) ||
      state.deliveries.some((d) => d.lines.some((x) => x.productId === id));
    if (used) return { ok: false, error: 'This product has transactions. Set it to Inactive instead.' };
    const drop = (bucket: Record<string, number>) =>
      Object.fromEntries(Object.entries(bucket).filter(([pid]) => pid !== id));
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
      discountRules: prev.discountRules.filter((d) => d.productId !== id),
      inventoryBuckets: {
        reusableReturn: drop(prev.inventoryBuckets.reusableReturn),
        pendingInspection: drop(prev.inventoryBuckets.pendingInspection),
        damagedExpired: drop(prev.inventoryBuckets.damagedExpired),
        distributorStock: Object.fromEntries(
          Object.entries(prev.inventoryBuckets.distributorStock).map(([did, b]) => [did, drop(b)])
        ),
      },
    }));
    notify('Product deleted.', 'info');
    return { ok: true };
  }, [state.productions, state.stockLoadings, state.deliveries, notify]);

  const removeDistributor = useCallback((id: string) => {
    if (state.routes.some((r) => r.distributorId === id) || state.shops.some((s) => s.distributorId === id)) {
      return { ok: false, error: 'Move this distributor\'s routes and shops first.' };
    }
    if ([...state.stockLoadings, ...state.deliveries, ...state.payments, ...state.settlements].some((x) => x.distributorId === id)) {
      return { ok: false, error: 'This distributor has transactions and cannot be deleted.' };
    }
    setState((prev) => ({ ...prev, distributors: prev.distributors.filter((d) => d.id !== id) }));
    notify('Distributor deleted.', 'info');
    return { ok: true };
  }, [state, notify]);

  const removeRoute = useCallback((id: string) => {
    if (state.shops.some((s) => s.routeId === id) || state.deliveries.some((d) => d.routeId === id)) {
      return { ok: false, error: 'This route has shops or invoices and cannot be deleted.' };
    }
    setState((prev) => ({ ...prev, routes: prev.routes.filter((r) => r.id !== id) }));
    notify('Route deleted.', 'info');
    return { ok: true };
  }, [state.shops, state.deliveries, notify]);

  const removeShop = useCallback((id: string) => {
    if (state.deliveries.some((d) => d.shopId === id) || state.payments.some((p) => p.shopId === id)) {
      return { ok: false, error: 'This shop has invoices or payments and cannot be deleted.' };
    }
    setState((prev) => ({
      ...prev,
      shops: prev.shops.filter((s) => s.id !== id),
      discountRules: prev.discountRules.filter((d) => d.shopId !== id),
    }));
    notify('Shop deleted.', 'info');
    return { ok: true };
  }, [state.deliveries, state.payments, notify]);

  const upsertProduct = useCallback(
    (payload: Omit<Product, 'id'> & { id?: string }) => {
      setState((prev) => {
        if (payload.id) {
          return {
            ...prev,
            products: prev.products.map((p) => (p.id === payload.id ? { ...p, ...payload, id: p.id } : p)),
          };
        }
        const newProd: Product = { ...payload, id: makeId('p') };
        return { ...prev, products: [newProd, ...prev.products] };
      });
      notify(payload.id ? 'Product updated (historical invoices preserved).' : 'New product added.');
    },
    [notify]
  );

  const toggleProductActive = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, active: !p.active } : p)),
    }));
  }, []);

  const recordProduction = useCallback(
    (payload: { date: string; productId: string; quantity: number; batchNo: string; notes?: string }) => {
      if (payload.quantity <= 0) return { ok: false, error: 'Quantity must be greater than zero.' };
      const prod = state.products.find((p) => p.id === payload.productId);
      if (!prod) return { ok: false, error: 'Product not found.' };

      const record: ProductionRecord = {
        id: makeId('prod'),
        batchNo: payload.batchNo || `B-${payload.date.replace(/-/g, '')}-${Math.floor(Math.random() * 900 + 100)}`,
        date: payload.date,
        productId: prod.id,
        productName: prod.name,
        quantity: Math.floor(payload.quantity),
        unitProductionCost: prod.productionCost,
        totalCost: roundCurrency(Math.floor(payload.quantity) * prod.productionCost),
        notes: payload.notes,
        createdAt: new Date().toISOString(),
      };

      const mv: StockMovement = {
        id: makeId('mv'),
        date: payload.date,
        productId: prod.id,
        productName: prod.name,
        bucket: 'bakery',
        changeQty: record.quantity,
        type: 'production',
        referenceNo: record.batchNo,
        reason: payload.notes || 'Daily bakery production',
        createdAt: record.createdAt,
      };

      setState((prev) => ({
        ...prev,
        productions: [record, ...prev.productions],
        products: prev.products.map((p) =>
          p.id === prod.id ? { ...p, stock: p.stock + record.quantity } : p
        ),
        stockMovements: [mv, ...prev.stockMovements],
      }));
      notify(`Recorded production batch ${record.batchNo} (+${record.quantity} ${prod.name}).`);
      return { ok: true };
    },
    [state.products, notify]
  );

  const upsertDistributor = useCallback((dist: Omit<Distributor, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (dist.id) {
        return {
          ...prev,
          distributors: prev.distributors.map((d) => (d.id === dist.id ? { ...d, ...dist, id: d.id } : d)),
        };
      }
      return { ...prev, distributors: [...prev.distributors, { ...dist, id: makeId('dist') }] };
    });
    notify('Distributor profile saved.');
  }, [notify]);

  const upsertRoute = useCallback((route: Omit<Route, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (route.id) {
        return {
          ...prev,
          routes: prev.routes.map((r) => (r.id === route.id ? { ...r, ...route, id: r.id } : r)),
          shops: prev.shops.map((s) => (s.routeId === route.id ? { ...s, distributorId: route.distributorId } : s)),
        };
      }
      return { ...prev, routes: [...prev.routes, { ...route, id: makeId('route') }] };
    });
    notify('Route saved.');
  }, [notify]);

  const upsertShop = useCallback(
    (shop: Omit<Shop, 'id' | 'outstandingBalance'> & { id?: string; outstandingBalance?: number }) => {
      setState((prev) => {
        if (shop.id) {
          return {
            ...prev,
            shops: prev.shops.map((s) =>
              s.id === shop.id ? { ...s, ...shop, id: s.id, outstandingBalance: s.outstandingBalance } : s
            ),
          };
        }
        return {
          ...prev,
          shops: [
            { ...shop, id: makeId('shop'), outstandingBalance: shop.outstandingBalance ?? 0 },
            ...prev.shops,
          ],
        };
      });
      notify(shop.id ? 'Shop profile updated.' : 'New shop added.');
    },
    [notify]
  );

  const createStockLoading = useCallback(
    (payload: { distributorId: string; date: string; items: { productId: string; quantity: number }[] }) => {
      const validItems = payload.items.filter((i) => i.quantity > 0);
      if (validItems.length === 0) return { ok: false, error: 'Add at least one product with quantity > 0.' };

      for (const item of validItems) {
        const prod = state.products.find((p) => p.id === item.productId);
        if (!prod) return { ok: false, error: 'Product not found.' };
        if (item.quantity > prod.stock) {
          return {
            ok: false,
            error: `Insufficient bakery stock for ${prod.name}. Available: ${prod.stock}.`,
          };
        }
      }

      const lines = validItems.map((i) => {
        const p = state.products.find((x) => x.id === i.productId)!;
        return {
          productId: p.id,
          productName: p.name,
          quantity: Math.floor(i.quantity),
          unitProductionCost: p.productionCost,
          unitSellingPrice: p.sellingPrice,
        };
      });

      const note: StockLoadingNote = {
        id: makeId('load'),
        noteNo: `LD-${Math.floor(5100 + Math.random() * 4000)}`,
        date: payload.date,
        time: getNowTime(),
        distributorId: payload.distributorId,
        lines,
        totalProductionCost: roundCurrency(lines.reduce((s, l) => s + l.quantity * l.unitProductionCost, 0)),
        totalSellingValue: roundCurrency(lines.reduce((s, l) => s + l.quantity * l.unitSellingPrice, 0)),
        status: 'active',
        createdAt: new Date().toISOString(),
      };

      const bucketKey: StockMovement['bucket'] = `van:${payload.distributorId}`;

      setState((prev) => {
        const updatedProducts = prev.products.map((p) => {
          const hit = lines.find((l) => l.productId === p.id);
          return hit ? { ...p, stock: Math.max(0, p.stock - hit.quantity) } : p;
        });

        const distMap = { ...(prev.inventoryBuckets.distributorStock[payload.distributorId] || {}) };
        lines.forEach((l) => {
          distMap[l.productId] = (distMap[l.productId] || 0) + l.quantity;
        });

        const newMovements: StockMovement[] = lines.flatMap((l) => [
          {
            id: makeId('mv'),
            date: payload.date,
            productId: l.productId,
            productName: l.productName,
            bucket: 'bakery',
            changeQty: -l.quantity,
            type: 'loading',
            referenceNo: note.noteNo,
            reason: `Loaded to ${state.distributors.find((d) => d.id === payload.distributorId)?.name || 'van'}`,
            createdAt: note.createdAt,
          },
          {
            id: makeId('mv'),
            date: payload.date,
            productId: l.productId,
            productName: l.productName,
            bucket: bucketKey,
            changeQty: l.quantity,
            type: 'loading',
            referenceNo: note.noteNo,
            reason: `Morning van load ${note.noteNo}`,
            createdAt: note.createdAt,
          },
        ]);

        return {
          ...prev,
          products: updatedProducts,
          stockLoadings: [note, ...prev.stockLoadings],
          stockMovements: [...newMovements, ...prev.stockMovements],
          inventoryBuckets: {
            ...prev.inventoryBuckets,
            distributorStock: {
              ...prev.inventoryBuckets.distributorStock,
              [payload.distributorId]: distMap,
            },
          },
        };
      });

      notify(`Morning loading note ${note.noteNo} created.`);
      return { ok: true, note };
    },
    [state.products, state.distributors, notify]
  );

  const createDelivery = useCallback(
    (payload: {
      distributorId: string;
      shopId: string;
      date: string;
      items: { productId: string; quantity: number }[];
      paymentMethod: PaymentMethod;
      amountPaid: number;
      notes?: string;
    }) => {
      const validItems = payload.items.filter((i) => i.quantity > 0);
      if (validItems.length === 0) return { ok: false, error: 'Add at least one product.' };

      const shop = state.shops.find((s) => s.id === payload.shopId);
      if (!shop) return { ok: false, error: 'Select a valid shop.' };

      const distStock = state.inventoryBuckets.distributorStock[payload.distributorId] || {};
      for (const item of validItems) {
        const prod = state.products.find((p) => p.id === item.productId);
        if (!prod) return { ok: false, error: 'Product not found.' };
        const avail = distStock[item.productId] || 0;
        if (item.quantity > avail) {
          return {
            ok: false,
            error: `Insufficient distributor stock for ${prod.name}. Van stock: ${avail}.`,
          };
        }
      }

      const lines = validItems.map((i) => {
        const prod = state.products.find((p) => p.id === i.productId)!;
        const priceInfo = resolveEffectivePrice(prod, state.discountRules, payload.date, shop.id);
        return buildDeliveryLine(prod, i.quantity, priceInfo);
      });

      const grossTotal = roundCurrency(lines.reduce((s, l) => s + l.grossLineTotal, 0));
      const totalDiscount = roundCurrency(lines.reduce((s, l) => s + l.discountLineTotal, 0));
      const invoiceSubtotal = roundCurrency(grossTotal - totalDiscount);
      const totalProductionCost = roundCurrency(lines.reduce((s, l) => s + l.unitProductionCost * l.quantity, 0));

      let safePaid = 0;
      if (payload.paymentMethod === 'cash' || payload.paymentMethod === 'bank_transfer') {
        safePaid = invoiceSubtotal;
      } else if (payload.paymentMethod === 'partial') {
        safePaid = Math.min(invoiceSubtotal, Math.max(0, roundCurrency(payload.amountPaid)));
      }
      const balanceDue = roundCurrency(invoiceSubtotal - safePaid);

      const invoice: DeliveryInvoice = {
        id: makeId('inv'),
        invoiceNo: `INV-${Math.floor(2000 + Math.random() * 7999)}`,
        date: payload.date,
        time: getNowTime(),
        distributorId: payload.distributorId,
        shopId: shop.id,
        routeId: shop.routeId,
        lines,
        grossTotal,
        totalDiscount,
        invoiceSubtotal,
        returnDeduction: 0,
        netPayable: invoiceSubtotal,
        amountPaid: safePaid,
        balanceDue,
        paymentMethod: payload.paymentMethod,
        totalProductionCost,
        notes: payload.notes,
        createdAt: new Date().toISOString(),
      };

      const bucketKey: StockMovement['bucket'] = `van:${payload.distributorId}`;

      setState((prev) => {
        const distMap = { ...(prev.inventoryBuckets.distributorStock[payload.distributorId] || {}) };
        lines.forEach((l) => {
          distMap[l.productId] = Math.max(0, (distMap[l.productId] || 0) - l.quantity);
        });

        const updatedShops = prev.shops.map((s) =>
          s.id === shop.id ? { ...s, outstandingBalance: roundCurrency(s.outstandingBalance + balanceDue) } : s
        );

        const newPayments = [...prev.payments];
        if (safePaid > 0) {
          newPayments.unshift({
            id: makeId('pay'),
            receiptNo: `RCP-${Math.floor(4000 + Math.random() * 5999)}`,
            date: payload.date,
            time: invoice.time,
            shopId: shop.id,
            distributorId: payload.distributorId,
            invoiceId: invoice.id,
            invoiceNo: invoice.invoiceNo,
            amount: safePaid,
            method: payload.paymentMethod === 'bank_transfer' ? 'bank_transfer' : 'cash',
            createdAt: invoice.createdAt,
          });
        }

        const newMovements: StockMovement[] = lines.map((l) => ({
          id: makeId('mv'),
          date: payload.date,
          productId: l.productId,
          productName: l.productName,
          bucket: bucketKey,
          changeQty: -l.quantity,
          type: 'delivery',
          referenceNo: invoice.invoiceNo,
          reason: `Delivered to ${shop.name}`,
          createdAt: invoice.createdAt,
        }));

        return {
          ...prev,
          deliveries: [invoice, ...prev.deliveries],
          shops: updatedShops,
          payments: newPayments,
          stockMovements: [...newMovements, ...prev.stockMovements],
          inventoryBuckets: {
            ...prev.inventoryBuckets,
            distributorStock: {
              ...prev.inventoryBuckets.distributorStock,
              [payload.distributorId]: distMap,
            },
          },
        };
      });

      notify(`Invoice ${invoice.invoiceNo} created (${shop.name}).`);
      return { ok: true, invoice };
    },
    [state.shops, state.products, state.discountRules, state.inventoryBuckets, notify]
  );

  const createReturn = useCallback(
    (payload: {
      invoiceId: string;
      date: string;
      items: { productId: string; quantity: number; classification: ReturnClassification }[];
      notes?: string;
    }) => {
      const invoice = state.deliveries.find((d) => d.id === payload.invoiceId);
      if (!invoice) return { ok: false, error: 'Original delivery invoice not found.' };

      const validItems = payload.items.filter((i) => i.quantity > 0);
      if (validItems.length === 0) return { ok: false, error: 'Enter a return quantity greater than 0.' };

      // Check remaining returnable qty to prevent duplicate or excess returns
      const rLines: ReturnLine[] = [];
      for (const item of validItems) {
        const line = invoice.lines.find((l) => l.productId === item.productId);
        if (!line) return { ok: false, error: 'Product does not belong to selected invoice.' };
        const remaining = line.quantity - line.returnedQty;
        if (item.quantity > remaining) {
          return {
            ok: false,
            error: `Cannot return ${item.quantity} of ${line.productName}. Maximum returnable: ${remaining}.`,
          };
        }
        const qty = Math.floor(item.quantity);
        const customerAdjustment = roundCurrency(qty * line.effectiveUnitPrice);
        const productionCostValue = roundCurrency(qty * line.unitProductionCost);
        const writeOffLoss = isWriteOffClassification(item.classification) ? productionCostValue : 0;

        rLines.push({
          productId: line.productId,
          productName: line.productName,
          quantity: qty,
          classification: item.classification,
          originalEffectiveUnitPrice: line.effectiveUnitPrice,
          originalStandardUnitPrice: line.standardUnitPrice,
          originalUnitDiscount: line.unitDiscountAmount,
          originalUnitProductionCost: line.unitProductionCost,
          customerAdjustment,
          productionCostValue,
          writeOffLoss,
        });
      }

      const totalCustomerAdjustment = roundCurrency(rLines.reduce((s, l) => s + l.customerAdjustment, 0));
      const totalProductionCostReturned = roundCurrency(rLines.reduce((s, l) => s + l.productionCostValue, 0));
      const totalWriteOffLoss = roundCurrency(rLines.reduce((s, l) => s + l.writeOffLoss, 0));

      const note: ReturnNote = {
        id: makeId('ret'),
        returnNo: `RET-${Math.floor(3000 + Math.random() * 6999)}`,
        date: payload.date,
        time: getNowTime(),
        distributorId: invoice.distributorId,
        shopId: invoice.shopId,
        invoiceId: invoice.id,
        invoiceNo: invoice.invoiceNo,
        lines: rLines,
        totalCustomerAdjustment,
        totalProductionCostReturned,
        totalWriteOffLoss,
        notes: payload.notes,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        const reusable = { ...prev.inventoryBuckets.reusableReturn };
        const pending = { ...prev.inventoryBuckets.pendingInspection };
        const damaged = { ...prev.inventoryBuckets.damagedExpired };
        const newMovements: StockMovement[] = [];

        rLines.forEach((l) => {
          let targetBucket: StockMovement['bucket'] = 'damaged_expired';
          if (l.classification === 'unsold_reusable') {
            reusable[l.productId] = (reusable[l.productId] || 0) + l.quantity;
            targetBucket = 'reusable_return';
          } else if (l.classification === 'pending_inspection') {
            pending[l.productId] = (pending[l.productId] || 0) + l.quantity;
            targetBucket = 'pending_inspection';
          } else {
            damaged[l.productId] = (damaged[l.productId] || 0) + l.quantity;
            targetBucket = 'damaged_expired';
          }

          newMovements.push({
            id: makeId('mv'),
            date: payload.date,
            productId: l.productId,
            productName: l.productName,
            bucket: targetBucket,
            changeQty: l.quantity,
            type: 'return',
            referenceNo: note.returnNo,
            reason: `Return (${l.classification.replace(/_/g, ' ')}) from ${invoice.invoiceNo}`,
            createdAt: note.createdAt,
          });
        });

        const updatedDeliveries = prev.deliveries.map((d) => {
          if (d.id !== invoice.id) return d;
          const updatedLines = d.lines.map((dl) => {
            const match = rLines.find((rl) => rl.productId === dl.productId);
            return match ? { ...dl, returnedQty: dl.returnedQty + match.quantity } : dl;
          });
          const newReturnDed = roundCurrency(d.returnDeduction + totalCustomerAdjustment);
          const newNetPayable = roundCurrency(Math.max(0, d.invoiceSubtotal - newReturnDed));
          const newBalanceDue = roundCurrency(Math.max(0, newNetPayable - d.amountPaid));
          return {
            ...d,
            lines: updatedLines,
            returnDeduction: newReturnDed,
            netPayable: newNetPayable,
            balanceDue: newBalanceDue,
          };
        });

        const updatedShops = prev.shops.map((s) =>
          s.id === invoice.shopId
            ? { ...s, outstandingBalance: roundCurrency(Math.max(0, s.outstandingBalance - totalCustomerAdjustment)) }
            : s
        );

        return {
          ...prev,
          deliveries: updatedDeliveries,
          returns: [note, ...prev.returns],
          shops: updatedShops,
          stockMovements: [...newMovements, ...prev.stockMovements],
          inventoryBuckets: {
            ...prev.inventoryBuckets,
            reusableReturn: reusable,
            pendingInspection: pending,
            damagedExpired: damaged,
          },
        };
      });

      notify(`Return note ${note.returnNo} recorded for ${invoice.invoiceNo}.`);
      return { ok: true, note };
    },
    [state.deliveries, notify]
  );

  const upsertDiscount = useCallback(
    (rule: Omit<DiscountRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        if (rule.id) {
          return {
            ...prev,
            discountRules: prev.discountRules.map((d) =>
              d.id === rule.id ? { ...d, ...rule, id: d.id, updatedAt: now } : d
            ),
          };
        }
        return {
          ...prev,
          discountRules: [{ ...rule, id: makeId('disc'), createdAt: now, updatedAt: now }, ...prev.discountRules],
        };
      });
      notify(rule.id ? 'Discount rule updated.' : 'New special discount created.');
    },
    [notify]
  );

  const toggleDiscountActive = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      discountRules: prev.discountRules.map((d) => (d.id === id ? { ...d, active: !d.active } : d)),
    }));
  }, []);

  const deleteDiscount = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      discountRules: prev.discountRules.filter((d) => d.id !== id),
    }));
    notify('Discount rule removed.', 'info');
  }, [notify]);

  const recordPayment = useCallback(
    (payload: {
      shopId: string;
      invoiceId?: string;
      distributorId?: string;
      amount: number;
      method: 'cash' | 'bank_transfer';
      date: string;
      reference?: string;
      notes?: string;
    }) => {
      if (payload.amount <= 0) return { ok: false, error: 'Payment amount must be greater than zero.' };
      const shop = state.shops.find((s) => s.id === payload.shopId);
      if (!shop) return { ok: false, error: 'Select a valid shop.' };

      const amount = roundCurrency(payload.amount);
      const linkedInv = payload.invoiceId
        ? state.deliveries.find((d) => d.id === payload.invoiceId)
        : undefined;

      const receipt: PaymentRecord = {
        id: makeId('pay'),
        receiptNo: `RCP-${Math.floor(4000 + Math.random() * 5999)}`,
        date: payload.date,
        time: getNowTime(),
        shopId: shop.id,
        distributorId: payload.distributorId ?? shop.distributorId,
        invoiceId: linkedInv?.id,
        invoiceNo: linkedInv?.invoiceNo,
        amount,
        method: payload.method,
        reference: payload.reference,
        notes: payload.notes,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        const updatedShops = prev.shops.map((s) =>
          s.id === shop.id
            ? { ...s, outstandingBalance: roundCurrency(Math.max(0, s.outstandingBalance - amount)) }
            : s
        );
        const updatedDeliveries = linkedInv
          ? prev.deliveries.map((d) => {
              if (d.id !== linkedInv.id) return d;
              const newPaid = roundCurrency(d.amountPaid + amount);
              return {
                ...d,
                amountPaid: newPaid,
                balanceDue: roundCurrency(Math.max(0, d.netPayable - newPaid)),
              };
            })
          : prev.deliveries;

        return {
          ...prev,
          payments: [receipt, ...prev.payments],
          shops: updatedShops,
          deliveries: updatedDeliveries,
        };
      });

      notify(`Payment receipt ${receipt.receiptNo} recorded (${shop.name}).`);
      return { ok: true, receipt };
    },
    [state.shops, state.deliveries, notify]
  );

  const recordPurchase = useCallback(
    (payload: Omit<PurchaseRecord, 'id' | 'purchaseNo' | 'createdAt'>) => {
      const rec: PurchaseRecord = {
        ...payload,
        id: makeId('pur'),
        purchaseNo: `PUR-${Math.floor(200 + Math.random() * 799)}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, purchases: [rec, ...prev.purchases] }));
      notify(`Purchase record ${rec.purchaseNo} saved.`);
    },
    [notify]
  );

  const completeSettlement = useCallback(
    (payload: {
      distributorId: string;
      date: string;
      actualCash: number;
      returnedItems: { productId: string; quantity: number }[];
      notes?: string;
    }) => {
      const duplicate = state.settlements.find(
        (s) => s.distributorId === payload.distributorId && s.date === payload.date
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Settlement already completed for this distributor on ${payload.date} (${duplicate.settlementNo}). Duplicate settlements are blocked.`,
        };
      }

      const dayLoadings = state.stockLoadings.filter(
        (l) => l.distributorId === payload.distributorId && l.date === payload.date
      );
      const dayInvs = state.deliveries.filter(
        (d) => d.distributorId === payload.distributorId && d.date === payload.date
      );
      const dayRets = state.returns.filter(
        (r) => r.distributorId === payload.distributorId && r.date === payload.date
      );
      const dayCashPays = state.payments.filter(
        (p) => p.distributorId === payload.distributorId && p.date === payload.date && p.method === 'cash'
      );

      const loadedQty = dayLoadings.reduce((s, l) => s + l.lines.reduce((a, x) => a + x.quantity, 0), 0);
      const deliveredQty = dayInvs.reduce((s, inv) => s + inv.lines.reduce((a, l) => a + l.quantity, 0), 0);
      const returnedFromShopsQty = dayRets.reduce((s, r) => s + r.lines.reduce((a, l) => a + l.quantity, 0), 0);
      const distStock = state.inventoryBuckets.distributorStock[payload.distributorId] || {};
      const remainingVanQty = Object.values(distStock).reduce((s, q) => s + q, 0);
      const unloaded = payload.returnedItems
        .map((i) => ({ productId: i.productId, quantity: Math.floor(i.quantity) }))
        .filter((i) => i.quantity > 0);
      const excess = unloaded.find((i) => i.quantity > (distStock[i.productId] || 0));
      if (excess) {
        const name = state.products.find((p) => p.id === excess.productId)?.name || 'this product';
        return { ok: false, error: `Only ${distStock[excess.productId] || 0} of ${name} left on the van.` };
      }

      const grossDistributionValue = roundCurrency(dayInvs.reduce((s, i) => s + i.grossTotal, 0));
      const totalDiscounts = roundCurrency(dayInvs.reduce((s, i) => s + i.totalDiscount, 0));
      const returnNoteValue = roundCurrency(dayRets.reduce((s, r) => s + r.totalCustomerAdjustment, 0));
      const netSalesRevenue = roundCurrency(grossDistributionValue - totalDiscounts - returnNoteValue);

      const expectedCash = roundCurrency(dayCashPays.reduce((s, p) => s + p.amount, 0));
      const actualCash = roundCurrency(payload.actualCash);
      const cashDifference = roundCurrency(actualCash - expectedCash);
      const creditSales = roundCurrency(dayInvs.reduce((s, i) => s + i.balanceDue, 0));
      const creditPaymentsCollected = roundCurrency(
        dayCashPays.filter((p) => !dayInvs.some((i) => i.id === p.invoiceId)).reduce((s, p) => s + p.amount, 0)
      );
      const returnProductionCostLoss = roundCurrency(dayRets.reduce((s, r) => s + r.totalWriteOffLoss, 0));

      const settlement: DailySettlement = {
        id: makeId('set'),
        settlementNo: `STL-${Math.floor(7000 + Math.random() * 2999)}`,
        date: payload.date,
        distributorId: payload.distributorId,
        loadedQty,
        deliveredQty,
        returnedFromShopsQty,
        remainingVanQty,
        stockReturnedToBakeryQty: unloaded.reduce((s, i) => s + i.quantity, 0),
        grossDistributionValue,
        totalDiscounts,
        returnNoteValue,
        netSalesRevenue,
        cashSales: roundCurrency(expectedCash - creditPaymentsCollected),
        creditSales,
        creditPaymentsCollected,
        expectedCash,
        actualCash,
        cashDifference,
        returnProductionCostLoss,
        status: 'completed',
        notes: payload.notes,
        createdAt: new Date().toISOString(),
      };

      // Goods left on the van go back into bakery stock, each logged in both places.
      const movements: StockMovement[] = unloaded.flatMap((i) => {
        const entry = (bucket: StockMovement['bucket'], changeQty: number): StockMovement => ({
          id: makeId('mv'),
          date: payload.date,
          productId: i.productId,
          productName: state.products.find((p) => p.id === i.productId)?.name || i.productId,
          bucket,
          changeQty,
          type: 'settlement',
          referenceNo: settlement.settlementNo,
          reason: 'Unsold van stock returned to bakery',
          createdAt: settlement.createdAt,
        });
        return [entry('bakery', i.quantity), entry(`van:${payload.distributorId}`, -i.quantity)];
      });
      const back = new Map(unloaded.map((i) => [i.productId, i.quantity]));

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (back.has(p.id) ? { ...p, stock: p.stock + back.get(p.id)! } : p)),
        inventoryBuckets: {
          ...prev.inventoryBuckets,
          distributorStock: {
            ...prev.inventoryBuckets.distributorStock,
            [payload.distributorId]: Object.fromEntries(
              Object.entries(prev.inventoryBuckets.distributorStock[payload.distributorId] || {}).map(([id, q]) => [
                id,
                Math.max(0, q - (back.get(id) || 0)),
              ])
            ),
          },
        },
        stockMovements: [...movements, ...prev.stockMovements],
        settlements: [settlement, ...prev.settlements],
        stockLoadings: prev.stockLoadings.map((l) =>
          l.distributorId === payload.distributorId && l.date === payload.date
            ? { ...l, status: 'settled' }
            : l
        ),
      }));

      notify(`Daily settlement ${settlement.settlementNo} completed.`);
      return { ok: true, settlement };
    },
    [state, notify]
  );

  const adjustStock = useCallback(
    (payload: { productId: string; bucket: StockMovement['bucket']; changeQty: number; reason: string }) => {
      if (!payload.reason.trim()) return { ok: false, error: 'A mandatory reason is required for stock adjustments.' };
      const prod = state.products.find((p) => p.id === payload.productId);
      if (!prod) return { ok: false, error: 'Product not found.' };
      if (payload.changeQty === 0) return { ok: false, error: 'Adjustment quantity cannot be zero.' };

      const mv: StockMovement = {
        id: makeId('mv'),
        date: getTodayColombo(),
        productId: prod.id,
        productName: prod.name,
        bucket: payload.bucket,
        changeQty: Math.floor(payload.changeQty),
        type: 'adjustment',
        referenceNo: `ADJ-${Math.floor(100 + Math.random() * 899)}`,
        reason: payload.reason.trim(),
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        const products =
          payload.bucket === 'bakery'
            ? prev.products.map((p) =>
                p.id === prod.id ? { ...p, stock: Math.max(0, p.stock + mv.changeQty) } : p
              )
            : prev.products;
        const reusable = { ...prev.inventoryBuckets.reusableReturn };
        const pending = { ...prev.inventoryBuckets.pendingInspection };
        const damaged = { ...prev.inventoryBuckets.damagedExpired };
        const distStock = { ...prev.inventoryBuckets.distributorStock };

        if (payload.bucket === 'reusable_return') reusable[prod.id] = Math.max(0, (reusable[prod.id] || 0) + mv.changeQty);
        if (payload.bucket === 'pending_inspection') pending[prod.id] = Math.max(0, (pending[prod.id] || 0) + mv.changeQty);
        if (payload.bucket === 'damaged_expired') damaged[prod.id] = Math.max(0, (damaged[prod.id] || 0) + mv.changeQty);
        if (payload.bucket.startsWith('van:')) {
          const distId = payload.bucket.slice(4);
          const van = distStock[distId] || {};
          distStock[distId] = { ...van, [prod.id]: Math.max(0, (van[prod.id] || 0) + mv.changeQty) };
        }

        return {
          ...prev,
          products,
          stockMovements: [mv, ...prev.stockMovements],
          inventoryBuckets: { reusableReturn: reusable, pendingInspection: pending, damagedExpired: damaged, distributorStock: distStock },
        };
      });

      notify(`Stock adjusted for ${prod.name} (${mv.changeQty > 0 ? '+' : ''}${mv.changeQty}).`);
      return { ok: true };
    },
    [state.products, notify]
  );

  const reclassifyPendingReturn = useCallback(
    (payload: { productId: string; quantity: number; target: 'reusable_return' | 'damaged_expired'; reason: string }) => {
      const avail = state.inventoryBuckets.pendingInspection[payload.productId] || 0;
      if (payload.quantity <= 0 || payload.quantity > avail) {
        return { ok: false, error: `Invalid quantity. Pending inspection stock: ${avail}.` };
      }
      const prod = state.products.find((p) => p.id === payload.productId);
      if (!prod) return { ok: false, error: 'Product not found.' };

      const mv: StockMovement = {
        id: makeId('mv'),
        date: getTodayColombo(),
        productId: prod.id,
        productName: prod.name,
        bucket: payload.target,
        changeQty: Math.floor(payload.quantity),
        type: 'reclassify',
        referenceNo: `RCL-${Math.floor(100 + Math.random() * 899)}`,
        reason: payload.reason || `Reclassified from pending to ${payload.target.replace('_', ' ')}`,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        const pending = { ...prev.inventoryBuckets.pendingInspection };
        pending[prod.id] = Math.max(0, (pending[prod.id] || 0) - mv.changeQty);
        const reusable = { ...prev.inventoryBuckets.reusableReturn };
        const damaged = { ...prev.inventoryBuckets.damagedExpired };
        if (payload.target === 'reusable_return') {
          reusable[prod.id] = (reusable[prod.id] || 0) + mv.changeQty;
        } else {
          damaged[prod.id] = (damaged[prod.id] || 0) + mv.changeQty;
        }
        return {
          ...prev,
          stockMovements: [mv, ...prev.stockMovements],
          inventoryBuckets: { ...prev.inventoryBuckets, pendingInspection: pending, reusableReturn: reusable, damagedExpired: damaged },
        };
      });
      notify(`Reclassified ${mv.changeQty} ${prod.name} from pending inspection.`);
      return { ok: true };
    },
    [state.inventoryBuckets, state.products, notify]
  );

  return (
    <ERPContext.Provider
      value={{
        state,
        toasts,
        notify,
        dismissToast,
        printDoc,
        openPrint: setPrintDoc,
        closePrint: () => setPrintDoc(null),
        updateSettings,
        clearAllData,
        restoreBackup,
        removeProduct,
        removeDistributor,
        removeRoute,
        removeShop,
        upsertProduct,
        toggleProductActive,
        recordProduction,
        upsertDistributor,
        upsertRoute,
        upsertShop,
        createStockLoading,
        createDelivery,
        createReturn,
        upsertDiscount,
        toggleDiscountActive,
        deleteDiscount,
        recordPayment,
        recordPurchase,
        completeSettlement,
        adjustStock,
        reclassifyPendingReturn,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};

export function useERP() {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used within ERPProvider');
  return ctx;
}
