export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'Bank Transfer' | 'Debit Card' | 'Credit Card' | 'Cash';

export type NavView =
  | 'dashboard'
  | 'income'
  | 'expenses'
  | 'budgets'
  | 'savings'
  | 'reports'
  | 'ai-assistant'
  | 'recurring'
  | 'debt'
  | 'settings';

export type DateFilter = 'today' | 'week' | 'month' | 'last_month' | 'year';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  category: string;
  method: PaymentMethod;
  date: string;
  amount: number;
  notes?: string;
  recurring?: boolean;
}

export interface SavingsGoal {
  id: string;
  name: string;
  icon: string;
  target: number;
  saved: number;
  date: string;
  desc?: string;
}

export interface BudgetLimit {
  category: string;
  limit: number;
}

export interface DebtItem {
  id: string;
  name: string;
  lender: string;
  totalPrincipal: number;
  remainingBalance: number;
  monthlyPayment: number;
  interestRate: number;
  dueDate: string;
}

export interface AlertItem {
  id: string;
  level: 'warning' | 'info' | 'success';
  text: string;
  read: boolean;
}

export interface AppSettings {
  userName: string;
  userEmail: string;
  monthlyBudgetCap: number;
  savingsRateTarget: number;
  currency: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
