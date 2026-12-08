import React, { useMemo } from 'react';
import type { BudgetLimit, SavingsGoal, Transaction } from '../types/finance';
import { downloadTransactionsCsv, formatPKR } from '../utils/format';

interface ReportsViewProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  goals: SavingsGoal[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  transactions,
  budgets,
  goals,
}) => {
  const stats = useMemo(() => {
    const totalIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const totalExpenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const netSurplus = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? (netSurplus / totalIncome) * 100 : 0;

    const byCategory: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
      });

    const budgetMap = new Map(budgets.map((b) => [b.category, b.limit]));
    const categoryVariance = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, spent]) => {
        const cap = budgetMap.get(cat) ?? 0;
        return {
          category: cat,
          spent,
          cap,
          variance: cap > 0 ? cap - spent : 0,
          share: totalExpenses > 0 ? (spent / totalExpenses) * 100 : 0,
        };
      });

    const byMethod: Record<string, number> = {};
    transactions.forEach((t) => {
      byMethod[t.method] = (byMethod[t.method] || 0) + t.amount;
    });
    const methodRows = Object.entries(byMethod).sort((a, b) => b[1] - a[1]);

    return {
      totalIncome,
      totalExpenses,
      netSurplus,
      savingsRate,
      categoryVariance,
      methodRows,
    };
  }, [transactions, budgets]);

  const exportJsonReport = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      currency: 'PKR',
      summary: {
        totalIncome: stats.totalIncome,
        totalExpenses: stats.totalExpenses,
        netSurplus: stats.netSurplus,
        savingsRatePct: Number(stats.savingsRate.toFixed(1)),
      },
      categoryVariance: stats.categoryVariance,
      goals,
      transactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smartfin-analytics-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="flex-1 p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Reports &amp; analytics
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cash flow ratios, category variance against monthly caps, and payment rail distribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => downloadTransactionsCsv(transactions, 'smartfin-report-ledger.csv')}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={exportJsonReport}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              data_object
            </span>
            <span>Export JSON report</span>
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cumulative income
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-success">
            {formatPKR(stats.totalIncome)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cumulative expenses
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-error dark:text-dark-error">
            {formatPKR(stats.totalExpenses)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Net recorded surplus
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatPKR(stats.netSurplus)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Overall retention ratio
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-info">
            {stats.savingsRate.toFixed(1)}%
          </p>
        </article>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
        {/* Category Variance Table */}
        <article className="lg:col-span-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
          <header className="p-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Expense category variance
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Actual spending compared to allocated monthly category limits
            </p>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Category
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Share
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Actual
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Monthly Cap
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Variance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {stats.categoryVariance.map((row) => (
                  <tr key={row.category}>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {row.category}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {row.share.toFixed(1)}%
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums text-right text-light-on-surface dark:text-dark-on-surface">
                      {formatPKR(row.spent)}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {row.cap > 0 ? formatPKR(row.cap) : '—'}
                    </td>
                    <td
                      className={`px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums text-right ${
                        row.variance >= 0
                          ? 'text-success'
                          : 'text-light-error dark:text-dark-error'
                      }`}
                    >
                      {row.cap > 0
                        ? `${row.variance >= 0 ? '+' : '-'}${formatPKR(Math.abs(row.variance))}`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        {/* Payment Method Breakdown */}
        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Volume by payment method
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total inflow and outflow across rails
            </p>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            {stats.methodRows.map(([method, volume]) => {
              const totalVolume = stats.totalIncome + stats.totalExpenses || 1;
              const pct = Math.round((volume / totalVolume) * 100);
              return (
                <div key={method} className="flex flex-col gap-gutter-xs">
                  <div className="flex items-baseline justify-between gap-gutter-sm">
                    <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {method}
                    </span>
                    <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {formatPKR(volume)} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </section>
    </main>
  );
};
