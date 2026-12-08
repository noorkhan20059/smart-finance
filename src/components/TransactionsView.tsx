import React, { useEffect, useMemo, useState } from 'react';
import { ALL_CATEGORIES } from '../data/seed';
import type { Transaction } from '../types/finance';
import { downloadTransactionsCsv, formatPKR } from '../utils/format';

interface TransactionsViewProps {
  transactions: Transaction[];
  initialTypeFilter?: 'all' | 'income' | 'expense';
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenNewModal: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDuplicateTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

const PAGE_SIZE = 6;

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  initialTypeFilter = 'all',
  searchQuery,
  onSearchChange,
  onOpenNewModal,
  onEditTransaction,
  onDuplicateTransaction,
  onDeleteTransaction,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>(initialTypeFilter);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterMethod, setFilterMethod] = useState('all');
  const [filterDate, setFilterDate] = useState('all');
  const [sortOrder, setSortOrder] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setFilterType(initialTypeFilter);
    setCurrentPage(1);
  }, [initialTypeFilter]);

  const filtered = useMemo(() => {
    return transactions
      .filter((t) => {
        if (filterType !== 'all' && t.type !== filterType) return false;
        if (filterCategory !== 'all' && t.category !== filterCategory) return false;
        if (filterMethod !== 'all' && t.method !== filterMethod) return false;
        if (filterDate === 'today' && t.date !== '2026-12-08') return false;
        if (filterDate === '7d' && t.date < '2026-12-02') return false;
        if (filterDate === 'month' && !t.date.startsWith('2026-12')) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hay = `${t.title} ${t.category} ${t.method} ${t.notes || ''} ${t.amount}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'date-desc') return b.date.localeCompare(a.date);
        if (sortOrder === 'date-asc') return a.date.localeCompare(b.date);
        if (sortOrder === 'amount-desc') return b.amount - a.amount;
        return a.amount - b.amount;
      });
  }, [transactions, filterType, filterCategory, filterMethod, filterDate, sortOrder, searchQuery]);

  const summary = useMemo(() => {
    const inc = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const exp = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { inc, exp, net: inc - exp };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  const clearAllFilters = () => {
    setFilterType('all');
    setFilterCategory('all');
    setFilterMethod('all');
    setFilterDate('all');
    setSortOrder('date-desc');
    setCurrentPage(1);
    onSearchChange('');
  };

  return (
    <main className="flex-1 p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Page Header & Primary Actions */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Income &amp; expense ledger
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Search, filter, sort, duplicate, and manage every recorded transaction.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => downloadTransactionsCsv(filtered, 'smartfin-ledger.csv')}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewModal}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>New entry</span>
          </button>
        </div>
      </section>

      {/* Filtered Totals Strip */}
      <section
        aria-label="Filtered ledger totals"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch"
      >
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Filtered income
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-success">{formatPKR(summary.inc)}</p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Filtered expenses
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-error dark:text-dark-error">
            {formatPKR(summary.exp)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Net cash flow
          </span>
          <p
            className={`font-mono text-mono-lg tabular-nums ${
              summary.net >= 0 ? 'text-success' : 'text-light-error dark:text-dark-error'
            }`}
          >
            {summary.net >= 0 ? '+' : '-'}
            {formatPKR(Math.abs(summary.net))}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Matching entries
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-primary dark:text-dark-primary">
            {filtered.length}
          </p>
        </article>
      </section>

      {/* Filters & Search Toolbar */}
      <section
        aria-label="Transaction filters"
        className="p-gutter-md rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          {/* Type Segmented Tabs */}
          <div
            className="inline-flex items-center p-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start"
            role="tablist"
            aria-label="Transaction type filter"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'income', label: 'Income' },
                { id: 'expense', label: 'Expenses' },
              ] as const
            ).map((tab) => {
              const active = filterType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilterType(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`px-gutter-md py-gutter-xs rounded font-label text-label-md whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Table Search */}
          <div className="relative flex items-center flex-1 lg:max-w-sm">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
            >
              filter_list
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Filter by title, category, or notes..."
              className="w-full pl-10 pr-gutter-md py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant font-body text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </div>
        </div>

        {/* Dropdown Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Category
            </span>
            <select
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
            >
              <option value="all">All categories</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Payment method
            </span>
            <select
              value={filterMethod}
              onChange={(e) => {
                setFilterMethod(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
            >
              <option value="all">All methods</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Cash">Cash</option>
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Date range
            </span>
            <select
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
            >
              <option value="all">All dates</option>
              <option value="month">This month (Dec 2026)</option>
              <option value="7d">Last 7 days</option>
              <option value="today">Today (08 Dec)</option>
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sort order
            </span>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              className="w-full px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
            >
              <option value="date-desc">Date (Newest first)</option>
              <option value="date-asc">Date (Oldest first)</option>
              <option value="amount-desc">Amount (High to low)</option>
              <option value="amount-asc">Amount (Low to high)</option>
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between">
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {filtered.length === transactions.length
              ? 'Showing all recorded transactions'
              : `Showing ${filtered.length} of ${transactions.length} transactions`}
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
          >
            Clear filters
          </button>
        </div>
      </section>

      {/* Desktop Interactive Table */}
      <section className="hidden md:block">
        <div className="w-full rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Transaction
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Type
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
                    aria-sort={
                      sortOrder === 'date-desc'
                        ? 'descending'
                        : sortOrder === 'date-asc'
                          ? 'ascending'
                          : 'none'
                    }
                    onClick={() =>
                      setSortOrder((prev) => (prev === 'date-desc' ? 'date-asc' : 'date-desc'))
                    }
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-primary dark:text-dark-primary cursor-pointer select-none"
                  >
                    <span className="inline-flex items-center gap-1">
                      Date
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        swap_vert
                      </span>
                    </span>
                  </th>
                  <th
                    scope="col"
                    aria-sort={
                      sortOrder === 'amount-desc'
                        ? 'descending'
                        : sortOrder === 'amount-asc'
                          ? 'ascending'
                          : 'none'
                    }
                    onClick={() =>
                      setSortOrder((prev) => (prev === 'amount-desc' ? 'amount-asc' : 'amount-desc'))
                    }
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right cursor-pointer select-none"
                  >
                    <span className="inline-flex items-center justify-end gap-1">
                      Amount
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        swap_vert
                      </span>
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {pageItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-gutter-md py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      No transactions match the active filters.
                    </td>
                  </tr>
                ) : (
                  pageItems.map((t) => {
                    const isInc = t.type === 'income';
                    const badgeClass = isInc
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
                    const amtClass = isInc ? 'text-success' : 'text-light-error dark:text-dark-error';
                    const sign = isInc ? '+' : '-';

                    return (
                      <tr
                        key={t.id}
                        className="hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
                      >
                        <td className="px-gutter-md py-gutter-sm">
                          <div className="flex flex-col">
                            <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                              {t.title}
                            </span>
                            {t.notes && (
                              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {t.notes}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-gutter-md py-gutter-sm">
                          <span
                            className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${badgeClass}`}
                          >
                            {isInc ? 'Income' : 'Expense'}
                          </span>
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
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(t)}
                              aria-label="Edit transaction"
                              className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
                            >
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                edit
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateTransaction(t)}
                              aria-label="Duplicate transaction"
                              className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                            >
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                content_copy
                              </span>
                            </button>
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
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-gutter-md py-gutter-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {filtered.length === 0
                ? 'Showing 0 of 0'
                : `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length}`}
            </span>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface disabled:opacity-65 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="px-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface disabled:opacity-65 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile-Friendly Transaction Cards */}
      <section aria-label="Mobile transactions list" className="flex flex-col gap-gutter-sm md:hidden">
        {pageItems.length === 0 ? (
          <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No transactions match the active filters.
          </div>
        ) : (
          pageItems.map((t) => {
            const isInc = t.type === 'income';
            const amtClass = isInc ? 'text-success' : 'text-light-error dark:text-dark-error';
            const sign = isInc ? '+' : '-';
            return (
              <article
                key={t.id}
                className="p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {t.title}
                  </span>
                  <span className={`font-mono text-mono-md tabular-nums shrink-0 ${amtClass}`}>
                    {sign}
                    {formatPKR(t.amount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-sm">
                  <span>
                    {t.category} • {t.method}
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums">{t.date}</span>
                </div>
                <div className="flex items-center justify-end gap-gutter-xs pt-gutter-xs">
                  <button
                    type="button"
                    onClick={() => onEditTransaction(t)}
                    className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-high dark:bg-dark-surface-container-high font-label text-label-sm"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateTransaction(t)}
                    className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-high dark:bg-dark-surface-container-high font-label text-label-sm"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTransaction(t.id)}
                    className="px-gutter-sm py-gutter-xs rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-sm"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
};
