import type { Transaction } from '../types/finance';

export function formatPKR(n: number): string {
  return 'Rs. ' + Math.round(n).toLocaleString('en-US');
}

export function monthsBetweenNow(targetDateStr: string): number {
  const now = new Date('2026-12-08T00:00:00');
  const target = new Date(targetDateStr + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return 1;
  const diffMonths =
    (target.getFullYear() - now.getFullYear()) * 12 +
    (target.getMonth() - now.getMonth());
  return Math.max(1, diffMonths);
}

export function downloadTransactionsCsv(list: Transaction[], filename = 'smartfin-transactions.csv'): void {
  const rows: (string | number)[][] = [
    ['Title', 'Type', 'Category', 'Method', 'Date', 'Amount (PKR)', 'Notes'],
    ...list.map((t) => [t.title, t.type, t.category, t.method, t.date, t.amount, t.notes || '']),
  ];
  const csv = rows
    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return fallback;
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
