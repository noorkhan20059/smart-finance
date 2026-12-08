import { useEffect, useState } from 'react';
import { BudgetsView } from './components/BudgetsView';
import { DashboardView } from './components/DashboardView';
import { DebtLoansView } from './components/DebtLoansView';
import { RecurringView } from './components/RecurringView';
import { ReportsView } from './components/ReportsView';
import { SavingsGoalsView } from './components/SavingsGoalsView';
import { SettingsView } from './components/SettingsView';
import { Shell } from './components/Shell';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import {
  DEFAULT_SETTINGS,
  SEED_ALERTS,
  SEED_BUDGETS,
  SEED_DEBTS,
  SEED_GOALS,
  SEED_TRANSACTIONS,
} from './data/seed';
import type {
  AlertItem,
  AppSettings,
  BudgetLimit,
  DebtItem,
  NavView,
  SavingsGoal,
  Transaction,
  TransactionType,
} from './types/finance';
import { loadFromStorage, saveToStorage } from './utils/format';

const STORAGE_KEYS = {
  transactions: 'smartfin_demo_transactions_v1',
  goals: 'smartfin_demo_goals_v1',
  budgets: 'smartfin_demo_budgets_v1',
  debts: 'smartfin_demo_debts_v1',
  settings: 'smartfin_demo_settings_v1',
  theme: 'smartfin_demo_theme_v1',
};

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = loadFromStorage<string>(STORAGE_KEYS.theme, 'dark');
    return saved !== 'light';
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const loaded = loadFromStorage<Transaction[]>(STORAGE_KEYS.transactions, SEED_TRANSACTIONS);
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : SEED_TRANSACTIONS;
  });

  const [goals, setGoals] = useState<SavingsGoal[]>(() => {
    const loaded = loadFromStorage<SavingsGoal[]>(STORAGE_KEYS.goals, SEED_GOALS);
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : SEED_GOALS;
  });

  const [budgets, setBudgets] = useState<BudgetLimit[]>(() => {
    const loaded = loadFromStorage<BudgetLimit[]>(STORAGE_KEYS.budgets, SEED_BUDGETS);
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : SEED_BUDGETS;
  });

  const [debts, setDebts] = useState<DebtItem[]>(() => {
    const loaded = loadFromStorage<DebtItem[]>(STORAGE_KEYS.debts, SEED_DEBTS);
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : SEED_DEBTS;
  });

  const [settings, setSettings] = useState<AppSettings>(() =>
    loadFromStorage<AppSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );

  const [alerts, setAlerts] = useState<AlertItem[]>(SEED_ALERTS);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txDefaultType, setTxDefaultType] = useState<TransactionType>('expense');
  const [txDefaultRecurring, setTxDefaultRecurring] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveToStorage(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.transactions, transactions);
  }, [transactions]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.goals, goals);
  }, [goals]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.budgets, budgets);
  }, [budgets]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.debts, debts);
  }, [debts]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.settings, settings);
  }, [settings]);

  const handleNavigate = (view: NavView) => {
    setActiveView(view);
    setSearchQuery('');
  };

  const handleOpenNewTransaction = (type: TransactionType = 'expense', recurring = false) => {
    setEditingTx(null);
    setTxDefaultType(type);
    setTxDefaultRecurring(recurring);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (data: Omit<Transaction, 'id'>, editId?: string) => {
    if (editId) {
      setTransactions((prev) => prev.map((t) => (t.id === editId ? { ...data, id: editId } : t)));
    } else {
      setTransactions((prev) => [{ ...data, id: 'tx-' + Date.now() }, ...prev]);
    }
  };

  const handleDuplicateTransaction = (orig: Transaction) => {
    setTransactions((prev) => [
      { ...orig, id: 'tx-' + Date.now(), title: `${orig.title} (Copy)` },
      ...prev,
    ]);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSaveGoal = (data: Omit<SavingsGoal, 'id'>, editId?: string) => {
    if (editId) {
      setGoals((prev) => prev.map((g) => (g.id === editId ? { ...data, id: editId } : g)));
    } else {
      setGoals((prev) => [{ ...data, id: 'g-' + Date.now() }, ...prev]);
    }
  };

  const handleAdjustGoalFunds = (id: string, mode: 'add' | 'withdraw', amount: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const nextSaved = mode === 'add' ? g.saved + amount : Math.max(0, g.saved - amount);
        return { ...g, saved: nextSaved };
      })
    );
  };

  const handleDeleteGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const handleUpdateBudget = (category: string, limit: number) => {
    setBudgets((prev) => {
      const exists = prev.some((b) => b.category === category);
      if (exists) {
        return prev.map((b) => (b.category === category ? { ...b, limit } : b));
      }
      return [...prev, { category, limit }];
    });
  };

  const handleLogRecurringNow = (item: Transaction) => {
    setTransactions((prev) => [
      {
        ...item,
        id: 'tx-' + Date.now(),
        date: '2026-12-08',
        notes: item.notes ? `${item.notes} (Posted)` : 'Posted from recurring schedule',
      },
      ...prev,
    ]);
  };

  const handleToggleRecurring = (id: string) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, recurring: !t.recurring } : t))
    );
  };

  const handleAddDebt = (debt: Omit<DebtItem, 'id'>) => {
    setDebts((prev) => [{ ...debt, id: 'd-' + Date.now() }, ...prev]);
  };

  const handleRecordDebtPayment = (id: string, amount: number) => {
    const targetDebt = debts.find((d) => d.id === id);
    if (!targetDebt || targetDebt.remainingBalance <= 0) return;

    const payment = Math.min(amount, targetDebt.remainingBalance);
    setDebts((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, remainingBalance: Math.max(0, d.remainingBalance - payment) } : d
      )
    );
    setTransactions((prev) => [
      {
        id: 'tx-' + Date.now(),
        type: 'expense',
        title: `Loan Payment — ${targetDebt.name}`,
        category: 'Other',
        method: 'Bank Transfer',
        date: '2026-12-08',
        amount: payment,
        notes: targetDebt.lender,
      },
      ...prev,
    ]);
  };

  const handleDeleteDebt = (id: string) => {
    setDebts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleResetDemo = () => {
    setTransactions(SEED_TRANSACTIONS);
    setGoals(SEED_GOALS);
    setBudgets(SEED_BUDGETS);
    setDebts(SEED_DEBTS);
    setSettings(DEFAULT_SETTINGS);
    setAlerts(SEED_ALERTS);
  };

  const handlePrimaryCta = () => {
    if (activeView === 'savings') {
      setGoalModalOpen(true);
    } else if (activeView === 'income') {
      handleOpenNewTransaction('income');
    } else {
      handleOpenNewTransaction('expense');
    }
  };

  return (
    <>
      <Shell
        activeView={activeView}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        alerts={alerts}
        onMarkAllAlertsRead={() => setAlerts((prev) => prev.map((a) => ({ ...a, read: true })))}
        onPrimaryCta={handlePrimaryCta}
        onResetDemo={handleResetDemo}
        settings={settings}
      >
        {activeView === 'dashboard' && (
          <DashboardView
            transactions={transactions}
            goals={goals}
            budgets={budgets}
            debts={debts}
            settings={settings}
            searchQuery={searchQuery}
            onDeleteTransaction={handleDeleteTransaction}
            onNavigate={handleNavigate}
          />
        )}

        {(activeView === 'income' || activeView === 'expenses') && (
          <TransactionsView
            transactions={transactions}
            initialTypeFilter={activeView === 'income' ? 'income' : 'expense'}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenNewModal={() =>
              handleOpenNewTransaction(activeView === 'income' ? 'income' : 'expense')
            }
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setTxModalOpen(true);
            }}
            onDuplicateTransaction={handleDuplicateTransaction}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}

        {activeView === 'budgets' && (
          <BudgetsView
            transactions={transactions}
            budgets={budgets}
            settings={settings}
            searchQuery={searchQuery}
            onUpdateBudget={handleUpdateBudget}
          />
        )}

        {activeView === 'savings' && (
          <SavingsGoalsView
            goals={goals}
            searchQuery={searchQuery}
            goalModalOpen={goalModalOpen}
            onSetGoalModalOpen={setGoalModalOpen}
            onSaveGoal={handleSaveGoal}
            onAdjustGoalFunds={handleAdjustGoalFunds}
            onDeleteGoal={handleDeleteGoal}
          />
        )}

        {activeView === 'reports' && (
          <ReportsView transactions={transactions} budgets={budgets} goals={goals} />
        )}

        {activeView === 'recurring' && (
          <RecurringView
            transactions={transactions}
            searchQuery={searchQuery}
            onLogRecurringNow={handleLogRecurringNow}
            onToggleRecurring={handleToggleRecurring}
            onOpenAddRecurring={() => handleOpenNewTransaction('expense', true)}
          />
        )}

        {activeView === 'debt' && (
          <DebtLoansView
            debts={debts}
            searchQuery={searchQuery}
            onAddDebt={handleAddDebt}
            onRecordPayment={handleRecordDebtPayment}
            onDeleteDebt={handleDeleteDebt}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            settings={settings}
            isDark={isDark}
            transactions={transactions}
            onSaveSettings={setSettings}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            onResetDemo={handleResetDemo}
          />
        )}
      </Shell>

      <TransactionModal
        open={txModalOpen}
        editingTransaction={editingTx}
        defaultType={txDefaultType}
        defaultRecurring={txDefaultRecurring}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />
    </>
  );
}
