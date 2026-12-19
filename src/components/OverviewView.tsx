import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bell,
  CheckCircle2,
  MessageSquare,
  PieChart,
  ShoppingBag,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  CategoryBreakdownResult,
  DynamicAlert,
  FinancialSummary,
  GoalCalculation,
  MoneyCoachTip,
  MonthlyBudgetsResult,
  WeeklyBarBucket,
  WeeklyInsight,
  formatINR,
  formatShortDate,
} from '../calc';
import { AppTab, GOAL_CATEGORY_OPTIONS, Transaction } from '../types';
import { AnimatedRupeeCounter } from './AnimatedRupeeCounter';
import { MoneyCoachPanel } from './MoneyCoachPanel';
import { MonthlyBudgetsCard } from './MonthlyBudgetsCard';
import { GoalProgressRing } from './charts/GoalProgressRing';
import { SpendingDonutChart } from './charts/SpendingDonutChart';
import { WeeklySpendingChart } from './charts/WeeklySpendingChart';

interface OverviewViewProps {
  summary: FinancialSummary;
  goalCalc: GoalCalculation;
  categoryBreakdown: CategoryBreakdownResult;
  weeklyBars: WeeklyBarBucket[];
  weeklyInsight: WeeklyInsight;
  alerts: [DynamicAlert, DynamicAlert];
  coachTips: MoneyCoachTip[];
  monthlyBudgets: MonthlyBudgetsResult;
  recentTransactions: Transaction[];
  onNavigate: (tab: AppTab) => void;
  onQuickAdd: () => void;
  onExtendGoal: () => void;
  onOpenSimulator: () => void;
  onOpenDecisionHelper: () => void;
}

export function OverviewView({
  summary,
  goalCalc,
  categoryBreakdown,
  weeklyBars,
  weeklyInsight,
  alerts,
  coachTips,
  monthlyBudgets,
  recentTransactions,
  onNavigate,
  onQuickAdd,
  onExtendGoal,
  onOpenSimulator,
  onOpenDecisionHelper,
}: OverviewViewProps) {
  const goalCategoryLabel = goalCalc.goal
    ? GOAL_CATEGORY_OPTIONS.find((c) => c.id === goalCalc.goal?.category)
        ?.label ?? 'Goal'
    : null;

  return (
    <div className="space-y-6">
      {/* Row 1: Control Room Hero Balance + Goal Ring */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Hero Balance Module */}
        <section
          aria-label="Current balance summary"
          className="ctrl-hero ctrl-hero-grid relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 sm:p-7 xl:col-span-7"
        >
          {/* Thin lime inner frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 rounded-xl border border-[var(--lime)]/20"
          />

          {/* Subtle decorative glowing lime sparkline / arc indicator (non-metric) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 110"
            className="pointer-events-none absolute right-2 top-8 h-24 w-48 opacity-45 sm:right-5 sm:h-28 sm:w-64 sm:opacity-60"
          >
            <defs>
              <linearGradient id="mw-hero-arc-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--mint)" stopOpacity="0.1" />
                <stop offset="60%" stopColor="var(--lime)" stopOpacity="0.55" />
                <stop offset="100%" stopColor="var(--lime)" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="mw-hero-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="var(--lime)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--lime)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M10 92 Q 70 86, 110 62 T 215 28 L 248 16 L 248 104 L 10 104 Z"
              fill="url(#mw-hero-area-grad)"
            />
            <path
              d="M10 92 Q 70 86, 110 62 T 215 28 L 248 16"
              fill="none"
              stroke="url(#mw-hero-arc-grad)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="248" cy="16" r="4" fill="var(--lime)" />
            <circle cx="248" cy="16" r="9" fill="var(--lime)" fillOpacity="0.22" />
          </svg>

          <div className="relative z-10 px-1 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--mint)]">
                Net Pocket Balance
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)] tabular-nums">
                {summary.transactionCount} entries logged
              </span>
            </div>

            <div className="mt-4">
              <p className="ctrl-hero-numeral font-sans text-[clamp(2.1rem,7.5vw,4.1rem)] leading-[1.08] font-black tracking-tight text-[var(--white)]">
                <AnimatedRupeeCounter valuePaise={summary.balancePaise} />
              </p>

              {summary.isNegative && (
                <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-[var(--coral)]/60 bg-[var(--surface-tint-coral)] px-3.5 py-2.5 text-xs font-medium text-[var(--coral)]">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--coral)]"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">
                    Your spending exceeds your recorded income by{' '}
                    <strong className="font-mono tabular-nums">
                      {formatINR(Math.abs(summary.balancePaise))}
                    </strong>
                    . Add pocket money or trim expenses to bring your balance
                    back above ₹0.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* High-contrast surface-2 summary strip */}
          <div className="relative z-10 mt-7 grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)]/95 p-4 text-[var(--white)] sm:grid-cols-2 sm:gap-5">
            <div className="flex items-center justify-between gap-3 sm:block">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--mint)]">
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Total Money In</span>
              </div>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--mint)] tabular-nums sm:text-xl">
                +{formatINR(summary.totalInPaise)}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3 sm:block sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--coral)]">
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Total Money Out</span>
              </div>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--coral)] tabular-nums sm:text-xl">
                −{formatINR(summary.totalOutPaise)}
              </p>
            </div>
          </div>
        </section>

        {/* Goal Progress Ring Card */}
        <section
          aria-label="Savings goal progress"
          className="ctrl-card ctrl-card-notch flex flex-col justify-between rounded-2xl rounded-tr-sm p-5 sm:p-6 xl:col-span-5"
        >
          {goalCalc.state === 'no_goal' ? (
            <div className="flex h-full flex-col items-center justify-center py-4 text-center">
              <GoalProgressRing progressPct={0} state="no_goal" size={120} />
              <h2 className="mt-4 font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
                No savings goal set
              </h2>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--muted)]">
                Pick a category like Vehicle, Sport, Clothing, Travel, or
                Stationery—or enter your own target.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="btn-primary-ctrl min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-bold whitespace-nowrap"
                >
                  Create Savings Goal
                </button>
                <button
                  type="button"
                  onClick={onOpenSimulator}
                  className="btn-secondary-ctrl inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                >
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>What if I buy this?</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDecisionHelper}
                  className="btn-secondary-ctrl inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Should I buy this?</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mint)]">
                    <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{goalCategoryLabel} Goal</span>
                  </div>
                  <h2 className="mt-1 truncate font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
                    {goalCalc.goal?.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="btn-secondary-ctrl min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  Edit goal
                </button>
              </div>

              <div className="my-4 flex flex-col items-center gap-5 sm:flex-row">
                <GoalProgressRing
                  progressPct={goalCalc.progressPct}
                  state={goalCalc.state}
                />

                <dl className="grid w-full grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Target
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--white)] tabular-nums">
                      {formatINR(goalCalc.goal!.targetPaise, {
                        compactWhole: true,
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Remaining
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--white)] tabular-nums">
                      {formatINR(goalCalc.remainingPaise, {
                        compactWhole: true,
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Days Left
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--white)] tabular-nums">
                      {goalCalc.daysLeft < 0
                        ? 'Expired'
                        : goalCalc.daysLeft === 0
                          ? 'Today'
                          : `${goalCalc.daysLeft}d`}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Target Date
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-medium text-[var(--white)] tabular-nums">
                      {formatShortDate(goalCalc.goal!.targetDate)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border)] pt-3.5 text-xs">
                <p className="leading-relaxed text-[var(--white)]">
                  {goalCalc.dailyCopy}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenSimulator}
                    className="btn-secondary-ctrl inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>What if I buy this?</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDecisionHelper}
                    className="btn-secondary-ctrl inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Should I buy this?</span>
                  </button>
                  {goalCalc.state === 'expired' && (
                    <button
                      type="button"
                      onClick={onExtendGoal}
                      className="btn-primary-ctrl min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
                    >
                      Extend goal
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Row 2: Two Dynamic Alerts (Mint/Lime dark tint + Coral dark tint) */}
      <section
        aria-label="Live financial alerts"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {alerts.map((alert) => {
          const isDaily = alert.id === 'daily-savings';
          const containerClass = isDaily
            ? alert.tone === 'positive'
              ? 'border-[var(--lime)]/45 bg-[var(--surface-tint-lime)] text-[var(--white)]'
              : alert.tone === 'danger'
                ? 'border-[var(--coral)]/50 bg-[var(--surface-tint-coral)] text-[var(--white)]'
                : 'border-[var(--mint)]/40 bg-[var(--surface-tint-mint)] text-[var(--white)]'
            : 'border-[var(--coral)]/45 bg-[var(--surface-tint-coral)] text-[var(--white)]';

          const AlertIcon = isDaily
            ? alert.tone === 'positive'
              ? CheckCircle2
              : alert.tone === 'danger'
                ? AlertTriangle
                : Bell
            : PieChart;

          const iconColorClass = isDaily
            ? alert.tone === 'positive'
              ? 'text-[var(--lime)]'
              : alert.tone === 'danger'
                ? 'text-[var(--coral)]'
                : 'text-[var(--mint)]'
            : 'text-[var(--coral)]';

          return (
            <div
              key={alert.id}
              className={`flex items-start gap-3.5 rounded-xl border p-4 shadow-[var(--shadow-card)] sm:p-5 ${containerClass}`}
            >
              <AlertIcon
                className={`mt-0.5 h-5 w-5 shrink-0 ${iconColorClass}`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--white)]/75">
                  {alert.title}
                </p>
                <p className="mt-1 text-sm font-semibold leading-relaxed text-[var(--white)]">
                  {alert.message}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Row 3: Charts Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-label="Spending by category"
          className="ctrl-card rounded-2xl rounded-tl-sm p-5 sm:p-6 lg:col-span-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h2 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
                Spending by Category
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Exact expense shares totaling 100%
              </p>
            </div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--muted)] tabular-nums">
              {summary.outCount} outflows
            </span>
          </div>

          <SpendingDonutChart
            breakdown={categoryBreakdown}
            onAddExpense={onQuickAdd}
          />
        </section>

        <section
          aria-label="Weekly spending trend and insights"
          className="ctrl-card flex flex-col justify-between rounded-2xl rounded-br-sm p-5 sm:p-6 lg:col-span-6"
        >
          <div>
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
                  Weekly Spending
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  7-day spending trend ending today
                </p>
              </div>
            </div>

            <WeeklySpendingChart buckets={weeklyBars} />
          </div>

          {/* Weekly Insight Panel */}
          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Weekly Comparison Insight
            </p>
            {weeklyInsight.hasPreviousData ? (
              <div className="mt-2 flex items-start gap-2.5 text-sm text-[var(--white)]">
                {weeklyInsight.direction === 'less' ? (
                  <TrendingDown
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mint)]"
                    aria-hidden="true"
                  />
                ) : weeklyInsight.direction === 'more' ? (
                  <TrendingUp
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--coral)]"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lime)]"
                    aria-hidden="true"
                  />
                )}
                <p className="leading-relaxed">{weeklyInsight.summaryText}</p>
              </div>
            ) : (
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                Log expenses across two consecutive 7-day periods to unlock your
                week-over-week spending comparison.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Row 3.5: Monthly Category Budgets */}
      <MonthlyBudgetsCard
        monthlyBudgets={monthlyBudgets}
        onConfigureBudgets={() => onNavigate('settings')}
      />

      {/* Row 3.75: Rule-based Money Coach */}
      <MoneyCoachPanel
        tips={coachTips}
        isEmptyData={summary.transactionCount === 0}
        onQuickAdd={onQuickAdd}
        onOpenSchool={() => onNavigate('school')}
      />

      {/* Row 4: Recent Activity */}
      <section
        aria-label="Recent activity"
        className="ctrl-card rounded-2xl p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
              Recent Activity
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Latest ledger entries sorted newest first
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="btn-secondary-ctrl inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
          >
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-[var(--muted)]">
              No transactions recorded yet.
            </p>
            <button
              type="button"
              onClick={onQuickAdd}
              className="btn-primary-ctrl mt-3 min-h-[44px] rounded-lg px-5 py-2.5 text-xs font-bold whitespace-nowrap"
            >
              Add First Transaction
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {recentTransactions.map((tx) => {
              const isIncome = tx.type === 'in';
              return (
                <li
                  key={tx.id}
                  className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        isIncome
                          ? 'border-[var(--emerald)]/45 bg-[var(--surface-tint-emerald)] text-[var(--mint)]'
                          : 'border-[var(--coral)]/45 bg-[var(--surface-tint-coral)] text-[var(--coral)]'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--white)]">
                        {tx.note || tx.category}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)]">
                        <span>{tx.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatShortDate(tx.date)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <p
                    className={`shrink-0 font-mono text-sm font-bold tabular-nums sm:text-right sm:text-base ${
                      isIncome ? 'text-[var(--mint)]' : 'text-[var(--coral)]'
                    }`}
                  >
                    {isIncome
                      ? `+${formatINR(tx.amountPaise)}`
                      : `−${formatINR(tx.amountPaise)}`}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
