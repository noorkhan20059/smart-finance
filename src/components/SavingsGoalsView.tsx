import React, { useMemo, useState } from 'react';
import type { SavingsGoal } from '../types/finance';
import { formatPKR, monthsBetweenNow } from '../utils/format';

interface SavingsGoalsViewProps {
  goals: SavingsGoal[];
  searchQuery: string;
  goalModalOpen: boolean;
  onSetGoalModalOpen: (open: boolean) => void;
  onSaveGoal: (goal: Omit<SavingsGoal, 'id'>, editId?: string) => void;
  onAdjustGoalFunds: (id: string, mode: 'add' | 'withdraw', amount: number) => void;
  onDeleteGoal: (id: string) => void;
}

export const SavingsGoalsView: React.FC<SavingsGoalsViewProps> = ({
  goals,
  searchQuery,
  goalModalOpen,
  onSetGoalModalOpen,
  onSaveGoal,
  onAdjustGoalFunds,
  onDeleteGoal,
}) => {
  const [editingGoalId, setEditingGoalId] = useState<string | undefined>(undefined);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('');
  const [goalDate, setGoalDate] = useState('2027-06-30');
  const [goalIcon, setGoalIcon] = useState('laptop_mac');
  const [goalDesc, setGoalDesc] = useState('');

  const [fundModalGoal, setFundModalGoal] = useState<SavingsGoal | null>(null);
  const [fundMode, setFundMode] = useState<'add' | 'withdraw'>('add');
  const [fundAmount, setFundAmount] = useState('');

  const filtered = useMemo(() => {
    return goals.filter((g) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return g.name.toLowerCase().includes(q) || (g.desc || '').toLowerCase().includes(q);
    });
  }, [goals, searchQuery]);

  const kpis = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + g.saved, 0);
    const totalTarget = goals.reduce((s, g) => s + g.target, 0);
    const totalRem = Math.max(0, totalTarget - totalSaved);
    const totalMonthly = goals.reduce((s, g) => {
      const rem = Math.max(0, g.target - g.saved);
      return s + (rem > 0 ? rem / monthsBetweenNow(g.date) : 0);
    }, 0);
    return { totalSaved, totalTarget, totalRem, totalMonthly };
  }, [goals]);

  const openNewGoal = () => {
    setEditingGoalId(undefined);
    setGoalName('');
    setGoalTarget('');
    setGoalSaved('0');
    setGoalDate('2027-06-30');
    setGoalIcon('laptop_mac');
    setGoalDesc('');
    onSetGoalModalOpen(true);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditingGoalId(g.id);
    setGoalName(g.name);
    setGoalTarget(String(g.target));
    setGoalSaved(String(g.saved));
    setGoalDate(g.date);
    setGoalIcon(g.icon || 'savings');
    setGoalDesc(g.desc || '');
    onSetGoalModalOpen(true);
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(goalTarget);
    const savedNum = Number(goalSaved);
    if (!goalName.trim() || !targetNum) return;

    onSaveGoal(
      {
        name: goalName.trim(),
        target: targetNum,
        saved: Number.isFinite(savedNum) ? Math.max(0, savedNum) : 0,
        date: goalDate,
        icon: goalIcon,
        desc: goalDesc.trim(),
      },
      editingGoalId
    );
    onSetGoalModalOpen(false);
  };

  const handleFundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fundModalGoal) return;
    const amt = Number(fundAmount);
    if (!amt || amt <= 0) return;
    onAdjustGoalFunds(fundModalGoal.id, fundMode, amt);
    setFundModalGoal(null);
    setFundAmount('');
  };

  const circumference = 2 * Math.PI * 34;

  return (
    <main className="flex-1 p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Savings goals &amp; milestones
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Track reserve targets, fund or withdraw balances, and estimate required monthly contributions.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewGoal}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change self-start md:self-auto whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>New savings goal</span>
        </button>
      </section>

      {/* Summary KPI Strip */}
      <section
        aria-label="Savings summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch"
      >
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Total saved
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-success">
            {formatPKR(kpis.totalSaved)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Combined target
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatPKR(kpis.totalTarget)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Remaining to target
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-light-primary dark:text-dark-primary">
            {formatPKR(kpis.totalRem)}
          </p>
        </article>
        <article className="h-full p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Est. monthly pace
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-info">
            {formatPKR(kpis.totalMonthly)}/mo
          </p>
        </article>
      </section>

      {/* Goals Grid */}
      <section
        aria-label="Active savings goals"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch"
      >
        {filtered.length === 0 ? (
          <div className="col-span-full p-gutter-xl rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No savings goals match your search.
          </div>
        ) : (
          filtered.map((g) => {
            const pct = Math.min(100, Math.round((g.saved / Math.max(1, g.target)) * 100));
            const remaining = Math.max(0, g.target - g.saved);
            const monthsLeft = monthsBetweenNow(g.date);
            const monthlyReq = remaining > 0 ? Math.ceil(remaining / monthsLeft) : 0;
            const dashOffset = circumference - (pct / 100) * circumference;

            const ringColor =
              pct >= 100
                ? 'text-success'
                : pct >= 50
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-info';

            const badgeClass =
              pct >= 100
                ? 'bg-success-container text-on-success-container'
                : pct >= 50
                  ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                  : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface';

            const badgeLabel =
              pct >= 100
                ? 'Goal achieved'
                : pct >= 75
                  ? '75%+ milestone'
                  : pct >= 50
                    ? 'Halfway there'
                    : `${monthsLeft} mo left`;

            return (
              <article
                key={g.id}
                className="h-full p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-md"
              >
                <header className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="w-10 h-10 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                        {g.icon || 'savings'}
                      </span>
                    </div>
                    <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${badgeClass}`}>
                      {badgeLabel}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {g.name}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-balance">
                      {g.desc || ''}
                    </p>
                  </div>
                </header>

                {/* Circular Progress & Figures */}
                <div className="flex items-center gap-gutter-md py-gutter-xs">
                  <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="34"
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="6"
                        className="text-light-surface-container-highest dark:text-dark-surface-container-highest"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="34"
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={circumference.toFixed(1)}
                        strokeDashoffset={dashOffset.toFixed(1)}
                        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                        className={`${ringColor} transition-[stroke-dashoffset] duration-surface-enter ease-surface-enter`}
                      />
                    </svg>
                    <span className="absolute font-mono text-mono-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                      {pct}%
                    </span>
                  </div>

                  <div className="flex-1 flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex items-baseline justify-between gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Saved
                      </span>
                      <span className="font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {formatPKR(g.saved)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Target
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {formatPKR(g.target)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Remaining
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums text-light-primary dark:text-dark-primary">
                        {formatPKR(remaining)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Monthly Estimate & Target Date */}
                <div className="p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-xs">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Target {g.date}
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums text-info">
                    {remaining > 0 ? `${formatPKR(monthlyReq)}/mo needed` : 'Complete'}
                  </span>
                </div>

                <footer className="flex items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setFundModalGoal(g);
                        setFundMode('add');
                        setFundAmount('');
                      }}
                      className="px-gutter-sm py-gutter-xs rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md hover:opacity-90 whitespace-nowrap"
                    >
                      Add money
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFundModalGoal(g);
                        setFundMode('withdraw');
                        setFundAmount('');
                      }}
                      className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:opacity-90 whitespace-nowrap"
                    >
                      Withdraw
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditGoal(g)}
                      aria-label="Edit goal"
                      className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        edit
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      aria-label="Delete goal"
                      className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                </footer>
              </article>
            );
          })
        )}
      </section>

      {/* Create / Edit Goal Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-surface-dim/75 dark:bg-dark-surface-dim/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="goal-modal-title"
                className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface"
              >
                {editingGoalId ? 'Edit savings goal' : 'Create savings goal'}
              </h2>
              <button
                type="button"
                onClick={() => onSetGoalModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleGoalSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Goal name
                </span>
                <input
                  type="text"
                  required
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="e.g., Emergency Fund or Buy a Laptop"
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Target amount (PKR)
                  </span>
                  <input
                    type="number"
                    min={100}
                    required
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    placeholder="500000"
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Current saved (PKR)
                  </span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={goalSaved}
                    onChange={(e) => setGoalSaved(e.target.value)}
                    placeholder="125000"
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-md"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Target date
                  </span>
                  <input
                    type="date"
                    required
                    value={goalDate}
                    onChange={(e) => setGoalDate(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-sm"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Icon
                  </span>
                  <select
                    value={goalIcon}
                    onChange={(e) => setGoalIcon(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
                  >
                    <option value="laptop_mac">Laptop</option>
                    <option value="directions_car">Car</option>
                    <option value="shield">Emergency Fund</option>
                    <option value="flight_takeoff">Travel</option>
                    <option value="school">Education</option>
                    <option value="home">House</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Description
                </span>
                <input
                  type="text"
                  value={goalDesc}
                  onChange={(e) => setGoalDesc(e.target.value)}
                  placeholder="Short milestone note..."
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
                />
              </label>

              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => onSetGoalModalOpen(false)}
                  className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg"
                >
                  Save goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Withdraw Funds Modal */}
      {fundModalGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-surface-dim/75 dark:bg-dark-surface-dim/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fund-modal-title"
        >
          <div className="w-full max-w-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="fund-modal-title"
                className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface"
              >
                {fundMode === 'add' ? 'Add money to goal' : 'Withdraw from goal'}
              </h2>
              <button
                type="button"
                onClick={() => setFundModalGoal(null)}
                aria-label="Close modal"
                className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={handleFundSubmit} className="flex flex-col gap-gutter-md">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {fundModalGoal.name} — Current balance: {formatPKR(fundModalGoal.saved)}
              </p>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Amount (PKR)
                </span>
                <input
                  type="number"
                  min={1}
                  required
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                  placeholder="15000"
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-md"
                />
              </label>
              <div className="flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setFundModalGoal(null)}
                  className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
