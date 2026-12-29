import { createInitialSeedState } from '../data/seedData';
import type { ERPState } from '../types/erp';

const STORAGE_KEY = 'dilan_bake_house_erp_v1';

export function loadERPState(): ERPState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as ERPState;
    if (!parsed || !parsed.products || !parsed.settings) {
      throw new Error('Invalid state');
    }
    return parsed;
  } catch {
    const seed = createInitialSeedState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
}

export function saveERPState(state: ERPState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to persist ERP state to LocalStorage:', err);
  }
}

export function resetERPState(): ERPState {
  const seed = createInitialSeedState();
  saveERPState(seed);
  return seed;
}

export function getTodayColombo(): string {
  // Demo anchored cleanly to 2026-12-29 matching the generated 30-day seed window
  return '2026-12-29';
}

export function getNowTime(): string {
  const d = new Date();
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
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
