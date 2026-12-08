import type {
  AppSettings,
  BudgetLimit,
  DebtItem,
  SavingsGoal,
  Transaction,
} from '../types/finance';

export interface ComputedFinancialMetrics {
  currency: 'PKR';
  currentDate: string;
  totals: {
    allTimeIncome: number;
    allTimeExpenses: number;
    allTimeNetSavings: number;
    thisMonthIncome: number;
    thisMonthExpenses: number;
    thisMonthSavings: number;
    lastMonthIncome: number;
    lastMonthExpenses: number;
    lastMonthSavings: number;
    expenseChangeVsLastMonth: number | null;
    estimatedCurrentBalance: number;
    monthlyBudgetCap: number;
    budgetRemainingThisMonth: number;
    budgetUsedPct: number;
    savingsRateThisMonthPct: number;
    allTimeSavingsRatePct: number;
    expenseRatioThisMonthPct: number;
    totalGoalSavings: number;
    totalGoalTargets: number;
    totalAssets: number;
    totalLiabilities: number;
    netWorth: number;
  };
  highestExpenseCategoryThisMonth: {
    category: string;
    amount: number;
  } | null;
  categorySpendingThisMonth: Array<{
    category: string;
    spent: number;
    budgetLimit: number | null;
    remaining: number | null;
  }>;
  incomeByCategory: Array<{
    category: string;
    amount: number;
  }>;
  recurringSummary: {
    count: number;
    monthlyRecurringIncome: number;
    monthlyRecurringExpenses: number;
    items: Array<{
      title: string;
      type: 'income' | 'expense';
      category: string;
      amount: number;
    }>;
  };
  goalsSummary: Array<{
    name: string;
    saved: number;
    target: number;
    remaining: number;
    targetDate: string;
    percentComplete: number;
  }>;
  debtSummary: {
    count: number;
    totalRemainingBalance: number;
    totalMonthlyInstallments: number;
    accounts: Array<{
      name: string;
      lender: string;
      remainingBalance: number;
      monthlyPayment: number;
      interestRatePct: number;
      dueDate: string;
    }>;
  };
  recentTransactions: Array<{
    type: 'income' | 'expense';
    title: string;
    category: string;
    method: string;
    date: string;
    amount: number;
    recurring: boolean;
  }>;
  formulas: {
    profit: string;
    savings: string;
    savingsRate: string;
    expenseRatio: string;
    netWorth: string;
    budgetRemaining: string;
  };
}

function safePercent(numerator: number, denominator: number): number {
  if (!Number.isFinite(denominator) || denominator <= 0) return 0;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

export function buildFinancialContext(params: {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  goals: SavingsGoal[];
  debts: DebtItem[];
  settings: AppSettings;
}): ComputedFinancialMetrics {
  const { transactions, budgets, goals, debts, settings } = params;

  const currentMonthPrefix = '2026-12';
  const lastMonthPrefix = '2026-11';

  const allTimeIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const allTimeExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const allTimeNetSavings = allTimeIncome - allTimeExpenses;

  const thisMonthTxs = transactions.filter((t) => t.date.startsWith(currentMonthPrefix));
  const lastMonthTxs = transactions.filter((t) => t.date.startsWith(lastMonthPrefix));

  const thisMonthIncome = thisMonthTxs
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const thisMonthExpenses = thisMonthTxs
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const thisMonthSavings = thisMonthIncome - thisMonthExpenses;

  const lastMonthIncome = lastMonthTxs
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const lastMonthExpenses = lastMonthTxs
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const lastMonthSavings = lastMonthIncome - lastMonthExpenses;

  const expenseChangeVsLastMonth =
    lastMonthExpenses > 0 ? thisMonthExpenses - lastMonthExpenses : null;

  const estimatedCurrentBalance = 1298100 + (thisMonthIncome - thisMonthExpenses);
  const monthlyBudgetCap = settings.monthlyBudgetCap;
  const budgetRemainingThisMonth = monthlyBudgetCap - thisMonthExpenses;
  const budgetUsedPct = safePercent(thisMonthExpenses, monthlyBudgetCap);

  const savingsRateThisMonthPct = safePercent(thisMonthSavings, thisMonthIncome);
  const allTimeSavingsRatePct = safePercent(allTimeNetSavings, allTimeIncome);
  const expenseRatioThisMonthPct = safePercent(thisMonthExpenses, thisMonthIncome);

  const totalGoalSavings = goals.reduce((s, g) => s + g.saved, 0);
  const totalGoalTargets = goals.reduce((s, g) => s + g.target, 0);
  const totalLiabilities = debts.reduce((s, d) => s + d.remainingBalance, 0);
  const totalAssets = estimatedCurrentBalance + totalGoalSavings;
  const netWorth = totalAssets - totalLiabilities;

  const budgetMap = new Map(budgets.map((b) => [b.category, b.limit]));
  const catSpendMap: Record<string, number> = {};
  thisMonthTxs
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      catSpendMap[t.category] = (catSpendMap[t.category] || 0) + t.amount;
    });

  const allBudgetCategories = Array.from(
    new Set([...Object.keys(catSpendMap), ...budgets.map((b) => b.category)])
  );

  const categorySpendingThisMonth = allBudgetCategories
    .map((category) => {
      const spent = catSpendMap[category] ?? 0;
      const limit = budgetMap.get(category) ?? null;
      return {
        category,
        spent,
        budgetLimit: limit,
        remaining: limit !== null ? limit - spent : null,
      };
    })
    .sort((a, b) => b.spent - a.spent);

  const highestSpend = categorySpendingThisMonth.find((c) => c.spent > 0) ?? null;

  const incomeCatMap: Record<string, number> = {};
  transactions
    .filter((t) => t.type === 'income')
    .forEach((t) => {
      incomeCatMap[t.category] = (incomeCatMap[t.category] || 0) + t.amount;
    });
  const incomeByCategory = Object.entries(incomeCatMap)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const recurringTxs = transactions.filter((t) => Boolean(t.recurring));
  const recurringSummary = {
    count: recurringTxs.length,
    monthlyRecurringIncome: recurringTxs
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0),
    monthlyRecurringExpenses: recurringTxs
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0),
    items: recurringTxs.map((t) => ({
      title: t.title,
      type: t.type,
      category: t.category,
      amount: t.amount,
    })),
  };

  const goalsSummary = goals.map((g) => ({
    name: g.name,
    saved: g.saved,
    target: g.target,
    remaining: Math.max(0, g.target - g.saved),
    targetDate: g.date,
    percentComplete: safePercent(g.saved, g.target),
  }));

  const debtSummary = {
    count: debts.length,
    totalRemainingBalance: totalLiabilities,
    totalMonthlyInstallments: debts.reduce(
      (s, d) => s + (d.remainingBalance > 0 ? d.monthlyPayment : 0),
      0
    ),
    accounts: debts.map((d) => ({
      name: d.name,
      lender: d.lender,
      remainingBalance: d.remainingBalance,
      monthlyPayment: d.monthlyPayment,
      interestRatePct: d.interestRate,
      dueDate: d.dueDate,
    })),
  };

  return {
    currency: 'PKR',
    currentDate: '2026-12-08',
    totals: {
      allTimeIncome,
      allTimeExpenses,
      allTimeNetSavings,
      thisMonthIncome,
      thisMonthExpenses,
      thisMonthSavings,
      lastMonthIncome,
      lastMonthExpenses,
      lastMonthSavings,
      expenseChangeVsLastMonth,
      estimatedCurrentBalance,
      monthlyBudgetCap,
      budgetRemainingThisMonth,
      budgetUsedPct,
      savingsRateThisMonthPct,
      allTimeSavingsRatePct,
      expenseRatioThisMonthPct,
      totalGoalSavings,
      totalGoalTargets,
      totalAssets,
      totalLiabilities,
      netWorth,
    },
    highestExpenseCategoryThisMonth: highestSpend
      ? { category: highestSpend.category, amount: highestSpend.spent }
      : null,
    categorySpendingThisMonth,
    incomeByCategory,
    recurringSummary,
    goalsSummary,
    debtSummary,
    recentTransactions: transactions.slice(0, 20).map((t) => ({
      type: t.type,
      title: t.title,
      category: t.category,
      method: t.method,
      date: t.date,
      amount: t.amount,
      recurring: Boolean(t.recurring),
    })),
    formulas: {
      profit: 'Profit = Revenue - Expenses',
      savings: 'Savings = Total Income - Total Expenses',
      savingsRate: 'Savings Rate = (Savings / Total Income) × 100',
      expenseRatio: 'Expense Ratio = (Total Expenses / Total Income) × 100',
      netWorth: 'Net Worth = Total Assets - Total Liabilities',
      budgetRemaining: 'Budget Remaining = Total Budget - Actual Spending',
    },
  };
}
