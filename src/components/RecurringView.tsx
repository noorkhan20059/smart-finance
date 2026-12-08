import React, { useMemo } from 'react';
import type { Transaction } from '../types/finance';
import { formatPKR } from '../utils/format';

interface RecurringViewProps {
  transactions: Transaction[];
  searchQuery: string;
  onLogRecurringNow: (tx: Transaction) => void;
  onToggleRecurring: (id: string) => void;
  onOpenAddRecurring: () => void;
}

export const RecurringView: React.FC<RecurringViewProps> = ({
  transactions,
  searchQuery,
  onLogRecurringNow,
  onToggleRecurring,
  onOpenAddRecurring,
}) => {
  const recurringItems = useMemo(() => {
    return transactions.filter((t) => {
      if (!t.recurring) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.notes || '').toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery]);

  const summary = useMemo(() => {
    const monthlyIncome = recurringItems
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const monthlyExpenses = recurringItems
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return {
      monthlyIncome,
      monthlyExpenses,
      netCommitted: monthlyIncome - monthlyExpenses,
    };
  }, [recurringItems]);

  return (
    <main className="flex-1 p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Recurring commitments
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage repeating monthly income, leases, utility bills, and subscriptions.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddRecurring}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg hover:opacity-90 self-start md:self-auto whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>New recurring entry</span>
        </button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Recurring monthly income
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-success">
            {formatPKR(summary.monthlyIncome)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Fixed monthly bills
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-error dark:text-dark-error">
            {formatPKR(summary.monthlyExpenses)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Committed baseline net
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatPKR(summary.netCommitted)}
          </p>
        </article>
      </section>

      {recurringItems.length === 0 ? (
        <div className="p-gutter-xl rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          No recurring entries found. Mark any transaction as recurring or add a new recurring entry.
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {recurringItems.map((item) => {
            const isInc = item.type === 'income';
            return (
              <article
                key={item.id}
                className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {item.title}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.category} · {item.method} · Monthly
                    </p>
                  </div>
                  <span
                    className={`font-mono text-mono-md tabular-nums shrink-0 ${
                      isInc ? 'text-success' : 'text-light-error dark:text-dark-error'
                    }`}
                  >
                    {isInc ? '+' : '-'}
                    {formatPKR(item.amount)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Last posted: {item.date}
                  </span>
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => onLogRecurringNow(item)}
                      className="px-gutter-sm py-gutter-xs rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md hover:opacity-90 whitespace-nowrap"
                    >
                      Post now
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleRecurring(item.id)}
                      className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:opacity-90 whitespace-nowrap"
                    >
                      Pause
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
};
