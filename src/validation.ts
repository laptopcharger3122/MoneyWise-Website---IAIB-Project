import { paiseToInputString, parseISODateParts } from './calc';
import {
  CategoryBudgets,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  GOAL_CATEGORY_OPTIONS,
  GoalCategoryId,
  GoalDraft,
  INCOME_CATEGORIES,
  MoneyWiseBackup,
  SavingsGoal,
  Transaction,
  TransactionCategory,
  TransactionDraft,
  TransactionType,
} from './types';

export const MAX_RUPEES = 1_00_00_000; // ₹1,00,00,000 (1 crore)
export const MAX_PAISE = MAX_RUPEES * 100;
export const MIN_DATE_ISO = '2000-01-01';
export const MAX_NOTE_LENGTH = 80;
export const MAX_GOAL_TITLE_LENGTH = 60;
export const MAX_ITEM_NAME_LENGTH = 40;

export type TransactionFieldErrors = Partial<
  Record<'date' | 'type' | 'category' | 'amount' | 'note', string>
>;

export type GoalFieldErrors = Partial<
  Record<'category' | 'title' | 'targetAmount' | 'targetDate', string>
>;

function validateAmountField(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Enter an amount in ₹.';
  }

  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return 'Enter a valid positive number (digits and optional decimal only).';
  }

  const dotIndex = trimmed.indexOf('.');
  if (dotIndex !== -1 && trimmed.length - dotIndex - 1 > 2) {
    return 'Use at most 2 decimal places for paise.';
  }

  const value = Number(trimmed);
  if (!Number.isFinite(value) || value <= 0) {
    return 'Amount must be greater than ₹0.';
  }

  if (value > MAX_RUPEES) {
    return 'Amount cannot exceed ₹1,00,00,000.';
  }

  return undefined;
}

export function validateTransactionDraft(
  draft: TransactionDraft,
  todayISO: string
): { valid: boolean; errors: TransactionFieldErrors } {
  const errors: TransactionFieldErrors = {};

  // Date check
  const dateTrimmed = draft.date.trim();
  if (!dateTrimmed) {
    errors.date = 'Select a transaction date.';
  } else if (!parseISODateParts(dateTrimmed)) {
    errors.date = 'Enter a valid calendar date.';
  } else if (dateTrimmed < MIN_DATE_ISO) {
    errors.date = 'Date cannot be earlier than 01 Jan 2000.';
  } else if (dateTrimmed > todayISO) {
    errors.date = 'Date cannot be in the future.';
  }

  // Type check
  if (draft.type !== 'in' && draft.type !== 'out') {
    errors.type = 'Choose Money In or Money Out.';
  }

  // Category check matched to type
  const categoryTrimmed = draft.category.trim();
  if (!categoryTrimmed) {
    errors.category = 'Select a category.';
  } else if (draft.type === 'in') {
    if (!(INCOME_CATEGORIES as readonly string[]).includes(categoryTrimmed)) {
      errors.category = 'Choose an income category for Money In.';
    }
  } else if (draft.type === 'out') {
    if (!(EXPENSE_CATEGORIES as readonly string[]).includes(categoryTrimmed)) {
      errors.category = 'Choose an expense category for Money Out.';
    }
  }

  // Amount check
  const amountError = validateAmountField(draft.amount);
  if (amountError) {
    errors.amount = amountError;
  }

  // Note check (optional, max 80 chars)
  if (draft.note.length > MAX_NOTE_LENGTH) {
    errors.note = `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateGoalDraft(
  draft: GoalDraft,
  todayISO: string
): { valid: boolean; errors: GoalFieldErrors } {
  const errors: GoalFieldErrors = {};

  const validCategoryIds = GOAL_CATEGORY_OPTIONS.map((c) => c.id);
  if (!validCategoryIds.includes(draft.category)) {
    errors.category = 'Choose a goal category.';
  }

  const trimmedTitle = draft.title.trim();
  if (!trimmedTitle) {
    errors.title =
      draft.category === 'other'
        ? 'Enter a custom name for your goal.'
        : 'Enter a goal name.';
  } else if (trimmedTitle.length > MAX_GOAL_TITLE_LENGTH) {
    errors.title = `Goal name must be ${MAX_GOAL_TITLE_LENGTH} characters or fewer.`;
  }

  const amountError = validateAmountField(draft.targetAmount);
  if (amountError) {
    errors.targetAmount = amountError;
  }

  const dateTrimmed = draft.targetDate.trim();
  if (!dateTrimmed) {
    errors.targetDate = 'Choose a target date.';
  } else if (!parseISODateParts(dateTrimmed)) {
    errors.targetDate = 'Enter a valid calendar date.';
  } else if (dateTrimmed < todayISO) {
    errors.targetDate = 'Target date must be today or later.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export type PurchaseFieldErrors = Partial<Record<'itemName' | 'price', string>>;

export function validatePurchaseDraft(draft: {
  itemName: string;
  price: string;
}): { valid: boolean; errors: PurchaseFieldErrors } {
  const errors: PurchaseFieldErrors = {};

  if (draft.itemName.length > MAX_ITEM_NAME_LENGTH) {
    errors.itemName = `Item name must be ${MAX_ITEM_NAME_LENGTH} characters or fewer.`;
  }

  const priceError = validateAmountField(draft.price);
  if (priceError) {
    errors.price = priceError;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export type BudgetFieldErrors = Partial<Record<ExpenseCategory, string>>;

export function validateBudgetDrafts(
  drafts: Record<ExpenseCategory, string>
): { valid: boolean; errors: BudgetFieldErrors } {
  const errors: BudgetFieldErrors = {};

  for (const cat of EXPENSE_CATEGORIES) {
    const raw = drafts[cat] ?? '';
    if (!raw.trim()) {
      continue;
    }
    const err = validateAmountField(raw);
    if (err) {
      errors[cat] = err;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export type BackupValidationResult =
  | { valid: true; data: MoneyWiseBackup }
  | { valid: false; error: string };

export function validateBackupPayload(
  raw: unknown,
  todayISO: string
): BackupValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      error: 'Invalid backup file: expected a JSON backup object.',
    };
  }

  const root = raw as Record<string, unknown>;

  if (root.app !== 'MoneyWise' || root.schemaVersion !== 1) {
    return {
      valid: false,
      error:
        'Unrecognized backup format. Export a fresh MoneyWise backup JSON file and try again.',
    };
  }

  if (!Array.isArray(root.transactions)) {
    return {
      valid: false,
      error: 'Invalid backup file: "transactions" must be a list.',
    };
  }

  const seenIds = new Set<string>();
  const validatedTransactions: Transaction[] = [];

  for (let i = 0; i < root.transactions.length; i += 1) {
    const item = root.transactions[i];
    const rowLabel = `Transaction #${i + 1}`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: `${rowLabel} is not a valid object.` };
    }
    const rec = item as Record<string, unknown>;

    if (typeof rec.id !== 'string' || !rec.id.trim()) {
      return { valid: false, error: `${rowLabel} is missing a valid id.` };
    }
    if (seenIds.has(rec.id)) {
      return {
        valid: false,
        error: `${rowLabel} has a duplicate id (${rec.id}).`,
      };
    }
    seenIds.add(rec.id);

    if (typeof rec.date !== 'string') {
      return { valid: false, error: `${rowLabel} is missing a date.` };
    }
    if (rec.type !== 'in' && rec.type !== 'out') {
      return { valid: false, error: `${rowLabel} has an invalid type.` };
    }
    if (typeof rec.category !== 'string') {
      return { valid: false, error: `${rowLabel} is missing a category.` };
    }
    if (
      typeof rec.amountPaise !== 'number' ||
      !Number.isInteger(rec.amountPaise) ||
      rec.amountPaise <= 0 ||
      rec.amountPaise > MAX_PAISE
    ) {
      return {
        valid: false,
        error: `${rowLabel} has an invalid amount (must be positive integer paise up to ₹1,00,00,000).`,
      };
    }
    if (typeof rec.note !== 'string') {
      return { valid: false, error: `${rowLabel} has an invalid note.` };
    }
    if (typeof rec.createdAt !== 'number' || !Number.isFinite(rec.createdAt)) {
      return { valid: false, error: `${rowLabel} has an invalid timestamp.` };
    }

    const txValidation = validateTransactionDraft(
      {
        date: rec.date,
        type: rec.type,
        category: rec.category,
        amount: paiseToInputString(rec.amountPaise),
        note: rec.note,
      },
      todayISO
    );

    if (!txValidation.valid) {
      const firstErr = Object.values(txValidation.errors).find(Boolean);
      return {
        valid: false,
        error: `${rowLabel} failed validation: ${firstErr ?? 'invalid fields.'}`,
      };
    }

    validatedTransactions.push({
      id: rec.id,
      date: rec.date.trim(),
      type: rec.type as TransactionType,
      category: rec.category as TransactionCategory,
      amountPaise: rec.amountPaise,
      note: rec.note,
      createdAt: rec.createdAt,
    });
  }

  let validatedGoal: SavingsGoal | null = null;
  if (root.goal !== undefined && root.goal !== null) {
    if (typeof root.goal !== 'object' || Array.isArray(root.goal)) {
      return { valid: false, error: 'Invalid backup file: goal must be an object or null.' };
    }
    const g = root.goal as Record<string, unknown>;
    const validGoalCats = GOAL_CATEGORY_OPTIONS.map((c) => c.id) as string[];

    if (typeof g.category !== 'string' || !validGoalCats.includes(g.category)) {
      return { valid: false, error: 'Saved goal has an unknown category.' };
    }
    if (
      typeof g.title !== 'string' ||
      !g.title.trim() ||
      g.title.trim().length > MAX_GOAL_TITLE_LENGTH
    ) {
      return {
        valid: false,
        error: `Saved goal title must be 1–${MAX_GOAL_TITLE_LENGTH} characters.`,
      };
    }
    if (
      typeof g.targetPaise !== 'number' ||
      !Number.isInteger(g.targetPaise) ||
      g.targetPaise <= 0 ||
      g.targetPaise > MAX_PAISE
    ) {
      return {
        valid: false,
        error: 'Saved goal target amount must be between ₹0.01 and ₹1,00,00,000.',
      };
    }
    if (
      typeof g.targetDate !== 'string' ||
      !parseISODateParts(g.targetDate.trim()) ||
      g.targetDate.trim() < MIN_DATE_ISO
    ) {
      return {
        valid: false,
        error: 'Saved goal has an invalid target date.',
      };
    }

    validatedGoal = {
      category: g.category as GoalCategoryId,
      title: g.title.trim(),
      targetPaise: g.targetPaise,
      targetDate: g.targetDate.trim(),
      updatedAt:
        typeof g.updatedAt === 'number' && Number.isFinite(g.updatedAt)
          ? g.updatedAt
          : Date.now(),
    };
  }

  const validatedBudgets: CategoryBudgets = {};
  if (root.budgets !== undefined && root.budgets !== null) {
    if (typeof root.budgets !== 'object' || Array.isArray(root.budgets)) {
      return {
        valid: false,
        error: 'Invalid backup file: budgets must be a category map.',
      };
    }
    const b = root.budgets as Record<string, unknown>;
    for (const [key, val] of Object.entries(b)) {
      if (!(EXPENSE_CATEGORIES as readonly string[]).includes(key)) {
        return {
          valid: false,
          error: `Backup contains unknown budget category "${key}".`,
        };
      }
      if (val === undefined || val === null) {
        continue;
      }
      if (
        typeof val !== 'number' ||
        !Number.isInteger(val) ||
        val <= 0 ||
        val > MAX_PAISE
      ) {
        return {
          valid: false,
          error: `Budget limit for "${key}" must be a positive amount up to ₹1,00,00,000.`,
        };
      }
      validatedBudgets[key as ExpenseCategory] = val;
    }
  }

  return {
    valid: true,
    data: {
      app: 'MoneyWise',
      schemaVersion: 1,
      exportedAt:
        typeof root.exportedAt === 'string' && root.exportedAt
          ? root.exportedAt
          : new Date().toISOString(),
      transactions: validatedTransactions,
      goal: validatedGoal,
      budgets: validatedBudgets,
    },
  };
}
