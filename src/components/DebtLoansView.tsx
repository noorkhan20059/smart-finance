import React, { useMemo, useState } from 'react';
import type { DebtItem } from '../types/finance';
import { formatPKR } from '../utils/format';

interface DebtLoansViewProps {
  debts: DebtItem[];
  searchQuery: string;
  onAddDebt: (debt: Omit<DebtItem, 'id'>) => void;
  onRecordPayment: (id: string, amount: number) => void;
  onDeleteDebt: (id: string) => void;
}

export const DebtLoansView: React.FC<DebtLoansViewProps> = ({
  debts,
  searchQuery,
  onAddDebt,
  onRecordPayment,
  onDeleteDebt,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [lender, setLender] = useState('');
  const [principal, setPrincipal] = useState('');
  const [remaining, setRemaining] = useState('');
  const [monthly, setMonthly] = useState('');
  const [rate, setRate] = useState('12');
  const [dueDate, setDueDate] = useState('2027-12-31');

  const filtered = useMemo(() => {
    return debts.filter((d) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return d.name.toLowerCase().includes(q) || d.lender.toLowerCase().includes(q);
    });
  }, [debts, searchQuery]);

  const kpis = useMemo(() => {
    const totalRemaining = debts.reduce((s, d) => s + d.remainingBalance, 0);
    const totalPrincipal = debts.reduce((s, d) => s + d.totalPrincipal, 0);
    const totalPaid = Math.max(0, totalPrincipal - totalRemaining);
    const monthlyService = debts.reduce((s, d) => s + (d.remainingBalance > 0 ? d.monthlyPayment : 0), 0);
    return { totalRemaining, totalPaid, monthlyService };
  }, [debts]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(principal);
    const r = Number(remaining);
    const m = Number(monthly);
    if (!name.trim() || !lender.trim() || !p) return;

    onAddDebt({
      name: name.trim(),
      lender: lender.trim(),
      totalPrincipal: p,
      remainingBalance: Number.isFinite(r) ? Math.max(0, r) : p,
      monthlyPayment: Number.isFinite(m) ? Math.max(0, m) : 0,
      interestRate: Number(rate) || 0,
      dueDate,
    });

    setName('');
    setLender('');
    setPrincipal('');
    setRemaining('');
    setMonthly('');
    setModalOpen(false);
  };

  return (
    <main className="flex-1 p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Debt &amp; loans
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Track active financing facilities, monthly installments, and payoff velocity in PKR.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg hover:opacity-90 self-start md:self-auto whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>Add loan or liability</span>
        </button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Remaining debt balance
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-error dark:text-dark-error">
            {formatPKR(kpis.totalRemaining)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Principal paid off
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-success">
            {formatPKR(kpis.totalPaid)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Monthly installment total
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-primary dark:text-dark-primary">
            {formatPKR(kpis.monthlyService)}/mo
          </p>
        </article>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
        {filtered.map((d) => {
          const paid = Math.max(0, d.totalPrincipal - d.remainingBalance);
          const pct = d.totalPrincipal > 0 ? Math.min(100, Math.round((paid / d.totalPrincipal) * 100)) : 100;
          const isCleared = d.remainingBalance <= 0;

          return (
            <article
              key={d.id}
              className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {d.name}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {d.lender} · {d.interestRate}% APR
                  </p>
                </div>
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${
                    isCleared
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {isCleared ? 'Paid off' : `${pct}% paid`}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-baseline justify-between font-body text-body-sm">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Remaining
                  </span>
                  <span className="font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {formatPKR(d.remainingBalance)}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full ${isCleared ? 'bg-success' : 'bg-light-primary dark:bg-dark-primary'}`}
                  />
                </div>
                <div className="flex items-baseline justify-between font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>Installment: {formatPKR(d.monthlyPayment)}/mo</span>
                  <span>Maturity: {d.dueDate}</span>
                </div>
              </div>

              <footer className="flex items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  disabled={isCleared}
                  onClick={() => onRecordPayment(d.id, d.monthlyPayment)}
                  className="px-gutter-sm py-gutter-xs rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                >
                  Pay installment
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDebt(d.id)}
                  aria-label="Delete loan"
                  className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    delete
                  </span>
                </button>
              </footer>
            </article>
          );
        })}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-surface-dim/75 dark:bg-dark-surface-dim/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Add debt or loan
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Facility name</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Home Mortgage"
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Lender</span>
                <input
                  type="text"
                  required
                  value={lender}
                  onChange={(e) => setLender(e.target.value)}
                  placeholder="e.g., Meezan Bank"
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Total principal (PKR)</span>
                  <input
                    type="number"
                    min={100}
                    required
                    value={principal}
                    onChange={(e) => setPrincipal(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Remaining balance</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={remaining}
                    onChange={(e) => setRemaining(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Monthly</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={monthly}
                    onChange={(e) => setMonthly(e.target.value)}
                    className="w-full px-gutter-sm py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">APR %</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="w-full px-gutter-sm py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Maturity</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-gutter-sm py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm"
                  />
                </label>
              </div>
              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-high dark:bg-dark-surface-container-high font-label text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg"
                >
                  Save loan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
