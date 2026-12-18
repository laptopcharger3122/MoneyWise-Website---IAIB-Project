import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  HeartHandshake,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  computeShouldIBuyDecision,
  diffLocalDays,
  formatINR,
  formatShortDate,
  getLocalTodayISO,
  paiseToInputString,
  rupeesStringToPaise,
} from '../calc';
import {
  CategoryBudgets,
  DecisionAnswers,
  DecisionNeedChoice,
  DecisionUsageChoice,
  DecisionYesNo,
  SavingsGoal,
  Transaction,
  TransactionPrefill,
  WishlistItem,
} from '../types';
import {
  MAX_ITEM_NAME_LENGTH,
  PurchaseFieldErrors,
  validatePurchaseDraft,
} from '../validation';

type HelperStep = 0 | 1 | 2 | 3 | 4 | 'verdict';

interface ShouldIBuyHelperProps {
  transactions: Transaction[];
  goal: SavingsGoal | null;
  budgets: CategoryBudgets;
  wishlist: WishlistItem[];
  focusSignal: number;
  onRecordAsExpense: (prefill: TransactionPrefill) => void;
  onAddWishlistItem: (item: { itemName: string; pricePaise: number }) => void;
  onRemoveWishlistItem: (id: string) => void;
}

const NEED_OPTIONS: Array<{ value: DecisionNeedChoice; label: string; hint: string }> = [
  { value: 'need', label: 'Need', hint: 'Essential for school, study, or daily life' },
  { value: 'want', label: 'Want', hint: 'Nice to have, not strictly necessary' },
  { value: 'unsure', label: 'Not sure', hint: 'Somewhere in between' },
];

const USAGE_OPTIONS: Array<{ value: DecisionUsageChoice; label: string; hint: string }> = [
  { value: 'daily', label: 'Daily', hint: 'Almost every day' },
  { value: 'weekly', label: 'Weekly', hint: 'A few times a month or week' },
  { value: 'rarely', label: 'Rarely', hint: 'Once in a while' },
];

const YES_NO_OPTIONS: Array<{ value: DecisionYesNo; label: string }> = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

function formatNeedChoice(v: DecisionNeedChoice): string {
  return v === 'need' ? 'Need' : v === 'want' ? 'Want' : 'Not sure';
}

function formatUsageChoice(v: DecisionUsageChoice): string {
  return v === 'daily' ? 'Daily' : v === 'weekly' ? 'Weekly' : 'Rarely';
}

function formatYesNo(v: DecisionYesNo): string {
  return v === 'yes' ? 'Yes' : 'No';
}

function getWishlistWaitBadge(todayISO: string, reconsiderDate: string): {
  text: string;
  ready: boolean;
} {
  const daysLeft = diffLocalDays(todayISO, reconsiderDate);
  if (daysLeft <= 0) {
    return {
      text: daysLeft === 0 ? 'Ready to review today' : 'Past 7-day wait',
      ready: true,
    };
  }
  return {
    text: daysLeft === 1 ? '1 day left' : `${daysLeft} days left`,
    ready: false,
  };
}

export function ShouldIBuyHelper({
  transactions,
  goal,
  budgets,
  wishlist,
  focusSignal,
  onRecordAsExpense,
  onAddWishlistItem,
  onRemoveWishlistItem,
}: ShouldIBuyHelperProps) {
  const formId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);
  const activeStepRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<HelperStep>(0);
  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [step0Attempted, setStep0Attempted] = useState(false);

  const [needOrWant, setNeedOrWant] = useState<DecisionNeedChoice | null>(null);
  const [usageFreq, setUsageFreq] = useState<DecisionUsageChoice | null>(null);
  const [canWait7Days, setCanWait7Days] = useState<DecisionYesNo | null>(null);
  const [ownsSimilar, setOwnsSimilar] = useState<DecisionYesNo | null>(null);

  const [showBreakdown, setShowBreakdown] = useState(false);
  const [savedThisRun, setSavedThisRun] = useState(false);
  const [savedToWishlistNotice, setSavedToWishlistNotice] = useState<string | null>(
    null
  );
  const [skippedNotice, setSkippedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (focusSignal > 0 && sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => {
        if (step === 0) {
          priceInputRef.current?.focus();
        } else {
          activeStepRef.current?.focus();
        }
      }, 150);
    }
  }, [focusSignal, step]);

  const focusActivePrompt = () => {
    window.requestAnimationFrame(() => {
      activeStepRef.current?.focus();
    });
  };

  const todayISO = getLocalTodayISO();
  const draftValidation = validatePurchaseDraft({ itemName, price });
  const step0Errors: PurchaseFieldErrors = {};
  if (itemName.length > MAX_ITEM_NAME_LENGTH) {
    step0Errors.itemName = draftValidation.errors.itemName;
  }
  if (
    (step0Attempted || price.trim().length > 0) &&
    draftValidation.errors.price
  ) {
    step0Errors.price = draftValidation.errors.price;
  }

  const parsedPricePaise = draftValidation.valid ? rupeesStringToPaise(price) : 0;

  const handleStartQuestions = (e: React.FormEvent) => {
    e.preventDefault();
    setStep0Attempted(true);
    setSkippedNotice(null);
    setSavedThisRun(false);
    setSavedToWishlistNotice(null);
    if (!draftValidation.valid) {
      priceInputRef.current?.focus();
      return;
    }
    setStep(1);
    focusActivePrompt();
  };

  const handleSelectNeed = (choice: DecisionNeedChoice) => {
    setNeedOrWant(choice);
    setSavedThisRun(false);
    setSavedToWishlistNotice(null);
    setStep(2);
    focusActivePrompt();
  };

  const handleSelectUsage = (choice: DecisionUsageChoice) => {
    setUsageFreq(choice);
    setSavedThisRun(false);
    setSavedToWishlistNotice(null);
    setStep(3);
    focusActivePrompt();
  };

  const handleSelectWait = (choice: DecisionYesNo) => {
    setCanWait7Days(choice);
    setSavedThisRun(false);
    setSavedToWishlistNotice(null);
    setStep(4);
    focusActivePrompt();
  };

  const handleSelectSimilar = (choice: DecisionYesNo) => {
    setOwnsSimilar(choice);
    setSavedThisRun(false);
    setSavedToWishlistNotice(null);
    setShowBreakdown(false);
    setStep('verdict');
    focusActivePrompt();
  };

  const handleBack = () => {
    setSavedThisRun(false);
    setSavedToWishlistNotice(null);
    if (step === 'verdict') {
      setStep(4);
    } else if (step === 4) {
      setStep(3);
    } else if (step === 3) {
      setStep(2);
    } else if (step === 2) {
      setStep(1);
    } else if (step === 1) {
      setStep(0);
    }
    focusActivePrompt();
  };

  const handleRestart = (notice: string | null = null) => {
    setStep(0);
    setItemName('');
    setPrice('');
    setStep0Attempted(false);
    setNeedOrWant(null);
    setUsageFreq(null);
    setCanWait7Days(null);
    setOwnsSimilar(null);
    setShowBreakdown(false);
    setSavedThisRun(false);
    setSavedToWishlistNotice(null);
    setSkippedNotice(notice);
    window.requestAnimationFrame(() => {
      priceInputRef.current?.focus();
    });
  };

  const handleReconsiderWishlist = (item: WishlistItem) => {
    setItemName(item.itemName);
    setPrice(paiseToInputString(item.pricePaise));
    setStep0Attempted(false);
    setNeedOrWant(null);
    setUsageFreq(null);
    setCanWait7Days(null);
    setOwnsSimilar(null);
    setShowBreakdown(false);
    setSavedThisRun(false);
    setSavedToWishlistNotice(null);
    setSkippedNotice(null);
    setStep(1);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      activeStepRef.current?.focus();
    }, 150);
  };

  const handleChipKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      e.key !== 'ArrowRight' &&
      e.key !== 'ArrowDown' &&
      e.key !== 'ArrowLeft' &&
      e.key !== 'ArrowUp'
    ) {
      return;
    }
    const buttons = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>('button')
    );
    if (buttons.length < 2) return;
    const currentIndex = buttons.findIndex((b) => b === document.activeElement);
    if (currentIndex === -1) return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = (currentIndex + delta + buttons.length) % buttons.length;
    buttons[nextIndex]?.focus();
  };

  const allAnswers: DecisionAnswers | null =
    needOrWant && usageFreq && canWait7Days && ownsSimilar
      ? { needOrWant, usageFreq, canWait7Days, ownsSimilar }
      : null;

  const decisionResult =
    step === 'verdict' && draftValidation.valid && allAnswers
      ? computeShouldIBuyDecision({
          itemName,
          pricePaise: parsedPricePaise,
          answers: allAnswers,
          transactions,
          goal,
          budgets,
          todayISO,
        })
      : null;

  // Transcript entries for completed steps
  const transcript: Array<{
    key: string;
    stepNum: HelperStep;
    question: string;
    answer: string;
  }> = [];

  if (step !== 0 && draftValidation.valid) {
    transcript.push({
      key: 'step-0',
      stepNum: 0,
      question: 'What are you thinking of buying?',
      answer: `${itemName.trim() ? `${itemName.trim()} — ` : ''}${formatINR(parsedPricePaise)}`,
    });
  }
  if ((step === 2 || step === 3 || step === 4 || step === 'verdict') && needOrWant) {
    transcript.push({
      key: 'step-1',
      stepNum: 1,
      question: 'Is this a need or a want?',
      answer: formatNeedChoice(needOrWant),
    });
  }
  if ((step === 3 || step === 4 || step === 'verdict') && usageFreq) {
    transcript.push({
      key: 'step-2',
      stepNum: 2,
      question: 'How often will you use it?',
      answer: formatUsageChoice(usageFreq),
    });
  }
  if ((step === 4 || step === 'verdict') && canWait7Days) {
    transcript.push({
      key: 'step-3',
      stepNum: 3,
      question: 'Can it wait 7 days?',
      answer: formatYesNo(canWait7Days),
    });
  }
  if (step === 'verdict' && ownsSimilar) {
    transcript.push({
      key: 'step-4',
      stepNum: 4,
      question: 'Do you already own something similar?',
      answer: formatYesNo(ownsSimilar),
    });
  }

  const verdictStyle =
    decisionResult?.verdict === 'go_ahead'
      ? {
          container:
            'border-[var(--income)] bg-[var(--surface-tint-income)] text-[var(--navy)]',
          badge: 'bg-[var(--income)] text-[var(--cream)]',
          Icon: CheckCircle2,
          iconColor: 'text-[var(--income)]',
        }
      : decisionResult?.verdict === 'wait_7_days'
        ? {
            container:
              'border-[var(--amber)] bg-[var(--surface-tint-amber)] text-[var(--navy)]',
            badge: 'bg-[var(--amber)] text-[var(--cream)]',
            Icon: Clock,
            iconColor: 'text-[var(--amber)]',
          }
        : {
            container:
              'border-[var(--expense)] bg-[var(--surface-tint-expense)] text-[var(--navy)]',
            badge: 'bg-[var(--expense)] text-[var(--cream)]',
            Icon: ShieldAlert,
            iconColor: 'text-[var(--expense)]',
          };

  const stepProgressLabel =
    step === 0
      ? 'Start · Item & Price'
      : step === 'verdict'
        ? 'Verdict Ready'
        : `Question ${step} of 4`;

  return (
    <section
      ref={sectionRef}
      id="should-i-buy-helper"
      aria-label="Should I buy this decision helper"
      className="ledger-card rounded-xl rounded-tr-3xl p-5 sm:p-6"
    >
      {/* Card Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">
            Rule-based decision helper · not financial advice
          </p>
          <h2 className="mt-1 font-serif text-2xl text-[var(--navy)]">
            &ldquo;Should I buy this?&rdquo;
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
            Answer 4 quick questions. MoneyWise combines your answers with your
            real balance, goal deadline, and recent spending — 100% offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--cream)] px-3 py-2 font-mono text-[11px] font-semibold text-[var(--navy)] tabular-nums">
            <MessageSquare className="h-3.5 w-3.5 text-[var(--blue)]" aria-hidden="true" />
            <span>{stepProgressLabel}</span>
          </span>

          {step !== 0 && (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] px-3.5 py-2 text-xs font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}

          {(step !== 0 || itemName.trim().length > 0 || price.trim().length > 0) && (
            <button
              type="button"
              onClick={() => handleRestart(null)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--cream)] px-3.5 py-2 text-xs font-semibold text-[var(--navy)] transition-colors hover:border-[var(--navy)] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restart</span>
            </button>
          )}
        </div>
      </div>

      {/* Chat-Bubble Guided Flow */}
      <div className="space-y-3.5">
        {transcript.length > 0 && (
          <div className="space-y-2.5" aria-label="Your answers so far">
            {transcript.map((entry) => (
              <div key={entry.key} className="space-y-1.5">
                <div className="flex justify-start">
                  <div className="max-w-[88%] rounded-xl rounded-tl-sm border border-[var(--line)] bg-[var(--cream)] px-3.5 py-2 text-xs text-[var(--muted)] sm:max-w-[75%]">
                    {entry.question}
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="max-w-[88%] rounded-xl rounded-tr-sm bg-[var(--blue)] px-3.5 py-2 text-xs font-bold text-[var(--cream)] sm:max-w-[75%]">
                    {entry.answer}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Active Step Bubble */}
        <div
          ref={activeStepRef}
          tabIndex={-1}
          aria-live="polite"
          className="rounded-xl border border-[var(--navy)]/20 bg-[var(--cream)] p-4 focus:outline-none sm:p-5"
        >
          {step === 0 && (
            <form onSubmit={handleStartQuestions} noValidate className="space-y-4">
              <div className="flex items-start gap-2.5">
                <MessageSquare
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--blue)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-[var(--navy)]">
                    What are you thinking of buying, and how much does it cost?
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Checking here never changes your saved transactions or goal.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    placeholder="e.g. Graphing calculator, hoodie"
                    value={itemName}
                    onChange={(e) => {
                      setItemName(e.target.value);
                      setSkippedNotice(null);
                    }}
                    aria-invalid={Boolean(step0Errors.itemName)}
                    aria-describedby={
                      step0Errors.itemName ? `${formId}-item-err` : undefined
                    }
                    className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream-surface)] px-3.5 py-2.5 text-sm text-[var(--navy)] placeholder:text-[var(--muted)]/65 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream)] focus:outline-none ${
                      step0Errors.itemName
                        ? 'border-[var(--error-text)]'
                        : 'border-[var(--line)]'
                    }`}
                  />
                  {step0Errors.itemName && (
                    <p
                      id={`${formId}-item-err`}
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{step0Errors.itemName}</span>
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
                        setSkippedNotice(null);
                      }}
                      aria-invalid={Boolean(step0Errors.price)}
                      aria-describedby={
                        step0Errors.price ? `${formId}-price-err` : undefined
                      }
                      className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream-surface)] py-2.5 pr-3.5 pl-8 font-mono text-sm text-[var(--navy)] tabular-nums placeholder:text-[var(--muted)]/65 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream)] focus:outline-none ${
                        step0Errors.price
                          ? 'border-[var(--error-text)]'
                          : 'border-[var(--line)]'
                      }`}
                    />
                  </div>
                  {step0Errors.price && (
                    <p
                      id={`${formId}-price-err`}
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--error-text)]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{step0Errors.price}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="btn-primary-ledger min-h-[44px] rounded-lg px-5 py-2.5 text-xs font-bold whitespace-nowrap"
                >
                  Start check
                </button>
              </div>

              {skippedNotice && (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-[var(--income)]/40 bg-[var(--surface-tint-income)] px-3.5 py-2.5 text-xs font-semibold text-[var(--income)]"
                >
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{skippedNotice}</span>
                </p>
              )}
            </form>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">
                Question 1 of 4
              </p>
              <p className="text-base font-bold text-[var(--navy)]">
                Is this a need or a want?
              </p>
              <div
                role="group"
                aria-label="Is this a need or a want?"
                onKeyDown={handleChipKeyDown}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              >
                {NEED_OPTIONS.map((opt) => {
                  const selected = needOrWant === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectNeed(opt.value)}
                      aria-pressed={selected}
                      className={`flex min-h-[48px] flex-col items-start justify-center rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[var(--blue)] bg-[var(--blue)] text-[var(--cream)]'
                          : 'border-[var(--line)] bg-[var(--cream-surface)] text-[var(--navy)] hover:border-[var(--navy)]'
                      }`}
                    >
                      <span className="text-sm font-bold">{opt.label}</span>
                      <span
                        className={`mt-0.5 text-[11px] leading-snug ${
                          selected ? 'text-[var(--cream)]/85' : 'text-[var(--muted)]'
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">
                Question 2 of 4
              </p>
              <p className="text-base font-bold text-[var(--navy)]">
                How often will you use it?
              </p>
              <div
                role="group"
                aria-label="How often will you use it?"
                onKeyDown={handleChipKeyDown}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              >
                {USAGE_OPTIONS.map((opt) => {
                  const selected = usageFreq === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectUsage(opt.value)}
                      aria-pressed={selected}
                      className={`flex min-h-[48px] flex-col items-start justify-center rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[var(--blue)] bg-[var(--blue)] text-[var(--cream)]'
                          : 'border-[var(--line)] bg-[var(--cream-surface)] text-[var(--navy)] hover:border-[var(--navy)]'
                      }`}
                    >
                      <span className="text-sm font-bold">{opt.label}</span>
                      <span
                        className={`mt-0.5 text-[11px] leading-snug ${
                          selected ? 'text-[var(--cream)]/85' : 'text-[var(--muted)]'
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">
                Question 3 of 4
              </p>
              <p className="text-base font-bold text-[var(--navy)]">
                Can it wait 7 days?
              </p>
              <p className="text-xs text-[var(--muted)]">
                If waiting a week won&apos;t cause a problem, a cooling-off pause helps
                test whether you really still want it.
              </p>
              <div
                role="group"
                aria-label="Can it wait 7 days?"
                onKeyDown={handleChipKeyDown}
                className="flex flex-wrap gap-2.5"
              >
                {YES_NO_OPTIONS.map((opt) => {
                  const selected = canWait7Days === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectWait(opt.value)}
                      aria-pressed={selected}
                      className={`min-h-[44px] min-w-[110px] rounded-lg border px-5 py-2.5 text-sm font-bold transition-colors ${
                        selected
                          ? 'border-[var(--blue)] bg-[var(--blue)] text-[var(--cream)]'
                          : 'border-[var(--line)] bg-[var(--cream-surface)] text-[var(--navy)] hover:border-[var(--navy)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">
                Question 4 of 4
              </p>
              <p className="text-base font-bold text-[var(--navy)]">
                Do you already own something similar?
              </p>
              <div
                role="group"
                aria-label="Do you already own something similar?"
                onKeyDown={handleChipKeyDown}
                className="flex flex-wrap gap-2.5"
              >
                {YES_NO_OPTIONS.map((opt) => {
                  const selected = ownsSimilar === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectSimilar(opt.value)}
                      aria-pressed={selected}
                      className={`min-h-[44px] min-w-[110px] rounded-lg border px-5 py-2.5 text-sm font-bold transition-colors ${
                        selected
                          ? 'border-[var(--blue)] bg-[var(--blue)] text-[var(--cream)]'
                          : 'border-[var(--line)] bg-[var(--cream-surface)] text-[var(--navy)] hover:border-[var(--navy)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 'verdict' && decisionResult && (
            <div className="space-y-4">
              {/* Verdict Banner */}
              <div className={`rounded-lg border p-4 ${verdictStyle.container}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <verdictStyle.Icon
                      className={`mt-0.5 h-5 w-5 shrink-0 ${verdictStyle.iconColor}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--navy)]/75">
                        {decisionResult.itemName
                          ? `${decisionResult.itemName} · ${formatINR(decisionResult.pricePaise)}`
                          : `Purchase check · ${formatINR(decisionResult.pricePaise)}`}
                      </p>
                      <h3 className="mt-1 font-serif text-xl text-[var(--navy)] sm:text-2xl">
                        Verdict: {decisionResult.verdictLabel}
                      </h3>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-md px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${verdictStyle.badge}`}
                  >
                    Score {decisionResult.totalScore >= 0 ? `+${decisionResult.totalScore}` : decisionResult.totalScore}
                  </span>
                </div>

                {/* 2-4 Plain-Language Reasons */}
                <ul className="mt-3 space-y-1.5 border-t border-[var(--navy)]/15 pt-3 text-xs leading-relaxed text-[var(--navy)] sm:text-sm">
                  {decisionResult.reasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--navy)]"
                      />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Gentle Suggestion for Necessary Item Shortfall */}
              {decisionResult.needShortfallNote && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[var(--gold)] bg-[var(--surface-tint-gold)] p-3.5 text-xs leading-relaxed text-[var(--navy)] sm:text-sm">
                  <HeartHandshake
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--navy)]"
                    aria-hidden="true"
                  />
                  <span>{decisionResult.needShortfallNote}</span>
                </div>
              )}

              {/* Data-Based Facts */}
              <div className="rounded-lg border border-[var(--line)] bg-[var(--cream-surface)] p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Numbers from your real ledger
                </p>
                <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {decisionResult.facts.map((fact) => (
                    <div
                      key={fact.id}
                      className="rounded-lg border border-[var(--line)] bg-[var(--cream)] px-3.5 py-2.5"
                    >
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                        {fact.label}
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed font-semibold text-[var(--navy)]">
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Expandable "How I decided" Breakdown */}
              <div className="rounded-lg border border-[var(--line)] bg-[var(--cream-surface)]">
                <button
                  type="button"
                  onClick={() => setShowBreakdown((v) => !v)}
                  aria-expanded={showBreakdown}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5"
                >
                  <span>How I decided (rule breakdown)</span>
                  {showBreakdown ? (
                    <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                </button>

                {showBreakdown && (
                  <div className="border-t border-[var(--line)] px-4 py-3 text-xs">
                    <ul className="divide-y divide-[var(--line)]">
                      {decisionResult.scoreFactors.map((factor) => (
                        <li
                          key={factor.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--navy)]">
                              {factor.label}
                            </p>
                            <p className="text-[11px] text-[var(--muted)]">
                              {factor.detail}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 font-mono text-xs font-bold tabular-nums ${
                              factor.points > 0
                                ? 'text-[var(--income)]'
                                : factor.points < 0
                                  ? 'text-[var(--expense)]'
                                  : 'text-[var(--muted)]'
                            }`}
                          >
                            {factor.points > 0 ? `+${factor.points}` : factor.points}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5 font-mono text-xs font-bold text-[var(--navy)] tabular-nums">
                      <span>
                        Total ({decisionResult.answerScore} answers{' '}
                        {decisionResult.dataAdjustment >= 0
                          ? `+ ${decisionResult.dataAdjustment}`
                          : `− ${Math.abs(decisionResult.dataAdjustment)}`}{' '}
                        ledger check)
                      </span>
                      <span>
                        {decisionResult.totalScore >= 0
                          ? `+${decisionResult.totalScore}`
                          : decisionResult.totalScore}{' '}
                        → {decisionResult.verdictLabel}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onRecordAsExpense({
                      date: getLocalTodayISO(),
                      type: 'out',
                      category: 'Shopping',
                      amount: paiseToInputString(decisionResult.pricePaise),
                      note: decisionResult.itemName,
                    })
                  }
                  className="btn-primary-ledger inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                >
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Record it as an expense</span>
                </button>

                <button
                  type="button"
                  disabled={savedThisRun}
                  onClick={() => {
                    if (savedThisRun) return;
                    const label = decisionResult.itemName || 'Planned purchase';
                    onAddWishlistItem({
                      itemName: label,
                      pricePaise: decisionResult.pricePaise,
                    });
                    setSavedThisRun(true);
                    setSavedToWishlistNotice(
                      `Saved "${label}" (${formatINR(decisionResult.pricePaise, { compactWhole: true })}) to your 7-day Wishlist below.`
                    );
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] bg-[var(--cream-surface)] px-4 py-2.5 text-xs font-bold text-[var(--navy)] transition-colors whitespace-nowrap ${
                    savedThisRun ? 'cursor-default opacity-70' : 'hover:bg-[var(--navy)]/5'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5 text-[var(--blue)]" aria-hidden="true" />
                  <span>{savedThisRun ? 'Saved to Wishlist' : 'Wait 7 days'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleRestart(
                      `Skipped — kept ${formatINR(decisionResult.pricePaise, { compactWhole: true })} in your pocket balance.`
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--cream-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--navy)] transition-colors hover:border-[var(--navy)] whitespace-nowrap"
                >
                  <span>Don&apos;t buy</span>
                </button>
              </div>

              {savedToWishlistNotice && (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-[var(--blue)]/40 bg-[var(--surface-tint-blue)] px-3.5 py-2.5 text-xs font-semibold text-[var(--navy)]"
                >
                  <Bookmark
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--blue)]"
                    aria-hidden="true"
                  />
                  <span>{savedToWishlistNotice}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 7-Day Cooling-Off Wishlist */}
      <div className="mt-6 border-t border-[var(--line)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg text-[var(--navy)]">
              Wishlist (7-Day Pause)
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Items you decided to sleep on for a week. Reconsider anytime to run
              a fresh check.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--muted)] tabular-nums">
            {wishlist.length} {wishlist.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {wishlist.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-[var(--line)] bg-[var(--cream)] px-4 py-3 text-xs text-[var(--muted)]">
            No items on hold yet. Choose &ldquo;Wait 7 days&rdquo; after any check
            to park an item here without spending a rupee.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--cream)]">
            {wishlist.map((item) => {
              const badge = getWishlistWaitBadge(todayISO, item.reconsiderDate);
              return (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-[var(--navy)]">
                        {item.itemName}
                      </p>
                      <span className="font-mono text-xs font-bold text-[var(--blue)] tabular-nums">
                        {formatINR(item.pricePaise, { compactWhole: true })}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--muted)]">
                      <span
                        className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums ${
                          badge.ready ? 'text-[var(--income)]' : 'text-[var(--amber)]'
                        }`}
                      >
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{badge.text}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Saved {formatShortDate(item.savedDate)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleReconsiderWishlist(item)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] bg-[var(--cream-surface)] px-3.5 py-2 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
                    >
                      <span>Reconsider</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveWishlistItem(item.id)}
                      aria-label={`Remove ${item.itemName} from wishlist`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--cream-surface)] px-2.5 text-[var(--muted)] transition-colors hover:border-[var(--expense)] hover:bg-[var(--surface-tint-expense)] hover:text-[var(--expense)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
