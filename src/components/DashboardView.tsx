import React, { useMemo, useState } from 'react';
import type {
  AppSettings,
  BudgetLimit,
  DateFilter,
  DebtItem,
  NavView,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { buildFinancialContext } from '../utils/financeAnalytics';
import { downloadTransactionsCsv, formatPKR } from '../utils/format';

interface DashboardViewProps {
  transactions: Transaction[];
  goals: SavingsGoal[];
  budgets: BudgetLimit[];
  debts: DebtItem[];
  settings: AppSettings;
  searchQuery: string;
  onDeleteTransaction: (id: string) => void;
  onNavigate: (view: NavView) => void;
}

const DATE_FILTERS: { id: DateFilter; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'last_month', label: 'Last month' },
  { id: 'year', label: 'This year' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  transactions,
  goals,
  budgets,
  debts,
  settings,
  searchQuery,
  onDeleteTransaction,
  onNavigate,
}) => {
  const [activeFilter, setActiveFilter] = useState<DateFilter>('month');

  const metrics = useMemo(() => {
    const multiplier =
      activeFilter === 'today'
        ? 0.12
        : activeFilter === 'week'
          ? 0.35
          : activeFilter === 'last_month'
            ? 0.94
            : activeFilter === 'year'
              ? 11.4
              : 1;

    const decTransactions = transactions.filter((t) => t.date.startsWith('2026-12'));
    const baseIncome = decTransactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const baseExpense = decTransactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);

    const income = baseIncome * multiplier;
    const expenses = (baseExpense + 37800) * multiplier;
    const savings = Math.max(0, income - expenses);
    const balance = 1298100 + (baseIncome - baseExpense);
    const budgetCap = settings.monthlyBudgetCap * multiplier;
    const budgetRemaining = Math.max(0, budgetCap - expenses);
    const budgetPct = budgetCap > 0 ? Math.min(100, (expenses / budgetCap) * 100) : 0;
    const rate = income > 0 ? (savings / income) * 100 : 0;

    return {
      income,
      expenses,
      savings,
      balance,
      budgetCap,
      budgetRemaining,
      budgetPct,
      rate,
    };
  }, [transactions, activeFilter, settings.monthlyBudgetCap]);

  const categoryBreakdown = useMemo(() => {
    const catTotals: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
      });
    const entries = Object.entries(catTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const totalExp = entries.reduce((s, e) => s + e[1], 0) || 1;
    return { entries, totalExp };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((t) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.method.toLowerCase().includes(q) ||
          String(t.amount).includes(q)
        );
      })
      .slice(0, 8);
  }, [transactions, searchQuery]);

  const financialContext = useMemo(
    () =>
      buildFinancialContext({
        transactions,
        budgets,
        goals,
        debts,
        settings,
      }),
    [transactions, budgets, goals, debts, settings]
  );



  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const incVals = [310, 315, 328, 320, 319, Math.round(metrics.income / 1000) || 345];
  const expVals = [205, 212, 196, 210, 207, Math.round(metrics.expenses / 1000) || 198];
  const maxVal = Math.max(360, ...incVals, ...expVals);
  const netVals = months.map((_, i) => Math.max(0, incVals[i] - expVals[i]));
  const maxNet = Math.max(160, ...netVals);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayVals = [4.2, 6.8, 3.5, 5.1, 8.4, 7.2, 2.7];

  const colorClasses = [
    'text-light-primary dark:text-dark-primary',
    'text-info',
    'text-warning',
    'text-success',
  ];
  const dotClasses = [
    'bg-light-primary dark:bg-dark-primary',
    'bg-info',
    'bg-warning',
    'bg-success',
  ];

  let donutOffset = 0;

  return (
    <main className="flex-1 p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-section">
      {/* Page Title & Date Filter Bar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Financial overview
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Real-time cash flow, budget pacing, and AI-guided savings insights in PKR.
          </p>
        </div>

        {/* Date Filters */}
        <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="Date range filter">
          {DATE_FILTERS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`px-gutter-sm py-gutter-xs rounded font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-transparent'
                    : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 6 Summary KPI Cards */}
      <section
        aria-label="Financial summary cards"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch"
      >
        {/* Card 1: Total Balance */}
        <article className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total balance
            </h2>
            <span
              className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              account_balance_wallet
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {formatPKR(metrics.balance)}
            </p>
            <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
              +12.4%
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Up from Rs. 1,318,950 last month
          </p>
        </article>

        {/* Card 2: Total Income */}
        <article className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total income
            </h2>
            <span className="material-symbols-outlined text-[20px] text-success" aria-hidden="true">
              trending_up
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {formatPKR(metrics.income)}
            </p>
            <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
              +8.2%
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Salary + freelance retainers
          </p>
        </article>

        {/* Card 3: Total Expenses */}
        <article className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total expenses
            </h2>
            <span
              className="material-symbols-outlined text-[20px] text-light-error dark:text-dark-error"
              aria-hidden="true"
            >
              trending_down
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {formatPKR(metrics.expenses)}
            </p>
            <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
              -4.1%
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Rs. 8,500 lower than last month
          </p>
        </article>

        {/* Card 4: Monthly Savings */}
        <article className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Monthly savings
            </h2>
            <span
              className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              savings
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {formatPKR(metrics.savings)}
            </p>
            <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
              +18.6%
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Allocated across {goals.length} active goals
          </p>
        </article>

        {/* Card 5: Budget Remaining */}
        <article className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Budget remaining
            </h2>
            <span className="material-symbols-outlined text-[20px] text-warning" aria-hidden="true">
              account_balance
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {formatPKR(metrics.budgetRemaining)}
            </p>
            <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm tabular-nums">
              {metrics.budgetPct.toFixed(1)}% used
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Out of {formatPKR(metrics.budgetCap)} monthly cap
          </p>
        </article>

        {/* Card 6: Savings Rate */}
        <article className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Savings rate
            </h2>
            <span className="material-symbols-outlined text-[20px] text-info" aria-hidden="true">
              speed
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {metrics.rate.toFixed(1)}%
            </p>
            <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
              {metrics.rate >= settings.savingsRateTarget ? 'On target' : 'Below target'}
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Target: {settings.savingsRateTarget.toFixed(1)}% monthly savings rate
          </p>
        </article>
      </section>



      {/* Charts Grid (6 Charts) */}
      <section aria-label="Financial analytics charts" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        {/* Chart 1: Income vs Expenses */}
        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Income vs expenses
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                6-month comparative cash flow
              </p>
            </div>
            <div className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-success" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-light-primary dark:bg-dark-primary" />
                Expenses
              </span>
            </div>
          </header>
          <div className="w-full h-52 flex items-end justify-between gap-gutter-sm pt-gutter-md">
            {months.map((m, i) => {
              const ih = Math.round((incVals[i] / maxVal) * 140);
              const eh = Math.round((expVals[i] / maxVal) * 140);
              return (
                <div key={m} className="flex-1 flex flex-col items-center gap-gutter-xs">
                  <div className="w-full flex items-end justify-center gap-1 h-36">
                    <div
                      style={{ height: `${ih}px` }}
                      className="w-3 sm:w-4 rounded-t bg-success transition-opacity hover:opacity-80"
                      title={`${m} Income: Rs. ${incVals[i]}k`}
                    />
                    <div
                      style={{ height: `${eh}px` }}
                      className="w-3 sm:w-4 rounded-t bg-light-primary dark:bg-dark-primary transition-opacity hover:opacity-80"
                      title={`${m} Expense: Rs. ${expVals[i]}k`}
                    />
                  </div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {m}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        {/* Chart 2: Expense Category Breakdown */}
        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Expense categories
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Share of spending by category
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              PKR
            </span>
          </header>
          <div className="flex flex-col sm:flex-row items-center gap-gutter-lg">
            <div className="w-40 h-40 shrink-0 relative flex items-center justify-center">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                {categoryBreakdown.entries.map((e, idx) => {
                  const pct = (e[1] / categoryBreakdown.totalExp) * 100;
                  const dash = `${pct} ${100 - pct}`;
                  const currentOffset = donutOffset;
                  donutOffset += pct;
                  return (
                    <circle
                      key={e[0]}
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      stroke="currentColor"
                      strokeWidth="3.6"
                      strokeDasharray={dash}
                      strokeDashoffset={-currentOffset}
                      className={colorClasses[idx % colorClasses.length]}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total
                </span>
                <span className="font-mono text-mono-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {Math.round(categoryBreakdown.totalExp / 1000)}k
                </span>
              </div>
            </div>
            <div className="flex-1 w-full grid grid-cols-1 gap-gutter-xs">
              {categoryBreakdown.entries.map((e, idx) => (
                <div key={e[0]} className="flex items-center justify-between gap-gutter-sm">
                  <span className="flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                    <span className={`w-2.5 h-2.5 rounded-full ${dotClasses[idx % dotClasses.length]}`} />
                    {e[0]}
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {formatPKR(e[1])}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Chart 3: Monthly Spending Trend */}
        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Monthly spending trend
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Rolling 6-month outflow trajectory
              </p>
            </div>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm">
              -4.1% MoM
            </span>
          </header>
          <div className="w-full h-44">
            <svg
              viewBox="0 0 300 120"
              className="w-full h-full text-light-primary dark:text-dark-primary"
              preserveAspectRatio="none"
            >
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="10,75 65,60 120,82 175,65 230,70 290,85"
              />
              <circle cx="290" cy="85" r="4" fill="currentColor" />
            </svg>
          </div>
        </article>

        {/* Chart 4: Savings Growth */}
        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Savings growth
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Cumulative reserve accumulation
              </p>
            </div>
            <span className="font-mono text-mono-sm text-success tabular-nums">
              +Rs. 542,000 YTD
            </span>
          </header>
          <div className="w-full h-44">
            <svg
              viewBox="0 0 300 120"
              className="w-full h-full text-success"
              preserveAspectRatio="none"
            >
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="10,95 65,82 120,66 175,54 230,38 290,18"
              />
              <circle cx="290" cy="18" r="4" fill="currentColor" />
            </svg>
          </div>
        </article>

        {/* Chart 5: Cash Flow Net Movement */}
        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Net cash flow
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Monthly surplus after all expenses
              </p>
            </div>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Positive 6/6 mo
            </span>
          </header>
          <div className="w-full h-44 flex items-end justify-between gap-gutter-sm pt-gutter-md">
            {months.map((m, i) => {
              const h = Math.round((netVals[i] / maxNet) * 110);
              return (
                <div key={m} className="flex-1 flex flex-col items-center gap-gutter-xs">
                  <div className="w-full flex items-end justify-center h-28">
                    <div
                      style={{ height: `${h}px` }}
                      className="w-6 rounded-t bg-info/80 hover:bg-info transition-colors"
                      title={`${m} Net: +Rs. ${netVals[i]}k`}
                    />
                  </div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {m}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        {/* Chart 6: Weekly Spending */}
        <article className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Weekly spending
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Daily outflow across the current week
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Avg Rs. 5,420/day
            </span>
          </header>
          <div className="w-full h-44 flex items-end justify-between gap-gutter-sm pt-gutter-md">
            {days.map((d, i) => {
              const h = Math.round((dayVals[i] / 10) * 110);
              return (
                <div key={d} className="flex-1 flex flex-col items-center gap-gutter-xs">
                  <div className="w-full flex items-end justify-center h-28">
                    <div
                      style={{ height: `${h}px` }}
                      className="w-5 rounded-t bg-warning/80 hover:bg-warning transition-colors"
                      title={`${d}: Rs. ${dayVals[i]}k`}
                    />
                  </div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {d}
                  </span>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      {/* Recent Transactions Ledger */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Recent transactions
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Showing latest recorded income and expense entries
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
            >
              View full ledger
            </button>
            <button
              type="button"
              onClick={() => downloadTransactionsCsv(transactions)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                download
              </span>
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <div className="w-full rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Title
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Category
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Method
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right"
                  >
                    Amount
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-gutter-md py-gutter-lg text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      No matching transactions found.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((t) => {
                    const isInc = t.type === 'income';
                    const amtClass = isInc ? 'text-success' : 'text-light-error dark:text-dark-error';
                    const sign = isInc ? '+' : '-';
                    return (
                      <tr
                        key={t.id}
                        className="hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
                      >
                        <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                          {t.title}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {t.category}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {t.method}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {t.date}
                        </td>
                        <td
                          className={`px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums text-right ${amtClass}`}
                        >
                          {sign}
                          {formatPKR(t.amount)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(t.id)}
                            aria-label="Delete transaction"
                            className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error"
                          >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
};
