import React, { useMemo, useState } from 'react';
import { EXPENSE_CATEGORIES } from '../data/seed';
import type { AppSettings, BudgetLimit, Transaction } from '../types/finance';
import { formatPKR } from '../utils/format';

interface BudgetsViewProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  settings: AppSettings;
  searchQuery: string;
  onUpdateBudget: (category: string, limit: number) => void;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  transactions,
  budgets,
  settings,
  searchQuery,
  onUpdateBudget,
}) => {
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith('2026-12'))
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return map;
  }, [transactions]);

  const budgetRows = useMemo(() => {
    const existingMap = new Map(budgets.map((b) => [b.category, b.limit]));
    return EXPENSE_CATEGORIES.filter((cat) => {
      if (!searchQuery.trim()) return true;
      return cat.toLowerCase().includes(searchQuery.toLowerCase());
    }).map((cat) => {
      const limit = existingMap.get(cat) ?? 15000;
      const spent = spentByCategory[cat] ?? 0;
      const remaining = Math.max(0, limit - spent);
      const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      return { category: cat, limit, spent, remaining, pct };
    });
  }, [budgets, spentByCategory, searchQuery]);

  const totals = useMemo(() => {
    const allocated = budgets.reduce((s, b) => s + b.limit, 0);
    const spent = Object.values(spentByCategory).reduce((s, v) => s + v, 0);
    const remaining = Math.max(0, settings.monthlyBudgetCap - spent);
    return { allocated, spent, remaining };
  }, [budgets, spentByCategory, settings.monthlyBudgetCap]);

  const startEdit = (category: string, currentLimit: number) => {
    setEditingCategory(category);
    setEditValue(String(currentLimit));
  };

  const saveEdit = (category: string) => {
    const num = Number(editValue);
    if (num > 0) {
      onUpdateBudget(category, num);
    }
    setEditingCategory(null);
  };

  return (
    <main className="flex-1 p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Monthly budgets
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Monitor December 2026 category caps against your recorded expenses in PKR.
          </p>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Overall monthly cap
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatPKR(settings.monthlyBudgetCap)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Category allocations
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-primary dark:text-dark-primary">
            {formatPKR(totals.allocated)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Recorded spend (Dec)
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-error dark:text-dark-error">
            {formatPKR(totals.spent)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Remaining headroom
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-success">
            {formatPKR(totals.remaining)}
          </p>
        </article>
      </section>

      {/* Budget Category Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
        {budgetRows.map((row) => {
          const isOver = row.spent > row.limit;
          const isWarning = !isOver && row.pct >= 80;
          const barClass = isOver
            ? 'bg-light-error dark:bg-dark-error'
            : isWarning
              ? 'bg-warning'
              : 'bg-success';
          const statusClass = isOver
            ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
            : isWarning
              ? 'bg-warning-container text-on-warning-container'
              : 'bg-success-container text-on-success-container';
          const statusText = isOver ? 'Over limit' : isWarning ? 'Near limit' : 'On track';

          return (
            <article
              key={row.category}
              className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {row.category}
                </h2>
                <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${statusClass}`}>
                  {statusText}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-baseline justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {formatPKR(row.spent)}
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    of {formatPKR(row.limit)} ({row.pct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, row.pct)}%` }}
                    className={`h-full rounded-full transition-all duration-surface-enter ${barClass}`}
                  />
                </div>
              </div>

              <div className="pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
                {editingCategory === row.category ? (
                  <div className="flex items-center gap-gutter-xs w-full">
                    <input
                      type="number"
                      min={500}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="flex-1 px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(row.category)}
                      className="px-gutter-sm py-gutter-xs rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-high dark:bg-dark-surface-container-high font-label text-label-sm"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isOver
                        ? `${formatPKR(row.spent - row.limit)} over cap`
                        : `${formatPKR(row.remaining)} left`}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEdit(row.category, row.limit)}
                      className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Edit cap
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
};
