import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  GoalCalculation,
  formatINR,
  getLocalTodayISO,
  paiseToInputString,
  rupeesStringToPaise,
  simulatePurchaseImpact,
} from '../calc';
import { TransactionPrefill } from '../types';
import {
  MAX_ITEM_NAME_LENGTH,
  PurchaseFieldErrors,
  validatePurchaseDraft,
} from '../validation';

interface PurchaseSimulatorProps {
  goalCalc: GoalCalculation;
  balancePaise: number;
  focusSignal: number;
  onRecordAsExpense: (prefill: TransactionPrefill) => void;
}

export function PurchaseSimulator({
  goalCalc,
  balancePaise,
  focusSignal,
  onRecordAsExpense,
}: PurchaseSimulatorProps) {
  const formId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);

  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [submittedAttempt, setSubmittedAttempt] = useState(false);
  const [skippedNote, setSkippedNote] = useState<string | null>(null);

  useEffect(() => {
    if (focusSignal > 0 && sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => {
        priceInputRef.current?.focus();
      }, 150);
    }
  }, [focusSignal]);

  const todayISO = getLocalTodayISO();
  const validation = validatePurchaseDraft({ itemName, price });

  const errors: PurchaseFieldErrors = {};
  if (itemName.length > MAX_ITEM_NAME_LENGTH) {
    errors.itemName = validation.errors.itemName;
  }
  if ((submittedAttempt || price.trim().length > 0) && validation.errors.price) {
    errors.price = validation.errors.price;
  }

  const hasValidSimulation = validation.valid;
  const pricePaise = hasValidSimulation ? rupeesStringToPaise(price) : 0;

  const simulation = hasValidSimulation
    ? simulatePurchaseImpact({
        goal: goalCalc.goal,
        balancePaise,
        pricePaise,
        todayISO,
        itemName,
      })
    : null;

  const handleCheckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedAttempt(true);
    setSkippedNote(null);
  };

  const handleRecordExpense = () => {
    setSubmittedAttempt(true);
    if (!hasValidSimulation) {
      priceInputRef.current?.focus();
      return;
    }

    onRecordAsExpense({
      date: getLocalTodayISO(),
      type: 'out',
      category: 'Shopping',
      amount: paiseToInputString(pricePaise),
      note: itemName.trim(),
    });
  };

  const handleDontBuy = () => {
    const savedDisplay =
      hasValidSimulation && pricePaise > 0
        ? `Skipped — you kept ${formatINR(pricePaise, { compactWhole: true })} in your pocket balance.`
        : 'Cleared simulation — no money spent.';
    setItemName('');
    setPrice('');
    setSubmittedAttempt(false);
    setSkippedNote(savedDisplay);
  };

  const calloutClass =
    simulation?.tone === 'positive'
      ? 'border-[var(--income)] bg-[var(--surface-tint-income)] text-[var(--navy)]'
      : simulation?.tone === 'danger'
        ? 'border-[var(--expense)] bg-[var(--surface-tint-expense)] text-[var(--navy)]'
        : simulation?.tone === 'warning'
          ? 'border-[var(--amber)] bg-[var(--surface-tint-amber)] text-[var(--navy)]'
          : 'border-[var(--navy)] bg-[var(--surface-tint-blue)] text-[var(--navy)]';

  const hasGoal = Boolean(goalCalc.goal);

  return (
    <section
      ref={sectionRef}
      id="what-if-simulator"
      aria-label="What if I buy this purchase simulator"
      className="ledger-card rounded-xl rounded-tl-3xl p-5 sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">
            Purchase Impact Preview
          </p>
          <h2 className="mt-1 font-serif text-2xl text-[var(--navy)]">
            &ldquo;What if I buy this?&rdquo;
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
            Test any purchase before spending. Checks your balance and goal pace
            side by side without changing your saved ledger.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
          <ShoppingBag className="h-3.5 w-3.5 text-[var(--blue)]" aria-hidden="true" />
          <span>Zero-Risk Preview</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Inputs */}
        <form
          onSubmit={handleCheckSubmit}
          noValidate
          className="space-y-4 lg:col-span-5"
        >
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor={`${formId}-item`}
                className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
              >
                Item Name (Optional)
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  itemName.length > MAX_ITEM_NAME_LENGTH
                    ? 'font-semibold text-[var(--error-text)]'
                    : 'text-[var(--muted)]'
                }`}
              >
                {itemName.length}/{MAX_ITEM_NAME_LENGTH}
              </span>
            </div>
            <input
              id={`${formId}-item`}
              type="text"
              placeholder="e.g. Wireless earbuds, cricket shoes"
              value={itemName}
              onChange={(e) => {
                setItemName(e.target.value);
                setSkippedNote(null);
              }}
              aria-invalid={Boolean(errors.itemName)}
              aria-describedby={
                errors.itemName ? `${formId}-item-err` : undefined
              }
              className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream)] px-3.5 py-2.5 text-sm text-[var(--navy)] placeholder:text-[var(--muted)]/65 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
                errors.itemName ? 'border-[var(--error-text)]' : 'border-[var(--line)]'
              }`}
            />
            {errors.itemName && (
              <p
                id={`${formId}-item-err`}
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.itemName}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-price`}
              className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
            >
              Price (₹)
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-sm font-bold text-[var(--muted)]"
              >
                ₹
              </span>
              <input
                ref={priceInputRef}
                id={`${formId}-price`}
                type="text"
                inputMode="decimal"
                placeholder="499"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setSkippedNote(null);
                }}
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? `${formId}-price-err` : undefined}
                className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream)] py-2.5 pr-3.5 pl-8 font-mono text-sm text-[var(--navy)] tabular-nums placeholder:text-[var(--muted)]/65 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none ${
                  errors.price ? 'border-[var(--error-text)]' : 'border-[var(--line)]'
                }`}
              />
            </div>
            {errors.price && (
              <p
                id={`${formId}-price-err`}
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.price}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleRecordExpense}
              className="btn-primary-ledger inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Record it as an expense</span>
            </button>
            <button
              type="button"
              onClick={handleDontBuy}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] bg-transparent px-4 py-2.5 text-xs font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
            >
              <span>Don&apos;t buy</span>
            </button>
          </div>

          {skippedNote && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-lg border border-[var(--income)]/40 bg-[var(--surface-tint-income)] px-3.5 py-2.5 text-xs font-semibold text-[var(--income)]"
            >
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{skippedNote}</span>
            </p>
          )}
        </form>

        {/* Right Side-by-Side Comparison */}
        <div className="lg:col-span-7">
          {!simulation ? (
            <div className="flex h-full min-h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] bg-[var(--cream)] px-5 py-8 text-center">
              <p className="font-serif text-lg text-[var(--navy)]">
                Enter an item price to see the trade-off
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--muted)]">
                Compare your balance, goal progress, remaining target, and
                required ₹/day before spending a single rupee.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Plain-word Outcome */}
              <div className={`rounded-lg border p-4 ${calloutClass}`}>
                <div className="flex items-start gap-2.5">
                  {simulation.tone === 'positive' ? (
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--income)]"
                      aria-hidden="true"
                    />
                  ) : simulation.tone === 'danger' ? (
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--expense)]"
                      aria-hidden="true"
                    />
                  ) : simulation.tone === 'warning' ? (
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--amber)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShoppingBag
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--blue)]"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--navy)]">
                      {simulation.headline}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--navy)]/90 sm:text-sm">
                      {simulation.explanation}
                    </p>
                    {simulation.balanceWarning && hasGoal && (
                      <p className="mt-1.5 text-xs font-bold text-[var(--expense)]">
                        {simulation.balanceWarning}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Side-by-Side Comparison Grid ("Now" vs "After this purchase") */}
              <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--cream)]">
                <div className="grid grid-cols-3 border-b border-[var(--line)] bg-[var(--cream-surface)] px-3 py-2.5 sm:px-4">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] sm:text-[11px]">
                    Metric
                  </span>
                  <span className="text-right font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] sm:text-[11px]">
                    Now
                  </span>
                  <span className="text-right font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--blue)] sm:text-[11px]">
                    After Purchase
                  </span>
                </div>

                <div className="divide-y divide-[var(--line)] text-xs sm:text-sm">
                  {/* Balance */}
                  <div className="grid grid-cols-3 items-center gap-2 px-3 py-3 sm:px-4">
                    <span className="font-semibold text-[var(--navy)]">
                      Balance
                    </span>
                    <span
                      className={`text-right font-mono font-bold tabular-nums ${
                        simulation.nowBalancePaise < 0
                          ? 'text-[var(--expense)]'
                          : 'text-[var(--income)]'
                      }`}
                    >
                      {formatINR(simulation.nowBalancePaise)}
                    </span>
                    <span
                      className={`text-right font-mono font-bold tabular-nums ${
                        simulation.afterBalancePaise < 0
                          ? 'text-[var(--expense)]'
                          : 'text-[var(--navy)]'
                      }`}
                    >
                      {formatINR(simulation.afterBalancePaise)}
                    </span>
                  </div>

                  {/* Goal Progress % */}
                  <div className="grid grid-cols-3 items-center gap-2 px-3 py-3 sm:px-4">
                    <span className="font-semibold text-[var(--navy)]">
                      Goal Progress
                    </span>
                    <span className="text-right font-mono font-bold text-[var(--navy)] tabular-nums">
                      {hasGoal
                        ? `${Math.round(simulation.nowGoal.progressPct)}%`
                        : '—'}
                    </span>
                    <span className="text-right font-mono font-bold text-[var(--navy)] tabular-nums">
                      {hasGoal
                        ? `${Math.round(simulation.afterGoal.progressPct)}%`
                        : '—'}
                    </span>
                  </div>

                  {/* Remaining Amount */}
                  <div className="grid grid-cols-3 items-center gap-2 px-3 py-3 sm:px-4">
                    <span className="font-semibold text-[var(--navy)]">
                      Remaining
                    </span>
                    <span className="text-right font-mono font-bold text-[var(--navy)] tabular-nums">
                      {hasGoal
                        ? formatINR(simulation.nowGoal.remainingPaise, {
                            compactWhole: true,
                          })
                        : '—'}
                    </span>
                    <span className="text-right font-mono font-bold text-[var(--navy)] tabular-nums">
                      {hasGoal
                        ? formatINR(simulation.afterGoal.remainingPaise, {
                            compactWhole: true,
                          })
                        : '—'}
                    </span>
                  </div>

                  {/* Required ₹ per day */}
                  <div className="grid grid-cols-3 items-center gap-2 px-3 py-3 sm:px-4">
                    <span className="font-semibold text-[var(--navy)]">
                      Required / day
                    </span>
                    <span className="text-right font-mono font-bold text-[var(--navy)] tabular-nums">
                      {hasGoal
                        ? formatINR(simulation.nowGoal.requiredPerDayPaise, {
                            compactWhole: true,
                          })
                        : '—'}
                    </span>
                    <span
                      className={`text-right font-mono font-bold tabular-nums ${
                        hasGoal &&
                        simulation.afterGoal.requiredPerDayPaise >
                          simulation.nowGoal.requiredPerDayPaise
                          ? 'text-[var(--expense)]'
                          : 'text-[var(--navy)]'
                      }`}
                    >
                      {hasGoal
                        ? formatINR(simulation.afterGoal.requiredPerDayPaise, {
                            compactWhole: true,
                          })
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
