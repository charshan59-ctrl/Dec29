export type Language = 'en' | 'si';
export type ThemeMode = 'light' | 'dark';
export type UserRole = 'admin' | 'distributor' | 'staff';
export type PrinterFormat = 'a4' | '80mm' | '58mm';

export type ProductCategory = 'Bread' | 'Buns' | 'Cakes' | 'Rolls & Pastries' | 'Sweet Items';

export type ReturnClassification =
  | 'unsold_reusable'
  | 'damaged'
  | 'expired'
  | 'unsold_non_reusable'
  | 'pending_inspection';

export type DiscountType = 'fixed' | 'percentage';

export interface Product {
  id: string;
  code: string;
  name: string;
  nameSi: string;
  category: ProductCategory;
  productionCost: number; // Manual production cost (LKR)
  sellingPrice: number; // Standard wholesale selling price (LKR)
  retailPrice?: number; // Optional MRP / retail price (LKR)
  unit: string;
  stock: number; // Main bakery available stock
  image: string;
  active: boolean;
  defaultDiscountType?: DiscountType;
  defaultDiscountValue?: number;
}

export interface DiscountRule {
  id: string;
  productId: string;
  shopId?: string; // Optional shop-specific override
  type: DiscountType;
  value: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  active: boolean;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Distributor {
  id: string;
  code: string;
  name: string;
  nameSi: string;
  phone: string;
  vehicleNo: string;
  routeIds: string[];
  active: boolean;
}

export interface Route {
  id: string;
  code: string;
  name: string;
  nameSi: string;
  distributorId: string;
  description: string;
}

export interface Shop {
  id: string;
  code: string;
  name: string;
  ownerName: string;
  phone: string;
  address: string;
  routeId: string;
  distributorId: string;
  creditLimit: number;
  outstandingBalance: number;
  active: boolean;
}

export interface ProductionRecord {
  id: string;
  batchNo: string;
  date: string; // YYYY-MM-DD
  productId: string;
  productName: string;
  quantity: number;
  unitProductionCost: number; // Snapshot at production time
  totalCost: number;
  notes?: string;
  createdAt: string;
}

export interface StockLoadingLine {
  productId: string;
  productName: string;
  quantity: number;
  unitProductionCost: number; // Snapshot
  unitSellingPrice: number; // Snapshot
}

export interface StockLoadingNote {
  id: string;
  noteNo: string;
  date: string; // YYYY-MM-DD
  time: string;
  distributorId: string;
  lines: StockLoadingLine[];
  totalProductionCost: number;
  totalSellingValue: number;
  status: 'active' | 'settled';
  createdAt: string;
}

export interface DeliveryLine {
  productId: string;
  productName: string;
  quantity: number;
  returnedQty: number;
  standardUnitPrice: number; // Snapshot before discount
  discountType: DiscountType | null;
  discountValue: number;
  unitDiscountAmount: number; // Actual LKR discount per unit
  effectiveUnitPrice: number; // Snapshot price after discount
  unitProductionCost: number; // Snapshot production cost
  grossLineTotal: number; // standardUnitPrice * quantity
  discountLineTotal: number; // unitDiscountAmount * quantity
  netLineTotal: number; // effectiveUnitPrice * quantity
}

export type PaymentMethod = 'cash' | 'bank_transfer' | 'credit' | 'partial';

export interface DeliveryInvoice {
  id: string;
  invoiceNo: string;
  date: string;
  time: string;
  distributorId: string;
  shopId: string;
  routeId: string;
  lines: DeliveryLine[];
  grossTotal: number; // Sum of grossLineTotal
  totalDiscount: number; // Sum of discountLineTotal
  invoiceSubtotal: number; // Sum of netLineTotal (before returns)
  returnDeduction: number; // Total return note deductions linked to this invoice
  netPayable: number; // invoiceSubtotal - returnDeduction
  amountPaid: number;
  balanceDue: number;
  paymentMethod: PaymentMethod;
  totalProductionCost: number; // Sum of unitProductionCost * quantity
  notes?: string;
  createdAt: string;
}

export interface ReturnLine {
  productId: string;
  productName: string;
  quantity: number;
  classification: ReturnClassification;
  originalEffectiveUnitPrice: number; // Snapshot from invoice
  originalStandardUnitPrice: number;
  originalUnitDiscount: number;
  originalUnitProductionCost: number; // Snapshot from invoice
  customerAdjustment: number; // quantity * originalEffectiveUnitPrice
  productionCostValue: number; // quantity * originalUnitProductionCost
  writeOffLoss: number; // productionCostValue if damaged/expired/non-reusable, else 0
}

export interface ReturnNote {
  id: string;
  returnNo: string;
  date: string;
  time: string;
  distributorId: string;
  shopId: string;
  invoiceId: string;
  invoiceNo: string;
  lines: ReturnLine[];
  totalCustomerAdjustment: number;
  totalProductionCostReturned: number;
  totalWriteOffLoss: number;
  notes?: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  date: string;
  time: string;
  shopId: string;
  distributorId?: string;
  invoiceId?: string;
  invoiceNo?: string;
  amount: number;
  method: 'cash' | 'bank_transfer';
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface PurchaseRecord {
  id: string;
  purchaseNo: string;
  date: string;
  supplier: string;
  category: string;
  description: string;
  amount: number;
  paymentMethod: 'cash' | 'bank_transfer' | 'credit';
  createdAt: string;
}

export interface DailySettlement {
  id: string;
  settlementNo: string;
  date: string;
  distributorId: string;
  loadedQty: number;
  deliveredQty: number;
  returnedFromShopsQty: number;
  remainingVanQty: number;
  stockReturnedToBakeryQty: number;
  grossDistributionValue: number;
  totalDiscounts: number;
  returnNoteValue: number;
  netSalesRevenue: number;
  cashSales: number;
  creditSales: number;
  creditPaymentsCollected: number;
  expectedCash: number;
  actualCash: number;
  cashDifference: number;
  returnProductionCostLoss: number;
  status: 'completed';
  notes?: string;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  date: string;
  productId: string;
  productName: string;
  bucket:
    | 'bakery'
    | 'distributor_1'
    | 'distributor_2'
    | 'reusable_return'
    | 'pending_inspection'
    | 'damaged_expired';
  changeQty: number;
  type: 'production' | 'loading' | 'delivery' | 'return' | 'adjustment' | 'settlement' | 'reclassify';
  referenceNo: string;
  reason: string;
  createdAt: string;
}

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  currency: string;
  timezone: string;
  invoiceFooter: string;
  showLogoOnInvoice: boolean;
  defaultPrinterFormat: PrinterFormat;
  language: Language;
  theme: ThemeMode;
  activeRole: UserRole;
  activeDistributorId: string;
  logoUrl: string;
}

export interface InventoryBuckets {
  reusableReturn: Record<string, number>;
  pendingInspection: Record<string, number>;
  damagedExpired: Record<string, number>;
  distributorStock: Record<string, Record<string, number>>; // distributorId -> productId -> qty
}

export interface ERPState {
  version: number;
  products: Product[];
  discountRules: DiscountRule[];
  distributors: Distributor[];
  routes: Route[];
  shops: Shop[];
  productions: ProductionRecord[];
  stockLoadings: StockLoadingNote[];
  deliveries: DeliveryInvoice[];
  returns: ReturnNote[];
  payments: PaymentRecord[];
  purchases: PurchaseRecord[];
  settlements: DailySettlement[];
  stockMovements: StockMovement[];
  inventoryBuckets: InventoryBuckets;
  settings: BusinessSettings;
}
