import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';

interface CashflowItem {
  id: string;
  label: string;
  amount: number;
  correctType: 'in' | 'out';
}

const CASHFLOW_ITEMS: CashflowItem[] = [
  { id: 'cf-1', label: 'Monthly pocket money', amount: 800, correctType: 'in' },
  { id: 'cf-2', label: 'Physics reference book', amount: 220, correctType: 'out' },
  { id: 'cf-3', label: 'Birthday gift from grandparents', amount: 500, correctType: 'in' },
  { id: 'cf-4', label: 'Canteen samosa & juice', amount: 140, correctType: 'out' },
];

interface NeedWantItem {
  id: string;
  label: string;
  amount: number;
  correctKind: 'need' | 'want';
}

const NEED_WANT_ITEMS: NeedWantItem[] = [
  { id: 'nw-1', label: 'School bus monthly pass', amount: 300, correctKind: 'need' },
  { id: 'nw-2', label: 'Maths exam workbook', amount: 180, correctKind: 'need' },
  { id: 'nw-3', label: 'Video game cosmetic skin', amount: 250, correctKind: 'want' },
  { id: 'nw-4', label: 'Extra canteen ice cream', amount: 90, correctKind: 'want' },
];

interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    prompt:
      'You receive ₹1,200 pocket money and spend ₹450 on books plus ₹300 on snacks. What is your net balance?',
    options: ['₹350', '₹450', '₹750', '₹1,950'],
    correctIndex: 1,
    explanation:
      'Net balance = Total Income (₹1,200) − Total Expenses (₹450 + ₹300 = ₹750) = ₹450.',
  },
  {
    id: 'q2',
    prompt:
      'Which of these student expenses is best classified as a Need rather than a Want?',
    options: [
      'A limited-edition phone case',
      'A school bus ticket to reach classes',
      'Concert tickets with friends',
      'An extra cold coffee after school',
    ],
    correctIndex: 1,
    explanation:
      'Transport required to attend school is an essential Need; upgrades, treats, and entertainment are Wants.',
  },
  {
    id: 'q3',
    prompt:
      'Using the 50/30/20 budget guideline on a ₹1,000 monthly allowance, how much should go to Savings?',
    options: ['₹100', '₹200', '₹300', '₹500'],
    correctIndex: 1,
    explanation:
      '20% of ₹1,000 is ₹200 for Savings (with ₹500 for Needs and ₹300 for Wants).',
  },
  {
    id: 'q4',
    prompt:
      'You want to save ₹1,800 for a cricket kit in 30 days. How much must you save per day?',
    options: ['₹30 per day', '₹50 per day', '₹60 per day', '₹90 per day'],
    correctIndex: 2,
    explanation:
      '₹1,800 ÷ 30 days = ₹60 per day. Breaking big targets into daily amounts keeps goals realistic.',
  },
  {
    id: 'q5',
    prompt:
      'Buying an extra ₹40 canteen snack on 20 school days each month adds up to how much per month?',
    options: ['₹400', '₹600', '₹800', '₹1,200'],
    correctIndex: 2,
    explanation:
      '₹40 × 20 days = ₹800 per month (or ₹9,600 across 12 months). Small daily habits compound quickly.',
  },
];

export function MoneySchoolView() {
  const [cashflowGuesses, setCashflowGuesses] = useState<
    Record<string, 'in' | 'out'>
  >({});
  const [needWantGuesses, setNeedWantGuesses] = useState<
    Record<string, 'need' | 'want'>
  >({});
  const [needsBudget, setNeedsBudget] = useState(250);
  const [wantsBudget, setWantsBudget] = useState(150);
  const savingsBudget = Math.max(500 - needsBudget - wantsBudget, 0);

  const [dailySaveRupees, setDailySaveRupees] = useState(25);
  const [saveDays, setSaveDays] = useState<7 | 30 | 90 | 180>(30);

  const [simGoalRupees, setSimGoalRupees] = useState<1500 | 3000 | 6000>(3000);
  const [simGoalDays, setSimGoalDays] = useState(60);

  const [habitCost, setHabitCost] = useState<25 | 45 | 70>(45);
  const [habitDaysPerMonth, setHabitDaysPerMonth] = useState(20);

  const [smartChoice, setSmartChoice] = useState<'impulse' | 'pause' | null>(
    null
  );

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const cashflowMatched = CASHFLOW_ITEMS.filter(
    (item) => cashflowGuesses[item.id] === item.correctType
  ).length;
  const cashflowCompleted =
    Object.keys(cashflowGuesses).length === CASHFLOW_ITEMS.length;

  const needWantMatched = NEED_WANT_ITEMS.filter(
    (item) => needWantGuesses[item.id] === item.correctKind
  ).length;
  const needWantCompleted =
    Object.keys(needWantGuesses).length === NEED_WANT_ITEMS.length;

  const handleNeedsSlider = (val: number) => {
    const clampedNeeds = Math.min(Math.max(val, 0), 500);
    setNeedsBudget(clampedNeeds);
    if (clampedNeeds + wantsBudget > 500) {
      setWantsBudget(500 - clampedNeeds);
    }
  };
  const handleWantsSlider = (val: number) => {
    const maxWants = 500 - needsBudget;
    setWantsBudget(Math.min(Math.max(val, 0), maxWants));
  };

  const accumulatedSavings = dailySaveRupees * saveDays;
  const simDailyRequired = Math.ceil(simGoalRupees / Math.max(simGoalDays, 1));
  const simFeasibility =
    simDailyRequired <= 50
      ? 'Comfortable for a student budget (≤ ₹50/day)'
      : simDailyRequired <= 100
        ? 'Moderate stretch (₹51–₹100/day)'
        : 'Ambitious (> ₹100/day) — try extending your timeline';

  const habitMonthly = habitCost * habitDaysPerMonth;
  const habitAnnual = habitMonthly * 12;

  const answeredCount = Object.keys(quizAnswers).length;
  const quizScore = QUIZ_QUESTIONS.reduce((score, q) => {
    return quizAnswers[q.id] === q.correctIndex ? score + 1 : score;
  }, 0);
  const quizCompleted = answeredCount === QUIZ_QUESTIONS.length;

  return (
    <div className="space-y-8">
      {/* Intro summary strip */}
      <section
        aria-label="Money School overview"
        className="ctrl-card rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--mint)]">
              Financial Literacy Lab · Classes 9–12
            </p>
            <h2 className="mt-1 font-sans text-2xl font-extrabold tracking-tight text-[var(--white)]">
              7 Practical Lessons &amp; 5-Question Quiz
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
              Explore core money skills with interactive rupee examples, then
              test your knowledge at the bottom.
            </p>
          </div>
          <a
            href="#money-school-quiz"
            className="btn-primary-ctrl inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg px-5 py-2.5 text-xs font-bold whitespace-nowrap"
          >
            Jump to 5-Question Quiz
          </a>
        </div>
      </section>

      {/* 7 Interactive Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card 1: Income vs Expenses */}
        <article className="ctrl-card flex flex-col justify-between rounded-2xl rounded-tl-sm p-5 sm:p-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
              01. Income vs Expenses
            </p>
            <h3 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
              Know What Comes In and Goes Out
            </h3>
            <p className="text-sm leading-relaxed text-[var(--white)]/80">
              Income is money you receive (allowance, gifts, prize money).
              Expenses are what you spend. You only build savings when Income
              stays higher than Expenses.
            </p>
            <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--white)]">
              <strong className="font-mono text-[var(--lime)]">
                ₹ Example:
              </strong>{' '}
              ₹1,000 pocket money − ₹850 spent on books and snacks ={' '}
              <strong className="font-mono text-[var(--mint)]">₹150</strong>{' '}
              saved.
            </p>
          </div>

          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Mini-Activity: Tag Money In vs Money Out
              </span>
              {cashflowCompleted && (
                <span className="font-mono text-xs font-bold text-[var(--mint)] tabular-nums">
                  {cashflowMatched}/{CASHFLOW_ITEMS.length} right
                </span>
              )}
            </div>

            <div className="space-y-2">
              {CASHFLOW_ITEMS.map((item) => {
                const chosen = cashflowGuesses[item.id];
                const isRight = chosen === item.correctType;
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--white)]">
                        {item.label}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                        ₹{item.amount}
                        {chosen && (
                          <span
                            className={`ml-2 font-bold ${
                              isRight
                                ? 'text-[var(--mint)]'
                                : 'text-[var(--coral)]'
                            }`}
                          >
                            {isRight ? '· Correct' : '· Try again'}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCashflowGuesses((p) => ({ ...p, [item.id]: 'in' }))
                        }
                        aria-pressed={chosen === 'in'}
                        className={`min-h-[38px] rounded-md border px-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                          chosen === 'in'
                            ? item.correctType === 'in'
                              ? 'border-[var(--emerald)] bg-[var(--surface-tint-emerald)] text-[var(--mint)]'
                              : 'border-[var(--coral)] bg-[var(--surface-tint-coral)] text-[var(--coral)]'
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--white)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        Money In
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCashflowGuesses((p) => ({
                            ...p,
                            [item.id]: 'out',
                          }))
                        }
                        aria-pressed={chosen === 'out'}
                        className={`min-h-[38px] rounded-md border px-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                          chosen === 'out'
                            ? item.correctType === 'out'
                              ? 'border-[var(--emerald)] bg-[var(--surface-tint-emerald)] text-[var(--mint)]'
                              : 'border-[var(--coral)] bg-[var(--surface-tint-coral)] text-[var(--coral)]'
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--white)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        Money Out
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 font-mono text-xs text-[var(--white)] tabular-nums">
              Correct net total: ₹800 + ₹500 − ₹220 − ₹140 ={' '}
              <strong className="text-[var(--mint)]">+₹940</strong>
            </p>
          </div>
        </article>

        {/* Card 2: Needs vs Wants */}
        <article className="ctrl-card flex flex-col justify-between rounded-2xl rounded-tr-sm p-5 sm:p-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
              02. Needs vs Wants
            </p>
            <h3 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
              Cover Essentials Before Upgrades
            </h3>
            <p className="text-sm leading-relaxed text-[var(--white)]/80">
              Needs are essential for school, health, or daily travel. Wants are
              nice extras you can delay or trim without hurting your studies.
            </p>
            <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--white)]">
              <strong className="font-mono text-[var(--lime)]">
                ₹ Example:
              </strong>{' '}
              ₹120 NCERT notebook is a Need; ₹180 impulse snack combo is a Want.
            </p>
          </div>

          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Mini-Activity: Sort Needs vs Wants
              </span>
              {needWantCompleted && (
                <span className="font-mono text-xs font-bold text-[var(--mint)] tabular-nums">
                  {needWantMatched}/{NEED_WANT_ITEMS.length} right
                </span>
              )}
            </div>

            <div className="space-y-2">
              {NEED_WANT_ITEMS.map((item) => {
                const chosen = needWantGuesses[item.id];
                const isRight = chosen === item.correctKind;
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--white)]">
                        {item.label}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                        ₹{item.amount}
                        {chosen && (
                          <span
                            className={`ml-2 font-bold ${
                              isRight
                                ? 'text-[var(--mint)]'
                                : 'text-[var(--coral)]'
                            }`}
                          >
                            {isRight ? '· Correct' : '· Try again'}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setNeedWantGuesses((p) => ({
                            ...p,
                            [item.id]: 'need',
                          }))
                        }
                        aria-pressed={chosen === 'need'}
                        className={`min-h-[38px] rounded-md border px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                          chosen === 'need'
                            ? item.correctKind === 'need'
                              ? 'border-[var(--emerald)] bg-[var(--surface-tint-emerald)] text-[var(--mint)]'
                              : 'border-[var(--coral)] bg-[var(--surface-tint-coral)] text-[var(--coral)]'
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--white)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        Need
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setNeedWantGuesses((p) => ({
                            ...p,
                            [item.id]: 'want',
                          }))
                        }
                        aria-pressed={chosen === 'want'}
                        className={`min-h-[38px] rounded-md border px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                          chosen === 'want'
                            ? item.correctKind === 'want'
                              ? 'border-[var(--emerald)] bg-[var(--surface-tint-emerald)] text-[var(--mint)]'
                              : 'border-[var(--coral)] bg-[var(--surface-tint-coral)] text-[var(--coral)]'
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--white)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        Want
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 font-mono text-xs text-[var(--muted)] tabular-nums">
              Needs total ₹480 · Wants total ₹340
            </p>
          </div>
        </article>

        {/* Card 3: Budgeting Basics (₹500 Budget-Split Slider) */}
        <article className="ctrl-card flex flex-col justify-between rounded-2xl p-5 sm:p-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
              03. Budgeting Basics
            </p>
            <h3 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
              The 50 / 30 / 20 Pocket-Money Rule
            </h3>
            <p className="text-sm leading-relaxed text-[var(--white)]/80">
              A budget gives every rupee a job before you spend it: roughly 50%
              for Needs, 30% for Wants, and at least 20% saved first.
            </p>
            <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--white)]">
              <strong className="font-mono text-[var(--lime)]">
                ₹ Example:
              </strong>{' '}
              On ₹500 weekly pocket money, aim for ₹250 Needs, ₹150 Wants, and{' '}
              <strong className="font-mono">₹100</strong> Savings.
            </p>
          </div>

          <div className="mt-5 space-y-4 border-t border-[var(--border)] pt-4">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Mini-Activity: ₹500 Budget-Split Slider
            </span>

            <div className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label
                    htmlFor="budget-needs-slider"
                    className="font-semibold text-[var(--white)]"
                  >
                    Needs ({Math.round((needsBudget / 500) * 100)}%)
                  </label>
                  <span className="font-mono font-bold text-[var(--lime)] tabular-nums">
                    ₹{needsBudget}
                  </span>
                </div>
                <input
                  id="budget-needs-slider"
                  type="range"
                  min={0}
                  max={500}
                  step={10}
                  value={needsBudget}
                  onChange={(e) => handleNeedsSlider(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[var(--lime)]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label
                    htmlFor="budget-wants-slider"
                    className="font-semibold text-[var(--white)]"
                  >
                    Wants ({Math.round((wantsBudget / 500) * 100)}%)
                  </label>
                  <span className="font-mono font-bold text-[var(--mint)] tabular-nums">
                    ₹{wantsBudget}
                  </span>
                </div>
                <input
                  id="budget-wants-slider"
                  type="range"
                  min={0}
                  max={500 - needsBudget}
                  step={10}
                  value={wantsBudget}
                  onChange={(e) => handleWantsSlider(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[var(--mint)]"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-[var(--white)]">
                  Remaining Savings ({Math.round((savingsBudget / 500) * 100)}%)
                </span>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    savingsBudget >= 100
                      ? 'text-[var(--mint)]'
                      : 'text-[var(--coral)]'
                  }`}
                >
                  ₹{savingsBudget}
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--muted)]">
              {savingsBudget >= 100
                ? 'Balanced split: you protected at least 20% (₹100) for your goal.'
                : 'Savings dropped below ₹100 (20%). Slide Wants down to keep your weekly savings habit intact.'}
            </p>
          </div>
        </article>

        {/* Card 4: Why Saving Regularly Matters */}
        <article className="ctrl-card flex flex-col justify-between rounded-2xl p-5 sm:p-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
              04. Why Saving Regularly Matters
            </p>
            <h3 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
              Small Daily Amounts Beat One-Off Luck
            </h3>
            <p className="text-sm leading-relaxed text-[var(--white)]/80">
              Setting aside a small fixed amount regularly builds a dependable
              safety cushion and removes pressure before exams, trips, or
              emergencies.
            </p>
            <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--white)]">
              <strong className="font-mono text-[var(--lime)]">
                ₹ Example:
              </strong>{' '}
              Saving just ₹20/day for 30 days equals{' '}
              <strong className="font-mono">₹600</strong>; over 180 days that
              grows to <strong className="font-mono">₹3,600</strong>.
            </p>
          </div>

          <div className="mt-5 space-y-4 border-t border-[var(--border)] pt-4">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Mini-Activity: Daily Habit Multiplier
            </span>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="daily-save-slider"
                  className="font-semibold text-[var(--white)]"
                >
                  Daily savings amount
                </label>
                <span className="font-mono font-bold text-[var(--lime)] tabular-nums">
                  ₹{dailySaveRupees}/day
                </span>
              </div>
              <input
                id="daily-save-slider"
                type="range"
                min={10}
                max={100}
                step={5}
                value={dailySaveRupees}
                onChange={(e) => setDailySaveRupees(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-[var(--lime)]"
              />
            </div>

            <div
              className="grid grid-cols-4 gap-1.5"
              role="group"
              aria-label="Saving duration"
            >
              {([7, 30, 90, 180] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setSaveDays(days)}
                  aria-pressed={saveDays === days}
                  className={`min-h-[38px] rounded-md border px-2 font-mono text-xs font-bold transition-colors whitespace-nowrap ${
                    saveDays === days
                      ? 'border-[var(--lime)] bg-[var(--lime)] text-[var(--bg)] shadow-[var(--glow-lime-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--white)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-[var(--white)]">
                Total saved in {saveDays} days
              </span>
              <span className="font-mono text-base font-bold text-[var(--mint)] tabular-nums">
                ₹{accumulatedSavings.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </article>

        {/* Card 5: Setting Realistic Goals */}
        <article className="ctrl-card flex flex-col justify-between rounded-2xl rounded-bl-sm p-5 sm:p-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
              05. Setting Realistic Goals
            </p>
            <h3 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
              Match Target Size With Your Timeline
            </h3>
            <p className="text-sm leading-relaxed text-[var(--white)]/80">
              A goal works when its daily requirement fits your real allowance.
              If the ₹/day figure is too high, extend the deadline instead of
              quitting.
            </p>
            <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--white)]">
              <strong className="font-mono text-[var(--lime)]">
                ₹ Example:
              </strong>{' '}
              ₹3,000 sports kit in 60 days ={' '}
              <strong className="font-mono">₹50/day</strong>; in 10 days it
              jumps to <strong className="font-mono">₹300/day</strong>.
            </p>
          </div>

          <div className="mt-5 space-y-4 border-t border-[var(--border)] pt-4">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Mini-Activity: Goal Timeline Feasibility
            </span>

            <div
              className="grid grid-cols-3 gap-2"
              role="group"
              aria-label="Target amount preset"
            >
              {([1500, 3000, 6000] as const).map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSimGoalRupees(amt)}
                  aria-pressed={simGoalRupees === amt}
                  className={`min-h-[38px] rounded-md border px-2 font-mono text-xs font-bold transition-colors whitespace-nowrap ${
                    simGoalRupees === amt
                      ? 'border-[var(--lime)] bg-[var(--lime)] text-[var(--bg)] shadow-[var(--glow-lime-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--white)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="goal-days-slider"
                  className="font-semibold text-[var(--white)]"
                >
                  Timeline
                </label>
                <span className="font-mono font-bold text-[var(--white)] tabular-nums">
                  {simGoalDays} days
                </span>
              </div>
              <input
                id="goal-days-slider"
                type="range"
                min={10}
                max={90}
                step={5}
                value={simGoalDays}
                onChange={(e) => setSimGoalDays(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-[var(--lime)]"
              />
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Required pace</span>
                <span className="font-mono text-sm font-bold text-[var(--lime)] tabular-nums">
                  ₹{simDailyRequired}/day
                </span>
              </div>
              <p className="mt-1 text-[var(--white)]">{simFeasibility}</p>
            </div>
          </div>
        </article>

        {/* Card 6: Understanding Spending Habits */}
        <article className="ctrl-card flex flex-col justify-between rounded-2xl rounded-br-sm p-5 sm:p-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
              06. Understanding Spending Habits
            </p>
            <h3 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
              Spot Small Daily Leaks Early
            </h3>
            <p className="text-sm leading-relaxed text-[var(--white)]/80">
              Big purchases are easy to remember, but repeated ₹30–₹70 daily
              buys quietly drain pocket money unless you track category totals.
            </p>
            <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--white)]">
              <strong className="font-mono text-[var(--lime)]">
                ₹ Example:
              </strong>{' '}
              A ₹45 snack across 20 school days equals{' '}
              <strong className="font-mono">₹900/month</strong>.
            </p>
          </div>

          <div className="mt-5 space-y-4 border-t border-[var(--border)] pt-4">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Mini-Activity: Daily Habit Leak Calculator
            </span>

            <div
              className="grid grid-cols-3 gap-2"
              role="group"
              aria-label="Habit expense amount"
            >
              {([25, 45, 70] as const).map((cost) => (
                <button
                  key={cost}
                  type="button"
                  onClick={() => setHabitCost(cost)}
                  aria-pressed={habitCost === cost}
                  className={`min-h-[38px] rounded-md border px-2 font-mono text-xs font-bold transition-colors whitespace-nowrap ${
                    habitCost === cost
                      ? 'border-[var(--coral)] bg-[var(--surface-tint-coral)] text-[var(--coral)]'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--white)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  ₹{cost}/day
                </button>
              ))}
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="habit-days-slider"
                  className="font-semibold text-[var(--white)]"
                >
                  Days per month
                </label>
                <span className="font-mono font-bold text-[var(--white)] tabular-nums">
                  {habitDaysPerMonth} days
                </span>
              </div>
              <input
                id="habit-days-slider"
                type="range"
                min={5}
                max={25}
                step={1}
                value={habitDaysPerMonth}
                onChange={(e) => setHabitDaysPerMonth(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-[var(--coral)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs">
              <div>
                <p className="text-[var(--muted)]">Monthly total</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[var(--white)] tabular-nums">
                  ₹{habitMonthly.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-[var(--muted)]">12-month impact</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[var(--coral)] tabular-nums">
                  ₹{habitAnnual.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </div>
        </article>

        {/* Card 7: Smart Money Decisions */}
        <article className="ctrl-card flex flex-col justify-between rounded-2xl p-5 sm:p-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-6">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
                07. Smart Money Decisions
              </p>
              <h3 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
                Use the 24-Hour Pause Rule
              </h3>
              <p className="text-sm leading-relaxed text-[var(--white)]/80">
                Every rupee spent on an impulse buy delays a bigger goal. Wait
                24 hours on unplanned Wants and check how many extra days of
                saving it costs.
              </p>
              <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--white)]">
                <strong className="font-mono text-[var(--lime)]">
                  ₹ Example:
                </strong>{' '}
                Skipping a ₹450 impulse hoodie keeps you 9 days closer to a
                ₹2,000 badminton racket at ₹50/day.
              </p>
            </div>

            <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 lg:col-span-6">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Mini-Activity: ₹1,400 saved toward ₹2,000 Badminton Racket
              </p>
              <p className="text-xs leading-relaxed text-[var(--white)]">
                You spot a ₹450 hoodie flash deal today while saving ₹50/day.
                Pick your move:
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSmartChoice('impulse')}
                  aria-pressed={smartChoice === 'impulse'}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                    smartChoice === 'impulse'
                      ? 'border-[var(--coral)] bg-[var(--surface-tint-coral)] text-[var(--coral)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--white)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  Buy ₹450 Hoodie Now
                </button>
                <button
                  type="button"
                  onClick={() => setSmartChoice('pause')}
                  aria-pressed={smartChoice === 'pause'}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                    smartChoice === 'pause'
                      ? 'border-[var(--emerald)] bg-[var(--surface-tint-emerald)] text-[var(--mint)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--white)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  Wait 24 Hours &amp; Save
                </button>
              </div>
              {smartChoice && (
                <p
                  className={`text-xs font-medium leading-relaxed ${
                    smartChoice === 'pause'
                      ? 'text-[var(--mint)]'
                      : 'text-[var(--coral)]'
                  }`}
                >
                  {smartChoice === 'pause'
                    ? 'Smart move: Balance stays at ₹1,400. Only ₹600 left (12 days at ₹50/day) to unlock your racket.'
                    : 'Trade-off: Balance drops to ₹950, leaving ₹1,050 to go—pushing your badminton racket back to 21 days.'}
                </p>
              )}
            </div>
          </div>
        </article>
      </div>

      {/* 5-Question Quiz */}
      <section
        id="money-school-quiz"
        aria-label="5-question financial literacy quiz"
        className="ctrl-card rounded-2xl p-5 sm:p-6"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--mint)]">
              Quick Check
            </p>
            <h2 className="mt-1 font-sans text-2xl font-extrabold tracking-tight text-[var(--white)]">
              5-Question Money Quiz
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Select an answer for instant feedback and your final score.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-semibold text-[var(--muted)] tabular-nums">
              Answered: {answeredCount}/{QUIZ_QUESTIONS.length}
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setQuizAnswers({})}
                className="btn-secondary-ctrl inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retake Quiz</span>
              </button>
            )}
          </div>
        </div>

        <div className="space-y-5">
          {QUIZ_QUESTIONS.map((q, qIdx) => {
            const selectedIdx = quizAnswers[q.id];
            const isAnswered = selectedIdx !== undefined;
            const isCorrect = selectedIdx === q.correctIndex;

            return (
              <div
                key={q.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 sm:p-5"
              >
                <p className="text-sm font-bold text-[var(--white)]">
                  <span className="mr-2 font-mono text-[var(--lime)]">
                    Q{qIdx + 1}.
                  </span>
                  {q.prompt}
                </p>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = selectedIdx === optIdx;
                    const isRightOption = optIdx === q.correctIndex;

                    let btnClass =
                      'border-[var(--border)] bg-[var(--bg)] text-[var(--white)] hover:border-[var(--lime)]/60';
                    if (isAnswered) {
                      if (isRightOption) {
                        btnClass =
                          'border-[var(--emerald)] bg-[var(--surface-tint-emerald)] text-[var(--mint)]';
                      } else if (isPicked) {
                        btnClass =
                          'border-[var(--coral)] bg-[var(--surface-tint-coral)] text-[var(--coral)]';
                      } else {
                        btnClass =
                          'border-[var(--border)] bg-[var(--bg)]/50 text-[var(--muted)]';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setQuizAnswers((prev) => ({
                            ...prev,
                            [q.id]: optIdx,
                          }))
                        }
                        aria-pressed={isPicked}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-xs font-bold transition-colors ${btnClass}`}
                      >
                        <span>{opt}</span>
                        {isAnswered && isRightOption && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {isAnswered && isPicked && !isRightOption && (
                          <XCircle
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <p
                    className={`mt-3 text-xs font-medium leading-relaxed ${
                      isCorrect
                        ? 'text-[var(--mint)]'
                        : 'text-[var(--coral)]'
                    }`}
                  >
                    <strong>{isCorrect ? 'Correct:' : 'Incorrect:'}</strong>{' '}
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Final Score Card */}
        {quizCompleted && (
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-[var(--lime)]/60 bg-[var(--surface-tint-lime)] p-5 shadow-[var(--glow-lime-soft)] sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--lime)] bg-[var(--lime)] text-[var(--bg)]">
                <Award className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
                  Final Score
                </p>
                <p className="mt-0.5 font-sans text-2xl font-black tracking-tight text-[var(--white)] tabular-nums">
                  You scored {quizScore} out of {QUIZ_QUESTIONS.length}
                </p>
                <p className="mt-1 text-xs text-[var(--white)]/85">
                  {quizScore === 5
                    ? 'Full marks! You have mastered the core student money habits.'
                    : quizScore >= 3
                      ? 'Solid score! Review any missed explanations above to sharpen your habits.'
                      : 'Good start! Try the mini-activities above and retake the quiz anytime.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQuizAnswers({})}
              className="btn-primary-ctrl min-h-[44px] shrink-0 rounded-lg px-5 py-2.5 text-xs font-bold whitespace-nowrap"
            >
              Retake Quiz
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
