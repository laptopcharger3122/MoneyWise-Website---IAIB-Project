import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Bike,
  BookOpen,
  CheckCircle2,
  Compass,
  Laptop,
  PencilLine,
  Shirt,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  GoalCalculation,
  addDaysISO,
  formatINR,
  formatShortDate,
  getLocalTodayISO,
  paiseToInputString,
  rupeesStringToPaise,
} from '../calc';
import {
  CategoryBudgets,
  GoalCategoryId,
  GoalDraft,
  GOAL_CATEGORY_OPTIONS,
  SavingsGoal,
  Transaction,
  TransactionPrefill,
  WishlistItem,
} from '../types';
import {
  GoalFieldErrors,
  MAX_GOAL_TITLE_LENGTH,
  validateGoalDraft,
} from '../validation';
import { PurchaseSimulator } from './PurchaseSimulator';
import { ShouldIBuyHelper } from './ShouldIBuyHelper';
import { GoalProgressRing } from './charts/GoalProgressRing';

interface SavingsGoalsViewProps {
  goalCalc: GoalCalculation;
  balancePaise: number;
  transactions: Transaction[];
  budgets: CategoryBudgets;
  wishlist: WishlistItem[];
  focusExtendSignal: number;
  focusSimulatorSignal: number;
  focusDecisionSignal: number;
  onSaveGoal: (goal: SavingsGoal) => void;
  onRequestClearGoal: () => void;
  onRecordAsExpense: (prefill: TransactionPrefill) => void;
  onAddWishlistItem: (item: { itemName: string; pricePaise: number }) => void;
  onRemoveWishlistItem: (id: string) => void;
}

const CATEGORY_ICONS: Record<
  GoalCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  vehicle: Bike,
  sport: Trophy,
  clothing: Shirt,
  travel: Compass,
  stationery: BookOpen,
  tech: Laptop,
  other: PencilLine,
};

function buildInitialGoalDraft(
  goal: SavingsGoal | null,
  todayISO: string
): GoalDraft {
  if (goal) {
    return {
      category: goal.category,
      title: goal.title,
      targetAmount: paiseToInputString(goal.targetPaise),
      targetDate: goal.targetDate,
    };
  }
  return {
    category: 'tech',
    title: 'Study Desk & Tablet Fund',
    targetAmount: '',
    targetDate: addDaysISO(todayISO, 30),
  };
}

export function SavingsGoalsView({
  goalCalc,
  balancePaise,
  transactions,
  budgets,
  wishlist,
  focusExtendSignal,
  focusSimulatorSignal,
  focusDecisionSignal,
  onSaveGoal,
  onRequestClearGoal,
  onRecordAsExpense,
  onAddWishlistItem,
  onRemoveWishlistItem,
}: SavingsGoalsViewProps) {
  const formId = useId();
  const todayISO = getLocalTodayISO();
  const dateInputRef = useRef<HTMLInputElement>(null);
  const customTitleRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState<GoalDraft>(() =>
    buildInitialGoalDraft(goalCalc.goal, todayISO)
  );
  const [errors, setErrors] = useState<GoalFieldErrors>({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(buildInitialGoalDraft(goalCalc.goal, getLocalTodayISO()));
    setErrors({});
  }, [goalCalc.goal]);

  useEffect(() => {
    if (focusExtendSignal > 0 && dateInputRef.current) {
      const currentToday = getLocalTodayISO();
      setDraft((prev) =>
        prev.targetDate < currentToday
          ? { ...prev, targetDate: addDaysISO(currentToday, 14) }
          : prev
      );
      setErrors((prev) => ({ ...prev, targetDate: undefined }));
      dateInputRef.current.focus();
      dateInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focusExtendSignal]);

  const handleCategorySelect = (catId: GoalCategoryId) => {
    const chosen = GOAL_CATEGORY_OPTIONS.find((c) => c.id === catId);
    const prevPreset = GOAL_CATEGORY_OPTIONS.find((c) => c.id === draft.category);

    let nextTitle = draft.title;
    if (catId === 'other') {
      if (prevPreset && draft.title === prevPreset.defaultTitle) {
        nextTitle = '';
      }
      window.setTimeout(() => customTitleRef.current?.focus(), 20);
    } else if (
      !draft.title.trim() ||
      (prevPreset && draft.title === prevPreset.defaultTitle)
    ) {
      nextTitle = chosen?.defaultTitle ?? '';
    }

    setDraft((prev) => ({
      ...prev,
      category: catId,
      title: nextTitle,
    }));
    setErrors((prev) => ({ ...prev, category: undefined, title: undefined }));
  };

  const handleExtendGoal = () => {
    const extendedDate = addDaysISO(getLocalTodayISO(), 14);
    setDraft((prev) => ({ ...prev, targetDate: extendedDate }));
    setErrors((prev) => ({ ...prev, targetDate: undefined }));
    dateInputRef.current?.focus();
    dateInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currentToday = getLocalTodayISO();
    const validation = validateGoalDraft(draft, currentToday);

    if (!validation.valid) {
      setErrors(validation.errors);
      setSavedNotice(false);
      return;
    }

    onSaveGoal({
      category: draft.category,
      title: draft.title.trim(),
      targetPaise: rupeesStringToPaise(draft.targetAmount),
      targetDate: draft.targetDate.trim(),
      updatedAt: Date.now(),
    });
    setErrors({});
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Goal Live Status & Milestones */}
        <section
          aria-label="Current savings goal status"
          className="ledger-card flex flex-col justify-between rounded-xl rounded-tr-3xl p-5 sm:p-6 xl:col-span-6"
        >
          {goalCalc.state === 'no_goal' ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <GoalProgressRing progressPct={0} state="no_goal" size={156} />
              <h2 className="mt-5 font-serif text-2xl text-[var(--navy)]">
                Set your first savings target
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                Pick a category on the right—Vehicle, Sport, Clothing, Travel,
                Stationery, Tech &amp; Study, or Other—and MoneyWise will
                calculate your exact daily savings pace.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">
                    {GOAL_CATEGORY_OPTIONS.find(
                      (c) => c.id === goalCalc.goal?.category
                    )?.label ?? 'Savings'}{' '}
                    Goal
                  </p>
                  <h2 className="mt-1 break-words font-serif text-2xl text-[var(--navy)]">
                    {goalCalc.goal?.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onRequestClearGoal}
                  aria-label="Remove savings goal"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] px-3.5 py-2 text-xs font-semibold text-[var(--navy)] transition-colors hover:border-[var(--expense)] hover:bg-[var(--surface-tint-expense)] hover:text-[var(--expense)] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear goal</span>
                </button>
              </div>

              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <GoalProgressRing
                  progressPct={goalCalc.progressPct}
                  state={goalCalc.state}
                  size={160}
                  strokeWidth={14}
                />

                <dl className="grid w-full grid-cols-2 gap-4">
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Target
                    </dt>
                    <dd className="mt-1 font-mono text-lg font-bold text-[var(--navy)] tabular-nums">
                      {formatINR(goalCalc.goal!.targetPaise)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Current Balance
                    </dt>
                    <dd
                      className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                        balancePaise < 0
                          ? 'text-[var(--expense)]'
                          : 'text-[var(--income)]'
                      }`}
                    >
                      {formatINR(balancePaise)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Remaining
                    </dt>
                    <dd className="mt-1 font-mono text-lg font-bold text-[var(--navy)] tabular-nums">
                      {formatINR(goalCalc.remainingPaise)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Days Left
                    </dt>
                    <dd className="mt-1 font-mono text-lg font-bold text-[var(--navy)] tabular-nums">
                      {goalCalc.daysLeft < 0
                        ? `${Math.abs(goalCalc.daysLeft)}d overdue`
                        : goalCalc.daysLeft === 0
                          ? 'Due today'
                          : `${goalCalc.daysLeft} days`}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Goal State Callout */}
              <div
                className={`rounded-lg border p-4 text-[var(--navy)] ${
                  goalCalc.state === 'completed'
                    ? 'border-[var(--income)] bg-[var(--surface-tint-income)]'
                    : goalCalc.state === 'expired'
                      ? 'border-[var(--expense)] bg-[var(--surface-tint-expense)]'
                      : goalCalc.state === 'due_today'
                        ? 'border-[var(--gold)] bg-[var(--surface-tint-gold)]'
                        : 'border-[var(--navy)] bg-[var(--surface-tint-blue)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {goalCalc.state === 'completed' ? (
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--income)]"
                        aria-hidden="true"
                      />
                    ) : goalCalc.state === 'expired' ? (
                      <AlertTriangle
                        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--expense)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Award
                        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--blue)]"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p className="text-sm font-semibold leading-relaxed">
                        {goalCalc.dailyCopy}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[var(--muted)]">
                        Target date: {formatShortDate(goalCalc.goal!.targetDate)}
                      </p>
                    </div>
                  </div>

                  {goalCalc.state === 'expired' && (
                    <button
                      type="button"
                      onClick={handleExtendGoal}
                      className="btn-primary-ledger min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
                    >
                      Extend goal
                    </button>
                  )}
                </div>
              </div>

              {/* Gold Coin-Style Milestone Badges (25 / 50 / 75 / 100%) */}
              <div>
                <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Milestone Coins
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {goalCalc.milestones.map((m) => (
                    <div
                      key={m.percent}
                      className={`flex flex-col items-center rounded-xl border p-3 text-center transition-colors ${
                        m.reached
                          ? 'border-[var(--gold)] bg-[var(--surface-tint-gold)] text-[var(--navy)]'
                          : 'border-[var(--line)] bg-[var(--cream)] text-[var(--muted)]'
                      }`}
                    >
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-full border-2 font-mono text-xs font-bold tabular-nums ${
                          m.reached
                            ? 'border-[var(--navy)] bg-[var(--gold)] text-[var(--navy)] shadow-[inset_0_0_0_2px_var(--cream-surface)]'
                            : 'border-dashed border-[var(--line)] bg-[var(--cream-surface)] text-[var(--muted)]'
                        }`}
                      >
                        {m.percent}%
                      </div>
                      <p className="mt-2 font-mono text-[11px] font-semibold uppercase tracking-wider">
                        {m.reached ? 'Earned' : 'Locked'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Set / Edit Goal Form */}
        <section
          aria-label="Configure savings goal"
          className="ledger-card rounded-xl rounded-bl-3xl p-5 sm:p-6 xl:col-span-6"
        >
          <div className="mb-5 border-b border-[var(--line)] pb-3">
            <h2 className="font-serif text-xl text-[var(--navy)]">
              {goalCalc.goal ? 'Update Savings Goal' : 'Create Savings Goal'}
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Choose a category or select Other to write your own custom goal
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Broad Category Selector */}
            <div>
              <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Choose Goal Category
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {GOAL_CATEGORY_OPTIONS.map((opt) => {
                  const Icon = CATEGORY_ICONS[opt.id];
                  const selected = draft.category === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleCategorySelect(opt.id)}
                      aria-pressed={selected}
                      className={`flex min-h-[48px] items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                        selected
                          ? 'border-[var(--blue)] bg-[var(--blue)] text-[var(--cream)]'
                          : 'border-[var(--line)] bg-[var(--cream)] text-[var(--navy)] hover:border-[var(--navy)]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {errors.category && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.category}</span>
                </p>
              )}
            </div>

            {/* Goal Name / Custom Input */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor={`${formId}-title`}
                  className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  {draft.category === 'other'
                    ? 'Custom Goal Name'
                    : 'Goal Name'}
                </label>
                <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                  {draft.title.length}/{MAX_GOAL_TITLE_LENGTH}
                </span>
              </div>
              <input
                ref={customTitleRef}
                id={`${formId}-title`}
                type="text"
                placeholder={
                  draft.category === 'other'
                    ? 'Type whatever goal you like (e.g. Guitar, Science Kit)'
                    : 'Personalize your goal title'
                }
                value={draft.title}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, title: e.target.value }));
                  if (errors.title)
                    setErrors((prev) => ({ ...prev, title: undefined }));
                }}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={
                  errors.title ? `${formId}-title-err` : undefined
                }
                className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream)] px-3.5 py-2.5 text-sm text-[var(--navy)] placeholder:text-[var(--muted)]/65 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
                  errors.title ? 'border-[var(--error-text)]' : 'border-[var(--line)]'
                }`}
              />
              {errors.title && (
                <p
                  id={`${formId}-title-err`}
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.title}</span>
                </p>
              )}
            </div>

            {/* Target Amount & Target Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${formId}-target`}
                  className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  Target Amount (₹)
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-sm font-bold text-[var(--muted)]"
                  >
                    ₹
                  </span>
                  <input
                    id={`${formId}-target`}
                    type="text"
                    inputMode="decimal"
                    placeholder="5000"
                    value={draft.targetAmount}
                    onChange={(e) => {
                      setDraft((prev) => ({
                        ...prev,
                        targetAmount: e.target.value,
                      }));
                      if (errors.targetAmount)
                        setErrors((prev) => ({
                          ...prev,
                          targetAmount: undefined,
                        }));
                    }}
                    aria-invalid={Boolean(errors.targetAmount)}
                    aria-describedby={
                      errors.targetAmount ? `${formId}-target-err` : undefined
                    }
                    className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream)] py-2.5 pr-3.5 pl-8 font-mono text-sm text-[var(--navy)] tabular-nums placeholder:text-[var(--muted)]/65 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
                      errors.targetAmount
                        ? 'border-[var(--error-text)]'
                        : 'border-[var(--line)]'
                    }`}
                  />
                </div>
                {errors.targetAmount && (
                  <p
                    id={`${formId}-target-err`}
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.targetAmount}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${formId}-date`}
                  className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  Target Date
                </label>
                <input
                  ref={dateInputRef}
                  id={`${formId}-date`}
                  type="date"
                  min={todayISO}
                  value={draft.targetDate}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      targetDate: e.target.value,
                    }));
                    if (errors.targetDate)
                      setErrors((prev) => ({ ...prev, targetDate: undefined }));
                  }}
                  aria-invalid={Boolean(errors.targetDate)}
                  aria-describedby={
                    errors.targetDate ? `${formId}-date-err` : undefined
                  }
                  className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream)] px-3.5 py-2.5 font-mono text-sm text-[var(--navy)] focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
                    errors.targetDate
                      ? 'border-[var(--error-text)]'
                      : 'border-[var(--line)]'
                  }`}
                />
                {errors.targetDate && (
                  <p
                    id={`${formId}-date-err`}
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.targetDate}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {savedNotice ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--income)]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Savings goal saved</span>
                </span>
              ) : (
                <span />
              )}

              <button
                type="submit"
                className="btn-primary-ledger min-h-[44px] rounded-lg px-6 py-2.5 text-sm font-bold whitespace-nowrap"
              >
                {goalCalc.goal ? 'Save Goal Changes' : 'Set Savings Goal'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Rule-Based Decision Helper & 7-Day Wishlist */}
      <ShouldIBuyHelper
        transactions={transactions}
        goal={goalCalc.goal}
        budgets={budgets}
        wishlist={wishlist}
        focusSignal={focusDecisionSignal}
        onRecordAsExpense={onRecordAsExpense}
        onAddWishlistItem={onAddWishlistItem}
        onRemoveWishlistItem={onRemoveWishlistItem}
      />

      {/* Purchase Impact Simulator */}
      <PurchaseSimulator
        goalCalc={goalCalc}
        balancePaise={balancePaise}
        focusSignal={focusSimulatorSignal}
        onRecordAsExpense={onRecordAsExpense}
      />
    </div>
  );
}
