export type TransactionType = 'in' | 'out';

export const INCOME_CATEGORIES = [
  'Pocket Money',
  'Gifts',
  'Other Income',
] as const;

export const EXPENSE_CATEGORIES = [
  'Food & Snacks',
  'Travel',
  'Books & Education',
  'Entertainment',
  'Shopping',
  'Other',
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD local calendar date
  type: TransactionType;
  category: TransactionCategory;
  amountPaise: number; // integer paise > 0
  note: string; // plain text, max 80 chars
  createdAt: number;
}

export type GoalCategoryId =
  | 'vehicle'
  | 'sport'
  | 'clothing'
  | 'travel'
  | 'stationery'
  | 'tech'
  | 'other';

export interface GoalCategoryOption {
  id: GoalCategoryId;
  label: string;
  defaultTitle: string;
  hint: string;
}

export const GOAL_CATEGORY_OPTIONS: readonly GoalCategoryOption[] = [
  {
    id: 'vehicle',
    label: 'Vehicle',
    defaultTitle: 'Bicycle & Gear Fund',
    hint: 'Cycle, helmet, or commute pass',
  },
  {
    id: 'sport',
    label: 'Sport',
    defaultTitle: 'Cricket & Sports Kit',
    hint: 'Bat, shoes, jersey, or coaching',
  },
  {
    id: 'clothing',
    label: 'Clothing',
    defaultTitle: 'Sneakers & Jacket Fund',
    hint: 'Apparel, footwear, or winter wear',
  },
  {
    id: 'travel',
    label: 'Travel',
    defaultTitle: 'School Camp & Trip',
    hint: 'Class excursion or weekend trip',
  },
  {
    id: 'stationery',
    label: 'Stationery',
    defaultTitle: 'Art & Stationery Kit',
    hint: 'Pens, sketchbooks, or geometry box',
  },
  {
    id: 'tech',
    label: 'Tech & Study',
    defaultTitle: 'Study Desk & Tablet Fund',
    hint: 'Headphones, calculator, or study setup',
  },
  {
    id: 'other',
    label: 'Other',
    defaultTitle: '',
    hint: 'Enter any custom goal you like',
  },
] as const;

export interface SavingsGoal {
  category: GoalCategoryId;
  title: string;
  targetPaise: number; // integer paise > 0
  targetDate: string; // YYYY-MM-DD
  updatedAt: number;
}

export interface AppMeta {
  hasSeenIntro: boolean;
  isDemoData: boolean;
  initialized: boolean;
}

export type AppTab = 'overview' | 'transactions' | 'goals' | 'school' | 'settings';

export interface TransactionDraft {
  date: string;
  type: TransactionType;
  category: string;
  amount: string;
  note: string;
}

export interface GoalDraft {
  category: GoalCategoryId;
  title: string;
  targetAmount: string;
  targetDate: string;
}

export type CategoryBudgets = Partial<Record<ExpenseCategory, number>>;

export interface MoneyWiseBackup {
  app: 'MoneyWise';
  schemaVersion: 1;
  exportedAt: string;
  transactions: Transaction[];
  goal: SavingsGoal | null;
  budgets: CategoryBudgets;
}

export interface TransactionPrefill {
  date: string;
  type: TransactionType;
  category: TransactionCategory;
  amount: string;
  note: string;
}

export type DecisionNeedChoice = 'need' | 'want' | 'unsure';
export type DecisionUsageChoice = 'daily' | 'weekly' | 'rarely';
export type DecisionYesNo = 'yes' | 'no';

export interface DecisionAnswers {
  needOrWant: DecisionNeedChoice;
  usageFreq: DecisionUsageChoice;
  canWait7Days: DecisionYesNo;
  ownsSimilar: DecisionYesNo;
}

export type DecisionVerdictKind = 'go_ahead' | 'wait_7_days' | 'probably_skip';

export interface WishlistItem {
  id: string;
  itemName: string;
  pricePaise: number;
  savedDate: string; // YYYY-MM-DD
  reconsiderDate: string; // YYYY-MM-DD (7 days ahead)
  createdAt: number;
}
