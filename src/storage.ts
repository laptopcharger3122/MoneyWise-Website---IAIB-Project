import { getLocalTodayISO, parseISODateParts } from './calc';
import { buildDemoGoal, buildDemoTransactions } from './demoData';
import {
  AppMeta,
  CategoryBudgets,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  GOAL_CATEGORY_OPTIONS,
  INCOME_CATEGORIES,
  MoneyWiseBackup,
  SavingsGoal,
  Transaction,
  WishlistItem,
} from './types';
import { MAX_PAISE } from './validation';

export const STORAGE_KEYS = {
  TRANSACTIONS: 'moneywise.v1.transactions',
  GOAL: 'moneywise.v1.goal',
  BUDGETS: 'moneywise.v1.budgets',
  WISHLIST: 'moneywise.v1.wishlist',
  META: 'moneywise.v1.meta',
  INTRO_SEEN: 'moneywise.v1.introSeen',
} as const;

export function readIntroSeen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.INTRO_SEEN) === 'true';
  } catch {
    return false;
  }
}

export function writeIntroSeen(seen: boolean): void {
  try {
    if (seen) {
      window.localStorage.setItem(STORAGE_KEYS.INTRO_SEEN, 'true');
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.INTRO_SEEN);
    }
  } catch {
    // Ignore storage errors safely
  }
}

export interface LoadedStoreState {
  transactions: Transaction[];
  goal: SavingsGoal | null;
  budgets: CategoryBudgets;
  wishlist: WishlistItem[];
  meta: AppMeta;
  storageAvailable: boolean;
  recoveredFromError: boolean;
}

function safeGetItem(key: string): { ok: boolean; value: string | null } {
  try {
    return { ok: true, value: window.localStorage.getItem(key) };
  } catch {
    return { ok: false, value: null };
  }
}

function safeSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function isValidStoredTransaction(raw: unknown): raw is Transaction {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id) return false;
  if (typeof obj.date !== 'string' || !parseISODateParts(obj.date)) return false;
  if (obj.type !== 'in' && obj.type !== 'out') return false;
  if (typeof obj.category !== 'string') return false;
  if (
    obj.type === 'in' &&
    !(INCOME_CATEGORIES as readonly string[]).includes(obj.category)
  ) {
    return false;
  }
  if (
    obj.type === 'out' &&
    !(EXPENSE_CATEGORIES as readonly string[]).includes(obj.category)
  ) {
    return false;
  }
  if (
    typeof obj.amountPaise !== 'number' ||
    !Number.isInteger(obj.amountPaise) ||
    obj.amountPaise <= 0
  ) {
    return false;
  }
  if (typeof obj.note !== 'string') return false;
  if (typeof obj.createdAt !== 'number' || !Number.isFinite(obj.createdAt)) {
    return false;
  }
  return true;
}

function isValidStoredGoal(raw: unknown): raw is SavingsGoal {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  const validCategories = GOAL_CATEGORY_OPTIONS.map((c) => c.id) as string[];
  if (typeof obj.category !== 'string' || !validCategories.includes(obj.category)) {
    return false;
  }
  if (typeof obj.title !== 'string' || !obj.title.trim()) return false;
  if (
    typeof obj.targetPaise !== 'number' ||
    !Number.isInteger(obj.targetPaise) ||
    obj.targetPaise <= 0
  ) {
    return false;
  }
  if (typeof obj.targetDate !== 'string' || !parseISODateParts(obj.targetDate)) {
    return false;
  }
  return true;
}

function isValidWishlistItem(raw: unknown): raw is WishlistItem {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return false;
  if (typeof obj.itemName !== 'string') return false;
  if (
    typeof obj.pricePaise !== 'number' ||
    !Number.isInteger(obj.pricePaise) ||
    obj.pricePaise <= 0 ||
    obj.pricePaise > MAX_PAISE
  ) {
    return false;
  }
  if (typeof obj.savedDate !== 'string' || !parseISODateParts(obj.savedDate)) {
    return false;
  }
  if (
    typeof obj.reconsiderDate !== 'string' ||
    !parseISODateParts(obj.reconsiderDate)
  ) {
    return false;
  }
  if (typeof obj.createdAt !== 'number' || !Number.isFinite(obj.createdAt)) {
    return false;
  }
  return true;
}

export function loadInitialState(): LoadedStoreState {
  const todayISO = getLocalTodayISO();
  const metaRead = safeGetItem(STORAGE_KEYS.META);
  const txRead = safeGetItem(STORAGE_KEYS.TRANSACTIONS);
  const goalRead = safeGetItem(STORAGE_KEYS.GOAL);
  const budgetsRead = safeGetItem(STORAGE_KEYS.BUDGETS);
  const wishlistRead = safeGetItem(STORAGE_KEYS.WISHLIST);

  const storageAvailable =
    metaRead.ok && txRead.ok && goalRead.ok && budgetsRead.ok && wishlistRead.ok;
  let recoveredFromError = false;

  // First visit check
  if (metaRead.ok && metaRead.value === null && txRead.value === null) {
    const demoTransactions = buildDemoTransactions(todayISO);
    const demoGoal = buildDemoGoal(todayISO);
    const demoBudgets: CategoryBudgets = {};
    const demoWishlist: WishlistItem[] = [];
    const demoMeta: AppMeta = {
      hasSeenIntro: false,
      isDemoData: true,
      initialized: true,
    };

    saveTransactions(demoTransactions);
    saveGoal(demoGoal);
    saveBudgets(demoBudgets);
    saveWishlist(demoWishlist);
    saveMeta(demoMeta);

    return {
      transactions: demoTransactions,
      goal: demoGoal,
      budgets: demoBudgets,
      wishlist: demoWishlist,
      meta: demoMeta,
      storageAvailable,
      recoveredFromError: false,
    };
  }

  let parsedMeta: AppMeta = {
    hasSeenIntro: true,
    isDemoData: false,
    initialized: true,
  };

  if (metaRead.value) {
    try {
      const m = JSON.parse(metaRead.value) as Partial<AppMeta>;
      parsedMeta = {
        hasSeenIntro: Boolean(m.hasSeenIntro),
        isDemoData: Boolean(m.isDemoData),
        initialized: true,
      };
    } catch {
      recoveredFromError = true;
    }
  }

  let parsedTransactions: Transaction[] = [];
  if (txRead.value) {
    try {
      const arr = JSON.parse(txRead.value);
      if (Array.isArray(arr)) {
        parsedTransactions = arr.filter(isValidStoredTransaction);
        if (parsedTransactions.length !== arr.length) {
          recoveredFromError = true;
        }
      } else {
        recoveredFromError = true;
      }
    } catch {
      recoveredFromError = true;
    }
  }

  let parsedGoal: SavingsGoal | null = null;
  if (goalRead.value && goalRead.value !== 'null') {
    try {
      const g = JSON.parse(goalRead.value);
      if (isValidStoredGoal(g)) {
        parsedGoal = g;
      } else if (
        g &&
        typeof g === 'object' &&
        typeof (g as Record<string, unknown>).targetPaise === 'number' &&
        typeof (g as Record<string, unknown>).targetDate === 'string'
      ) {
        // Backwards-safe migration if category missing
        const fallbackGoal = g as Record<string, unknown>;
        if (
          Number.isInteger(fallbackGoal.targetPaise) &&
          (fallbackGoal.targetPaise as number) > 0 &&
          parseISODateParts(fallbackGoal.targetDate as string)
        ) {
          parsedGoal = {
            category: 'other',
            title:
              typeof fallbackGoal.title === 'string' && fallbackGoal.title.trim()
                ? fallbackGoal.title.trim()
                : 'My Savings Goal',
            targetPaise: fallbackGoal.targetPaise as number,
            targetDate: fallbackGoal.targetDate as string,
            updatedAt:
              typeof fallbackGoal.updatedAt === 'number'
                ? fallbackGoal.updatedAt
                : Date.now(),
          };
        }
      } else {
        recoveredFromError = true;
      }
    } catch {
      recoveredFromError = true;
    }
  }

  const parsedBudgets: CategoryBudgets = {};
  if (budgetsRead.value && budgetsRead.value !== 'null') {
    try {
      const b = JSON.parse(budgetsRead.value);
      if (b && typeof b === 'object' && !Array.isArray(b)) {
        for (const [key, val] of Object.entries(b as Record<string, unknown>)) {
          if (
            (EXPENSE_CATEGORIES as readonly string[]).includes(key) &&
            typeof val === 'number' &&
            Number.isInteger(val) &&
            val > 0 &&
            val <= MAX_PAISE
          ) {
            parsedBudgets[key as ExpenseCategory] = val;
          } else {
            recoveredFromError = true;
          }
        }
      } else {
        recoveredFromError = true;
      }
    } catch {
      recoveredFromError = true;
    }
  }

  let parsedWishlist: WishlistItem[] = [];
  if (wishlistRead.value && wishlistRead.value !== 'null') {
    try {
      const w = JSON.parse(wishlistRead.value);
      if (Array.isArray(w)) {
        parsedWishlist = w.filter(isValidWishlistItem);
        if (parsedWishlist.length !== w.length) {
          recoveredFromError = true;
        }
      } else {
        recoveredFromError = true;
      }
    } catch {
      recoveredFromError = true;
    }
  }

  if (!storageAvailable) {
    const demoTransactions = buildDemoTransactions(todayISO);
    const demoGoal = buildDemoGoal(todayISO);
    return {
      transactions: demoTransactions,
      goal: demoGoal,
      budgets: {},
      wishlist: [],
      meta: { hasSeenIntro: false, isDemoData: true, initialized: true },
      storageAvailable: false,
      recoveredFromError: false,
    };
  }

  return {
    transactions: parsedTransactions,
    goal: parsedGoal,
    budgets: parsedBudgets,
    wishlist: parsedWishlist,
    meta: parsedMeta,
    storageAvailable,
    recoveredFromError,
  };
}

export function saveTransactions(transactions: Transaction[]): boolean {
  try {
    return safeSetItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  } catch {
    return false;
  }
}

export function saveGoal(goal: SavingsGoal | null): boolean {
  try {
    return safeSetItem(STORAGE_KEYS.GOAL, JSON.stringify(goal));
  } catch {
    return false;
  }
}

export function saveMeta(meta: AppMeta): boolean {
  try {
    return safeSetItem(STORAGE_KEYS.META, JSON.stringify(meta));
  } catch {
    return false;
  }
}

export function saveBudgets(budgets: CategoryBudgets): boolean {
  try {
    return safeSetItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
  } catch {
    return false;
  }
}

export function saveWishlist(wishlist: WishlistItem[]): boolean {
  try {
    return safeSetItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
  } catch {
    return false;
  }
}

export function buildBackupPayload(
  transactions: Transaction[],
  goal: SavingsGoal | null,
  budgets: CategoryBudgets
): MoneyWiseBackup {
  return {
    app: 'MoneyWise',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    transactions,
    goal,
    budgets,
  };
}
