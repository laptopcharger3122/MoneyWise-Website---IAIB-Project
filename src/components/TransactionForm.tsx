import React, { useEffect, useId, useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp } from 'lucide-react';
import { getLocalTodayISO, paiseToInputString, rupeesStringToPaise } from '../calc';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  Transaction,
  TransactionCategory,
  TransactionDraft,
  TransactionPrefill,
  TransactionType,
} from '../types';
import {
  MAX_NOTE_LENGTH,
  TransactionFieldErrors,
  validateTransactionDraft,
} from '../validation';

interface TransactionFormProps {
  editingTransaction?: Transaction | null;
  prefill?: TransactionPrefill | null;
  onSubmit: (data: {
    date: string;
    type: TransactionType;
    category: TransactionCategory;
    amountPaise: number;
    note: string;
  }) => void;
  onCancel?: () => void;
  submitLabel?: string;
}

function buildInitialDraft(
  editing: Transaction | null | undefined,
  prefill: TransactionPrefill | null | undefined,
  todayISO: string
): TransactionDraft {
  if (editing) {
    return {
      date: editing.date,
      type: editing.type,
      category: editing.category,
      amount: paiseToInputString(editing.amountPaise),
      note: editing.note,
    };
  }
  if (prefill) {
    return {
      date: prefill.date,
      type: prefill.type,
      category: prefill.category,
      amount: prefill.amount,
      note: prefill.note.slice(0, MAX_NOTE_LENGTH),
    };
  }
  return {
    date: todayISO,
    type: 'out',
    category: EXPENSE_CATEGORIES[0],
    amount: '',
    note: '',
  };
}

export function TransactionForm({
  editingTransaction,
  prefill,
  onSubmit,
  onCancel,
  submitLabel,
}: TransactionFormProps) {
  const formId = useId();
  const todayISO = getLocalTodayISO();
  const [draft, setDraft] = useState<TransactionDraft>(() =>
    buildInitialDraft(editingTransaction, prefill, todayISO)
  );
  const [errors, setErrors] = useState<TransactionFieldErrors>({});

  useEffect(() => {
    setDraft(buildInitialDraft(editingTransaction, prefill, getLocalTodayISO()));
    setErrors({});
  }, [editingTransaction, prefill]);

  const categoriesForType =
    draft.type === 'in' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    const validList: readonly string[] =
      nextType === 'in' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const nextCategory = validList.includes(draft.category)
      ? draft.category
      : validList[0];

    setDraft((prev) => ({
      ...prev,
      type: nextType,
      category: nextCategory,
    }));
    setErrors((prev) => ({ ...prev, type: undefined, category: undefined }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const currentToday = getLocalTodayISO();
    const result = validateTransactionDraft(draft, currentToday);

    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    onSubmit({
      date: draft.date.trim(),
      type: draft.type,
      category: draft.category as TransactionCategory,
      amountPaise: rupeesStringToPaise(draft.amount),
      note: draft.note.trim(),
    });

    if (!editingTransaction) {
      setDraft({
        date: currentToday,
        type: draft.type,
        category:
          draft.type === 'in' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
        amount: '',
        note: '',
      });
    }
    setErrors({});
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Type Segmented Selector */}
      <div>
        <span className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
          Transaction Type
        </span>
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--line)] bg-[var(--cream)] p-1">
          <button
            type="button"
            onClick={() => handleTypeChange('out')}
            aria-pressed={draft.type === 'out'}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-md px-3 text-sm font-bold transition-colors whitespace-nowrap ${
              draft.type === 'out'
                ? 'bg-[var(--surface-tint-expense)] text-[var(--expense)] ring-1 ring-[var(--expense)]'
                : 'text-[var(--muted)] hover:text-[var(--navy)]'
            }`}
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
            <span>− Money Out</span>
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('in')}
            aria-pressed={draft.type === 'in'}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-md px-3 text-sm font-bold transition-colors whitespace-nowrap ${
              draft.type === 'in'
                ? 'bg-[var(--surface-tint-income)] text-[var(--income)] ring-1 ring-[var(--income)]'
                : 'text-[var(--muted)] hover:text-[var(--navy)]'
            }`}
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
            <span>+ Money In</span>
          </button>
        </div>
        {errors.type && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.type}</span>
          </p>
        )}
      </div>

      {/* Date & Amount row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${formId}-date`}
            className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
          >
            Date
          </label>
          <input
            id={`${formId}-date`}
            type="date"
            value={draft.date}
            min="2000-01-01"
            max={todayISO}
            onChange={(e) => {
              setDraft((prev) => ({ ...prev, date: e.target.value }));
              if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
            }}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? `${formId}-date-err` : undefined}
            className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream-surface)] px-3.5 py-2.5 font-mono text-sm text-[var(--navy)] transition-colors focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
              errors.date ? 'border-[var(--error-text)]' : 'border-[var(--line)]'
            }`}
          />
          {errors.date && (
            <p
              id={`${formId}-date-err`}
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.date}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${formId}-amount`}
            className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
          >
            Amount (₹)
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-sm font-bold text-[var(--muted)]"
            >
              ₹
            </span>
            <input
              id={`${formId}-amount`}
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={draft.amount}
              onChange={(e) => {
                setDraft((prev) => ({ ...prev, amount: e.target.value }));
                if (errors.amount)
                  setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={
                errors.amount ? `${formId}-amount-err` : undefined
              }
              className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream-surface)] py-2.5 pr-3.5 pl-8 font-mono text-sm text-[var(--navy)] tabular-nums placeholder:text-[var(--muted)]/60 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
                errors.amount
                  ? 'border-[var(--error-text)]'
                  : 'border-[var(--line)]'
              }`}
            />
          </div>
          {errors.amount && (
            <p
              id={`${formId}-amount-err`}
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.amount}</span>
            </p>
          )}
        </div>
      </div>

      {/* Category */}
      <div>
        <label
          htmlFor={`${formId}-category`}
          className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
        >
          Category
        </label>
        <select
          id={`${formId}-category`}
          value={draft.category}
          onChange={(e) => {
            setDraft((prev) => ({ ...prev, category: e.target.value }));
            if (errors.category)
              setErrors((prev) => ({ ...prev, category: undefined }));
          }}
          aria-invalid={Boolean(errors.category)}
          aria-describedby={
            errors.category ? `${formId}-cat-err` : undefined
          }
          className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream-surface)] px-3.5 py-2.5 text-sm text-[var(--navy)] focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
            errors.category
              ? 'border-[var(--error-text)]'
              : 'border-[var(--line)]'
          }`}
        >
          {categoriesForType.map((cat) => (
            <option
              key={cat}
              value={cat}
              className="bg-[var(--cream-surface)] text-[var(--navy)]"
            >
              {cat}
            </option>
          ))}
        </select>
        {errors.category && (
          <p
            id={`${formId}-cat-err`}
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.category}</span>
          </p>
        )}
      </div>

      {/* Optional Note */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor={`${formId}-note`}
            className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
          >
            Note (Optional)
          </label>
          <span
            className={`font-mono text-[11px] tabular-nums ${
              draft.note.length > MAX_NOTE_LENGTH
                ? 'font-semibold text-[var(--error-text)]'
                : 'text-[var(--muted)]'
            }`}
          >
            {draft.note.length}/{MAX_NOTE_LENGTH}
          </span>
        </div>
        <input
          id={`${formId}-note`}
          type="text"
          placeholder="e.g. Canteen lunch, metro card, monthly allowance"
          value={draft.note}
          onChange={(e) => {
            setDraft((prev) => ({ ...prev, note: e.target.value }));
            if (errors.note) setErrors((prev) => ({ ...prev, note: undefined }));
          }}
          aria-invalid={Boolean(errors.note)}
          aria-describedby={errors.note ? `${formId}-note-err` : undefined}
          className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream-surface)] px-3.5 py-2.5 text-sm text-[var(--navy)] placeholder:text-[var(--muted)]/60 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
            errors.note
              ? 'border-[var(--error-text)]'
              : 'border-[var(--line)]'
          }`}
        />
        {errors.note && (
          <p
            id={`${formId}-note-err`}
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.note}</span>
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-lg border border-[var(--navy)] bg-transparent px-5 py-2.5 text-sm font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="btn-primary-ledger min-h-[44px] rounded-lg px-6 py-2.5 text-sm font-bold whitespace-nowrap"
        >
          {submitLabel ??
            (editingTransaction ? 'Save Changes' : 'Add Transaction')}
        </button>
      </div>
    </form>
  );
}
