import { createEmptyState } from '../data/initialState';
import type { BusinessSettings, ERPState } from '../types/erp';

// v2 starts empty. v1 held the old sample dataset and is no longer read.
const STORAGE_KEY = 'dilan_bake_house_erp_v2';

const LIST_KEYS = [
  'products', 'discountRules', 'distributors', 'routes', 'shops', 'productions', 'stockLoadings',
  'deliveries', 'returns', 'payments', 'purchases', 'settlements', 'stockMovements',
] as const;

/** Returns a usable state, or null when the text is not one of our backups. */
export function parseERPState(raw: string): ERPState | null {
  try {
    const parsed = JSON.parse(raw) as ERPState;
    if (!parsed?.settings || !parsed.inventoryBuckets?.distributorStock) return null;
    if (LIST_KEYS.some((k) => !Array.isArray(parsed[k]))) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function loadERPState(): ERPState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return (raw && parseERPState(raw)) || createEmptyState();
  } catch {
    return createEmptyState();
  }
}

/** False when the browser could not store the data (usually: storage is full). */
export function saveERPState(state: ERPState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.error('Failed to persist ERP state to LocalStorage:', err);
    return false;
  }
}

export function clearedState(settings: BusinessSettings): ERPState {
  return createEmptyState(settings);
}

/** Calendar date in Sri Lanka, YYYY-MM-DD. */
export function getTodayColombo(offsetDays = 0): string {
  // Sri Lanka is always UTC+5:30. Fixed arithmetic, because locale date formats differ between browsers.
  return new Date(Date.now() + 5.5 * 3600000 + offsetDays * 86400000).toISOString().slice(0, 10);
}

export function getNowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' });
}

let idCounter = 0;
export function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}-${Math.floor(Math.random() * 1000)}`;
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
