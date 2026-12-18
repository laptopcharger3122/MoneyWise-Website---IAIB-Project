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
      {/* Row 1: Banknote Hero Balance + Goal Ring */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Hero Balance Module (Navy banknote panel with gold inner border & guilloche pattern) */}
        <section
          aria-label="Current balance summary"
          className="banknote-hero banknote-guilloche relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 sm:p-7 xl:col-span-7"
        >
          {/* Thin gold inner banknote frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 rounded-xl border border-[var(--gold)]/45"
          />

          <div className="relative z-10 px-1 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--blue-light)]">
                Net Pocket Balance
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--cream)]/75 tabular-nums">
                {summary.transactionCount} entries logged
              </span>
            </div>

            <div className="mt-4">
              <p className="font-serif text-[clamp(2.1rem,7.5vw,3.9rem)] leading-tight font-normal tracking-tight text-[var(--cream)]">
                <AnimatedRupeeCounter valuePaise={summary.balancePaise} />
              </p>

              {summary.isNegative && (
                <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-[var(--expense)] bg-[var(--cream-surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--error-text)]">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--expense)]"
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

          {/* High-contrast cream-surface banknote summary strip */}
          <div className="relative z-10 mt-7 grid grid-cols-1 gap-3 rounded-lg border border-[var(--gold)]/50 bg-[var(--cream-surface)] p-4 text-[var(--navy)] sm:grid-cols-2 sm:gap-5">
            <div className="flex items-center justify-between gap-3 sm:block">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--income)]">
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Total Money In</span>
              </div>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--income)] tabular-nums sm:text-xl">
                +{formatINR(summary.totalInPaise)}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--line)] pt-3 sm:block sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--expense)]">
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Total Money Out</span>
              </div>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--expense)] tabular-nums sm:text-xl">
                −{formatINR(summary.totalOutPaise)}
              </p>
            </div>
          </div>
        </section>

        {/* Goal Progress Ring Card */}
        <section
          aria-label="Savings goal progress"
          className="ledger-card flex flex-col justify-between rounded-xl rounded-tr-3xl p-5 sm:p-6 xl:col-span-5"
        >
          {goalCalc.state === 'no_goal' ? (
            <div className="flex h-full flex-col items-center justify-center py-4 text-center">
              <GoalProgressRing progressPct={0} state="no_goal" size={120} />
              <h2 className="mt-4 font-serif text-xl text-[var(--navy)]">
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
                  className="btn-primary-ledger min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-bold whitespace-nowrap"
                >
                  Create Savings Goal
                </button>
                <button
                  type="button"
                  onClick={onOpenSimulator}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] px-4 py-2.5 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
                >
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>What if I buy this?</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDecisionHelper}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] px-4 py-2.5 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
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
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">
                    <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{goalCategoryLabel} Goal</span>
                  </div>
                  <h2 className="mt-1 truncate font-serif text-xl text-[var(--navy)]">
                    {goalCalc.goal?.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="min-h-[44px] shrink-0 rounded-lg border border-[var(--navy)] px-3.5 py-2 text-xs font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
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
                    <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--navy)] tabular-nums">
                      {formatINR(goalCalc.goal!.targetPaise, {
                        compactWhole: true,
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Remaining
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--navy)] tabular-nums">
                      {formatINR(goalCalc.remainingPaise, {
                        compactWhole: true,
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Days Left
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--navy)] tabular-nums">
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
                    <dd className="mt-0.5 font-mono text-sm font-medium text-[var(--navy)] tabular-nums">
                      {formatShortDate(goalCalc.goal!.targetDate)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--line)] pt-3.5 text-xs">
                <p className="leading-relaxed text-[var(--navy)]">
                  {goalCalc.dailyCopy}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenSimulator}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] px-3.5 py-2 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>What if I buy this?</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDecisionHelper}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] px-3.5 py-2 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Should I buy this?</span>
                  </button>
                  {goalCalc.state === 'expired' && (
                    <button
                      type="button"
                      onClick={onExtendGoal}
                      className="btn-primary-ledger min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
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

      {/* Row 2: Two Dynamic Alerts (Light-blue tint + Soft terracotta tint, dark text) */}
      <section
        aria-label="Live financial alerts"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {alerts.map((alert) => {
          const isDaily = alert.id === 'daily-savings';
          const containerClass = isDaily
            ? 'border-[var(--navy)] bg-[var(--surface-tint-blue)] text-[var(--navy)]'
            : 'border-[var(--expense)]/50 bg-[var(--surface-tint-expense)] text-[var(--navy)]';

          const AlertIcon = isDaily
            ? alert.tone === 'positive'
              ? CheckCircle2
              : alert.tone === 'danger'
                ? AlertTriangle
                : Bell
            : PieChart;

          const iconColorClass = isDaily
            ? alert.tone === 'positive'
              ? 'text-[var(--income)]'
              : alert.tone === 'danger'
                ? 'text-[var(--expense)]'
                : 'text-[var(--blue)]'
            : 'text-[var(--expense)]';

          return (
            <div
              key={alert.id}
              className={`flex items-start gap-3.5 rounded-lg border p-4 shadow-[var(--shadow-warm)] sm:p-5 ${containerClass}`}
            >
              <AlertIcon
                className={`mt-0.5 h-5 w-5 shrink-0 ${iconColorClass}`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--navy)]/75">
                  {alert.title}
                </p>
                <p className="mt-1 text-sm font-semibold leading-relaxed text-[var(--navy)]">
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
          className="ledger-card rounded-xl rounded-tl-3xl p-5 sm:p-6 lg:col-span-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
            <div>
              <h2 className="font-serif text-xl text-[var(--navy)]">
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
          className="ledger-card flex flex-col justify-between rounded-xl rounded-br-3xl p-5 sm:p-6 lg:col-span-6"
        >
          <div>
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
              <div>
                <h2 className="font-serif text-xl text-[var(--navy)]">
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
          <div className="mt-5 border-t border-[var(--line)] pt-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Weekly Comparison Insight
            </p>
            {weeklyInsight.hasPreviousData ? (
              <div className="mt-2 flex items-start gap-2.5 text-sm text-[var(--navy)]">
                {weeklyInsight.direction === 'less' ? (
                  <TrendingDown
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--income)]"
                    aria-hidden="true"
                  />
                ) : weeklyInsight.direction === 'more' ? (
                  <TrendingUp
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--expense)]"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--blue)]"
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
        className="ledger-card rounded-lg p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[var(--line)] pb-3">
          <div>
            <h2 className="font-serif text-xl text-[var(--navy)]">
              Recent Activity
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Latest ledger entries sorted newest first
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] px-4 py-2 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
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
              className="btn-primary-ledger mt-3 min-h-[44px] rounded-lg px-5 py-2.5 text-xs font-bold whitespace-nowrap"
            >
              Add First Transaction
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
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
                          ? 'border-[var(--income)]/40 bg-[var(--surface-tint-income)] text-[var(--income)]'
                          : 'border-[var(--expense)]/40 bg-[var(--surface-tint-expense)] text-[var(--expense)]'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--navy)]">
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
                      isIncome ? 'text-[var(--income)]' : 'text-[var(--expense)]'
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
