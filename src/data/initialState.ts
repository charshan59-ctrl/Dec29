import type { BusinessSettings, ERPState } from '../types/erp';

const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'Dilan Bake House',
  tagline: 'Freshness Baked Daily in Kuruwita',
  address: 'Theppanawa, Kuruwita, Sri Lanka',
  phone: '+94 76 287 2760',
  email: '',
  currency: 'LKR',
  timezone: 'Asia/Colombo',
  invoiceFooter: 'Thank you for your business!',
  showLogoOnInvoice: true,
  defaultPrinterFormat: '80mm',
  language: 'en',
  theme: 'light',
  activeRole: 'admin',
  activeDistributorId: '',
  logoUrl: '/assets/branding/dilan-bake-house-logo.png',
};

/** A clean workspace: no products, people, shops or transactions. */
export function createEmptyState(settings: Partial<BusinessSettings> = {}): ERPState {
  return {
    version: 2,
    products: [],
    discountRules: [],
    distributors: [],
    routes: [],
    shops: [],
    productions: [],
    stockLoadings: [],
    deliveries: [],
    returns: [],
    payments: [],
    purchases: [],
    settlements: [],
    stockMovements: [],
    inventoryBuckets: { reusableReturn: {}, pendingInspection: {}, damagedExpired: {}, distributorStock: {} },
    settings: { ...DEFAULT_SETTINGS, ...settings, activeDistributorId: '' },
  };
}
