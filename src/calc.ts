import {
  CategoryBudgets,
  DecisionAnswers,
  DecisionVerdictKind,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  SavingsGoal,
  Transaction,
} from './types';

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'Food & Snacks': 'var(--blue)',
  Travel: 'var(--blue-light)',
  'Books & Education': 'var(--income)',
  Entertainment: 'var(--gold)',
  Shopping: 'var(--navy)',
  Other: 'var(--expense)',
};

export function getLocalTodayISO(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseISODateParts(
  iso: string
): { year: number; month: number; day: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return null;
  }
  const [yStr, mStr, dStr] = iso.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function addDaysISO(iso: string, deltaDays: number): string {
  const parts = parseISODateParts(iso);
  if (!parts) {
    return iso;
  }
  const dt = new Date(parts.year, parts.month - 1, parts.day + deltaDays);
  return getLocalTodayISO(dt);
}

export function diffLocalDays(fromISO: string, toISO: string): number {
  const fromParts = parseISODateParts(fromISO);
  const toParts = parseISODateParts(toISO);
  if (!fromParts || !toParts) {
    return 0;
  }
  const fromUTC = Date.UTC(fromParts.year, fromParts.month - 1, fromParts.day);
  const toUTC = Date.UTC(toParts.year, toParts.month - 1, toParts.day);
  return Math.round((toUTC - fromUTC) / 86_400_000);
}

export function formatShortDate(iso: string): string {
  const parts = parseISODateParts(iso);
  if (!parts) {
    return iso;
  }
  const dt = new Date(parts.year, parts.month - 1, parts.day);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCompactDate(iso: string): string {
  const parts = parseISODateParts(iso);
  if (!parts) {
    return iso;
  }
  const dt = new Date(parts.year, parts.month - 1, parts.day);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function rupeesStringToPaise(raw: string): number {
  const trimmed = raw.trim();
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return 0;
  }
  return Math.round(num * 100);
}

export function paiseToInputString(paise: number): string {
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
}

export function formatINR(
  paise: number,
  options?: { compactWhole?: boolean; showPlus?: boolean }
): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);
  const absRupees = absPaise / 100;
  const compactWhole = options?.compactWhole ?? false;
  const showDecimals = !(compactWhole && absPaise % 100 === 0);

  const formattedNumber = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(absRupees);

  const sign = isNegative ? '-' : options?.showPlus && safePaise > 0 ? '+' : '';
  return `${sign}₹${formattedNumber}`;
}

export interface FinancialSummary {
  totalInPaise: number;
  totalOutPaise: number;
  balancePaise: number;
  isNegative: boolean;
  transactionCount: number;
  inCount: number;
  outCount: number;
}

export function computeSummary(transactions: Transaction[]): FinancialSummary {
  let totalInPaise = 0;
  let totalOutPaise = 0;
  let inCount = 0;
  let outCount = 0;

  for (const tx of transactions) {
    if (tx.type === 'in') {
      totalInPaise += tx.amountPaise;
      inCount += 1;
    } else {
      totalOutPaise += tx.amountPaise;
      outCount += 1;
    }
  }

  const balancePaise = totalInPaise - totalOutPaise;

  return {
    totalInPaise,
    totalOutPaise,
    balancePaise,
    isNegative: balancePaise < 0,
    transactionCount: transactions.length,
    inCount,
    outCount,
  };
}

export function sortTransactionsNewestFirst(
  transactions: Transaction[]
): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date < b.date ? 1 : -1;
    }
    return b.createdAt - a.createdAt;
  });
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  amountPaise: number;
  percentage: number; // integer 0..100, guaranteed to sum to 100 across non-empty items
  color: string;
  count: number;
}

export interface CategoryBreakdownResult {
  totalExpensePaise: number;
  items: CategoryBreakdownItem[];
  topCategory: CategoryBreakdownItem | null;
  isEmpty: boolean;
}

export function computeCategoryBreakdown(
  transactions: Transaction[]
): CategoryBreakdownResult {
  const totals = new Map<ExpenseCategory, { amount: number; count: number }>();
  for (const cat of EXPENSE_CATEGORIES) {
    totals.set(cat, { amount: 0, count: 0 });
  }

  let totalExpensePaise = 0;
  for (const tx of transactions) {
    if (tx.type === 'out') {
      const cat = tx.category as ExpenseCategory;
      const existing = totals.get(cat) ?? { amount: 0, count: 0 };
      totals.set(cat, {
        amount: existing.amount + tx.amountPaise,
        count: existing.count + 1,
      });
      totalExpensePaise += tx.amountPaise;
    }
  }

  if (totalExpensePaise <= 0) {
    return {
      totalExpensePaise: 0,
      items: [],
      topCategory: null,
      isEmpty: true,
    };
  }

  const activeCategories = EXPENSE_CATEGORIES.map((cat) => {
    const entry = totals.get(cat)!;
    return {
      category: cat,
      amountPaise: entry.amount,
      count: entry.count,
      color: CATEGORY_COLORS[cat],
    };
  }).filter((item) => item.amountPaise > 0);

  // Largest-remainder method so integer shares always sum to 100%
  const rawShares = activeCategories.map((item) => {
    const exact = (item.amountPaise / totalExpensePaise) * 100;
    const floorVal = Math.floor(exact);
    return {
      ...item,
      floorVal,
      remainder: exact - floorVal,
    };
  });

  const floorSum = rawShares.reduce((sum, item) => sum + item.floorVal, 0);
  let remainingPct = 100 - floorSum;

  const byRemainder = [...rawShares].sort((a, b) => {
    if (b.remainder !== a.remainder) {
      return b.remainder - a.remainder;
    }
    return b.amountPaise - a.amountPaise;
  });

  const bonusSet = new Set<ExpenseCategory>();
  for (const item of byRemainder) {
    if (remainingPct <= 0) {
      break;
    }
    bonusSet.add(item.category);
    remainingPct -= 1;
  }

  const items: CategoryBreakdownItem[] = rawShares
    .map((item) => ({
      category: item.category,
      amountPaise: item.amountPaise,
      percentage: item.floorVal + (bonusSet.has(item.category) ? 1 : 0),
      color: item.color,
      count: item.count,
    }))
    .sort((a, b) => b.amountPaise - a.amountPaise);

  return {
    totalExpensePaise,
    items,
    topCategory: items[0] ?? null,
    isEmpty: false,
  };
}

export interface WeeklyBarBucket {
  id: string;
  label: string;
  rangeLabel: string;
  startDate: string;
  endDate: string;
  spentPaise: number;
  isCurrentWeek: boolean;
}

export function computeWeeklySpendingBars(
  transactions: Transaction[],
  todayISO: string,
  weeksCount: number = 5
): WeeklyBarBucket[] {
  const buckets: WeeklyBarBucket[] = [];

  for (let i = weeksCount - 1; i >= 0; i -= 1) {
    const endOffset = -(i * 7);
    const startOffset = endOffset - 6;
    const startDate = addDaysISO(todayISO, startOffset);
    const endDate = addDaysISO(todayISO, endOffset);

    let spentPaise = 0;
    for (const tx of transactions) {
      if (tx.type === 'out' && tx.date >= startDate && tx.date <= endDate) {
        spentPaise += tx.amountPaise;
      }
    }

    const label =
      i === 0 ? 'This wk' : i === 1 ? 'Prev wk' : `${i}w ago`;

    buckets.push({
      id: `week-${i}`,
      label,
      rangeLabel: `${formatCompactDate(startDate)} – ${formatCompactDate(endDate)}`,
      startDate,
      endDate,
      spentPaise,
      isCurrentWeek: i === 0,
    });
  }

  return buckets;
}

export interface WeeklyInsight {
  hasPreviousData: boolean;
  last7Paise: number;
  prev7Paise: number;
  diffPaise: number;
  percentChange: number;
  direction: 'less' | 'more' | 'same';
  summaryText: string;
}

export function computeWeeklyInsight(
  transactions: Transaction[],
  todayISO: string
): WeeklyInsight {
  const last7Start = addDaysISO(todayISO, -6);
  const prev7Start = addDaysISO(todayISO, -13);
  const prev7End = addDaysISO(todayISO, -7);

  let last7Paise = 0;
  let prev7Paise = 0;

  for (const tx of transactions) {
    if (tx.type !== 'out') {
      continue;
    }
    if (tx.date >= last7Start && tx.date <= todayISO) {
      last7Paise += tx.amountPaise;
    } else if (tx.date >= prev7Start && tx.date <= prev7End) {
      prev7Paise += tx.amountPaise;
    }
  }

  if (prev7Paise <= 0) {
    return {
      hasPreviousData: false,
      last7Paise,
      prev7Paise: 0,
      diffPaise: 0,
      percentChange: 0,
      direction: 'same',
      summaryText: '',
    };
  }

  const diffPaise = last7Paise - prev7Paise;
  const absDiff = Math.abs(diffPaise);
  const percentChange = Math.round((absDiff / prev7Paise) * 100);
  const direction: 'less' | 'more' | 'same' =
    diffPaise < 0 ? 'less' : diffPaise > 0 ? 'more' : 'same';

  let summaryText = '';
  if (direction === 'same') {
    summaryText = `Your spending over the last 7 days (${formatINR(last7Paise, { compactWhole: true })}) matched the previous 7 days.`;
  } else {
    summaryText = `You spent ${percentChange}% ${direction} (${formatINR(absDiff, { compactWhole: true })}) in the last 7 days compared to the previous 7 days.`;
  }

  return {
    hasPreviousData: true,
    last7Paise,
    prev7Paise,
    diffPaise,
    percentChange,
    direction,
    summaryText,
  };
}

export type GoalStateKind =
  | 'no_goal'
  | 'completed'
  | 'due_today'
  | 'expired'
  | 'active';

export interface MilestoneStatus {
  percent: 25 | 50 | 75 | 100;
  reached: boolean;
}

export interface GoalCalculation {
  state: GoalStateKind;
  goal: SavingsGoal | null;
  progressPct: number;
  remainingPaise: number;
  daysLeft: number;
  requiredPerDayPaise: number;
  dailyCopy: string;
  milestones: MilestoneStatus[];
}

export function computeGoalStatus(
  goal: SavingsGoal | null,
  balancePaise: number,
  todayISO: string
): GoalCalculation {
  const milestoneThresholds: Array<25 | 50 | 75 | 100> = [25, 50, 75, 100];

  if (!goal) {
    return {
      state: 'no_goal',
      goal: null,
      progressPct: 0,
      remainingPaise: 0,
      daysLeft: 0,
      requiredPerDayPaise: 0,
      dailyCopy:
        'Set a savings target and date to track your daily savings pace.',
      milestones: milestoneThresholds.map((percent) => ({
        percent,
        reached: false,
      })),
    };
  }

  const rawPct =
    goal.targetPaise > 0 ? (balancePaise / goal.targetPaise) * 100 : 0;
  const progressPct = Math.min(Math.max(rawPct, 0), 100);
  const remainingPaise = Math.max(goal.targetPaise - balancePaise, 0);
  const daysLeft = diffLocalDays(todayISO, goal.targetDate);
  const requiredPerDayPaise = Math.ceil(
    remainingPaise / Math.max(daysLeft, 1)
  );

  const milestones: MilestoneStatus[] = milestoneThresholds.map((percent) => ({
    percent,
    reached: progressPct >= percent,
  }));

  if (balancePaise >= goal.targetPaise) {
    return {
      state: 'completed',
      goal,
      progressPct: 100,
      remainingPaise: 0,
      daysLeft,
      requiredPerDayPaise: 0,
      dailyCopy: `Goal achieved! Your balance covers your ${formatINR(goal.targetPaise, { compactWhole: true })} target.`,
      milestones: milestoneThresholds.map((percent) => ({
        percent,
        reached: true,
      })),
    };
  }

  if (daysLeft < 0) {
    return {
      state: 'expired',
      goal,
      progressPct,
      remainingPaise,
      daysLeft,
      requiredPerDayPaise,
      dailyCopy: `Goal deadline passed with a shortfall of ${formatINR(remainingPaise, { compactWhole: true })}. Extend your goal date to continue.`,
      milestones,
    };
  }

  if (daysLeft === 0) {
    return {
      state: 'due_today',
      goal,
      progressPct,
      remainingPaise,
      daysLeft: 0,
      requiredPerDayPaise: remainingPaise,
      dailyCopy: `Your goal is due today — you still need ${formatINR(remainingPaise, { compactWhole: true })} to hit your target.`,
      milestones,
    };
  }

  const formattedDaily = formatINR(requiredPerDayPaise, { compactWhole: true });
  const dayUnit = daysLeft === 1 ? 'day' : 'days';

  return {
    state: 'active',
    goal,
    progressPct,
    remainingPaise,
    daysLeft,
    requiredPerDayPaise,
    dailyCopy: `You need to save ${formattedDaily} per day to reach your goal in ${daysLeft} ${dayUnit}.`,
    milestones,
  };
}

export interface DynamicAlert {
  id: 'daily-savings' | 'category-share';
  title: string;
  message: string;
  tone: 'positive' | 'warning' | 'danger' | 'neutral';
}

export function computeDynamicAlerts(
  goalCalc: GoalCalculation,
  categoryBreakdown: CategoryBreakdownResult
): [DynamicAlert, DynamicAlert] {
  let dailyTone: DynamicAlert['tone'] = 'neutral';
  if (goalCalc.state === 'completed') {
    dailyTone = 'positive';
  } else if (goalCalc.state === 'expired') {
    dailyTone = 'danger';
  } else if (goalCalc.state === 'due_today' || goalCalc.state === 'active') {
    dailyTone = 'warning';
  }

  const dailyAlert: DynamicAlert = {
    id: 'daily-savings',
    title: 'Daily savings pace',
    message: goalCalc.dailyCopy,
    tone: dailyTone,
  };

  if (categoryBreakdown.isEmpty || !categoryBreakdown.topCategory) {
    return [
      dailyAlert,
      {
        id: 'category-share',
        title: 'Spending concentration',
        message: 'No spending recorded yet',
        tone: 'neutral',
      },
    ];
  }

  const top = categoryBreakdown.topCategory;
  const isPluralVerb =
    top.category === 'Food & Snacks' || top.category === 'Books & Education';
  const verb = isPluralVerb ? 'account' : 'accounts';

  const shareAlert: DynamicAlert = {
    id: 'category-share',
    title: 'Top spending category',
    message: `${top.category} ${verb} for ${top.percentage}% of your spending (${formatINR(top.amountPaise, { compactWhole: true })}).`,
    tone: top.percentage >= 50 ? 'warning' : 'neutral',
  };

  return [dailyAlert, shareAlert];
}

export interface MoneyCoachTip {
  id: 'top-category' | 'week-change' | 'daily-target' | 'budget-suggestion';
  label: string;
  headline: string;
  detail: string;
  tone: 'positive' | 'warning' | 'danger' | 'neutral';
}

export function computeMoneyCoachTips(params: {
  summary: FinancialSummary;
  categoryBreakdown: CategoryBreakdownResult;
  weeklyInsight: WeeklyInsight;
  goalCalc: GoalCalculation;
}): MoneyCoachTip[] {
  const { summary, categoryBreakdown, weeklyInsight, goalCalc } = params;

  if (summary.transactionCount === 0) {
    return [
      {
        id: 'top-category',
        label: 'Spending mix',
        headline: 'No expenses logged yet',
        detail:
          'Log your pocket money and daily spends to see which category takes the largest share of your budget.',
        tone: 'neutral',
      },
      {
        id: 'week-change',
        label: 'Weekly pace',
        headline: 'Start your 7-day baseline',
        detail:
          'Once you track expenses across two weeks, Money Coach compares your last 7 days with the prior 7 days.',
        tone: 'neutral',
      },
      {
        id: 'daily-target',
        label: 'Daily target',
        headline:
          goalCalc.state === 'no_goal'
            ? 'Pick a target to calculate ₹/day'
            : `Aim for ${formatINR(goalCalc.requiredPerDayPaise, { compactWhole: true })}/day`,
        detail:
          goalCalc.state === 'no_goal'
            ? 'Set a savings goal in Savings Goals to get an exact daily rupee target.'
            : goalCalc.dailyCopy,
        tone: 'neutral',
      },
    ];
  }

  const tips: MoneyCoachTip[] = [];

  // 1. Top spending category
  if (categoryBreakdown.isEmpty || !categoryBreakdown.topCategory) {
    tips.push({
      id: 'top-category',
      label: 'Top spending category',
      headline: 'Zero expenses recorded so far',
      detail: `You have logged ${formatINR(summary.totalInPaise, { compactWhole: true })} in Money In with no outflows yet.`,
      tone: 'positive',
    });
  } else {
    const top = categoryBreakdown.topCategory;
    tips.push({
      id: 'top-category',
      label: 'Top spending category',
      headline: `${top.category} leads at ${top.percentage}%`,
      detail: `You spent ${formatINR(top.amountPaise, { compactWhole: true })} across ${top.count} ${top.count === 1 ? 'entry' : 'entries'} in ${top.category}.`,
      tone: top.percentage >= 45 ? 'warning' : 'neutral',
    });
  }

  // 2. Week-over-week change
  if (weeklyInsight.hasPreviousData) {
    const absDiff = Math.abs(weeklyInsight.diffPaise);
    if (weeklyInsight.direction === 'less') {
      tips.push({
        id: 'week-change',
        label: 'Week-over-week',
        headline: `Down ${weeklyInsight.percentChange}% vs previous week`,
        detail: `You spent ${formatINR(absDiff, { compactWhole: true })} less in the last 7 days (${formatINR(weeklyInsight.last7Paise, { compactWhole: true })}) than the prior 7 days.`,
        tone: 'positive',
      });
    } else if (weeklyInsight.direction === 'more') {
      tips.push({
        id: 'week-change',
        label: 'Week-over-week',
        headline: `Up ${weeklyInsight.percentChange}% vs previous week`,
        detail: `Spending rose by ${formatINR(absDiff, { compactWhole: true })} over the last 7 days (${formatINR(weeklyInsight.last7Paise, { compactWhole: true })} vs ${formatINR(weeklyInsight.prev7Paise, { compactWhole: true })}).`,
        tone: 'warning',
      });
    } else {
      tips.push({
        id: 'week-change',
        label: 'Week-over-week',
        headline: 'Steady weekly spending',
        detail: `Last 7 days matched the previous 7 days at ${formatINR(weeklyInsight.last7Paise, { compactWhole: true })}.`,
        tone: 'neutral',
      });
    }
  } else {
    tips.push({
      id: 'week-change',
      label: 'Week-over-week',
      headline: `${formatINR(weeklyInsight.last7Paise, { compactWhole: true })} spent in last 7 days`,
      detail:
        'No expenses were logged in the prior 7-day window yet, so keep logging to unlock a full week-over-week comparison.',
      tone: 'neutral',
    });
  }

  // 3. Realistic daily savings target
  if (goalCalc.state === 'completed') {
    const surplusAfterGoal = Math.max(
      summary.balancePaise - (goalCalc.goal?.targetPaise ?? 0),
      0
    );
    tips.push({
      id: 'daily-target',
      label: 'Daily savings target',
      headline: 'Goal funded — ₹0/day required',
      detail:
        surplusAfterGoal > 0
          ? `Your balance already covers "${goalCalc.goal?.title}" with ${formatINR(surplusAfterGoal, { compactWhole: true })} extra cushion.`
          : `Your balance already reaches "${goalCalc.goal?.title}". You can set a next milestone anytime.`,
      tone: 'positive',
    });
  } else if (goalCalc.state === 'active') {
    const realisticCap =
      summary.totalInPaise > 0
        ? Math.max(Math.round((summary.totalInPaise * 0.2) / 30), 1000)
        : 5000;
    const isStretch = goalCalc.requiredPerDayPaise > realisticCap * 2;
    tips.push({
      id: 'daily-target',
      label: 'Daily savings target',
      headline: `${formatINR(goalCalc.requiredPerDayPaise, { compactWhole: true })}/day for ${goalCalc.daysLeft} ${goalCalc.daysLeft === 1 ? 'day' : 'days'}`,
      detail: isStretch
        ? `Reaching ${formatINR(goalCalc.remainingPaise, { compactWhole: true })} in ${goalCalc.daysLeft} days is ambitious—extending the target date lowers your daily load.`
        : `Saving ${formatINR(goalCalc.requiredPerDayPaise, { compactWhole: true })} a day keeps "${goalCalc.goal?.title}" on schedule.`,
      tone: isStretch ? 'warning' : 'positive',
    });
  } else if (goalCalc.state === 'due_today') {
    tips.push({
      id: 'daily-target',
      label: 'Daily savings target',
      headline: `${formatINR(goalCalc.remainingPaise, { compactWhole: true })} needed today`,
      detail: `Your goal "${goalCalc.goal?.title}" is due today. Extend the target date if you need more time.`,
      tone: 'warning',
    });
  } else if (goalCalc.state === 'expired') {
    const extendedDaily = Math.ceil(goalCalc.remainingPaise / 14);
    tips.push({
      id: 'daily-target',
      label: 'Daily savings target',
      headline: `Try ${formatINR(extendedDaily, { compactWhole: true })}/day over 14 days`,
      detail: `Your goal is ${formatINR(goalCalc.remainingPaise, { compactWhole: true })} short past its date. Extending by 2 weeks makes it manageable.`,
      tone: 'danger',
    });
  } else {
    const suggestedDaily =
      summary.totalInPaise > 0
        ? Math.max(Math.round((summary.totalInPaise * 0.2) / 30), 1000)
        : 2500;
    tips.push({
      id: 'daily-target',
      label: 'Daily savings target',
      headline: `Start with ${formatINR(suggestedDaily, { compactWhole: true })}/day`,
      detail:
        'Based on your recorded inflow, setting aside roughly 20% daily builds a steady reserve. Set a goal to lock it in.',
      tone: 'neutral',
    });
  }

  // 4. One concrete budgeting suggestion
  if (summary.isNegative) {
    tips.push({
      id: 'budget-suggestion',
      label: 'Budgeting suggestion',
      headline: 'Pause non-essential spends first',
      detail: `Outflows exceed inflows by ${formatINR(Math.abs(summary.balancePaise), { compactWhole: true })}. Hold off on Wants until your next pocket money inflow.`,
      tone: 'danger',
    });
  } else if (
    categoryBreakdown.topCategory &&
    ['Food & Snacks', 'Entertainment', 'Shopping'].includes(
      categoryBreakdown.topCategory.category
    ) &&
    categoryBreakdown.topCategory.percentage >= 30
  ) {
    const top = categoryBreakdown.topCategory;
    const trimPaise = Math.round(top.amountPaise * 0.15);
    tips.push({
      id: 'budget-suggestion',
      label: 'Budgeting suggestion',
      headline: `Trim ${top.category} by 15%`,
      detail: `Cutting 15% from ${top.category} frees up ${formatINR(trimPaise, { compactWhole: true })} directly toward your savings goal.`,
      tone: 'warning',
    });
  } else if (summary.totalInPaise > 0) {
    const savingsRatePct = Math.round(
      (summary.balancePaise / summary.totalInPaise) * 100
    );
    if (savingsRatePct >= 25) {
      tips.push({
        id: 'budget-suggestion',
        label: 'Budgeting suggestion',
        headline: `Strong ${savingsRatePct}% savings rate`,
        detail: `You have retained ${formatINR(summary.balancePaise, { compactWhole: true })} of your ${formatINR(summary.totalInPaise, { compactWhole: true })} Money In—well above the 20% rule of thumb.`,
        tone: 'positive',
      });
    } else {
      const targetSavePaise = Math.round(summary.totalInPaise * 0.2);
      const gapPaise = Math.max(targetSavePaise - summary.balancePaise, 0);
      tips.push({
        id: 'budget-suggestion',
        label: 'Budgeting suggestion',
        headline: 'Aim for the 20% savings benchmark',
        detail: `Try keeping ${formatINR(gapPaise, { compactWhole: true })} more from upcoming outflows to reach a 20% net savings rate.`,
        tone: 'warning',
      });
    }
  } else {
    tips.push({
      id: 'budget-suggestion',
      label: 'Budgeting suggestion',
      headline: 'Log your pocket money inflows',
      detail:
        'Recording every allowance or gift alongside expenses lets Money Coach calculate your real savings rate.',
      tone: 'neutral',
    });
  }

  return tips;
}

export interface PurchaseSimulationResult {
  itemName: string;
  pricePaise: number;
  nowBalancePaise: number;
  afterBalancePaise: number;
  nowGoal: GoalCalculation;
  afterGoal: GoalCalculation;
  deltaDailyPaise: number;
  headline: string;
  explanation: string;
  balanceWarning: string | null;
  tone: 'positive' | 'warning' | 'danger' | 'neutral';
}

export function simulatePurchaseImpact(params: {
  goal: SavingsGoal | null;
  balancePaise: number;
  pricePaise: number;
  todayISO: string;
  itemName?: string;
}): PurchaseSimulationResult {
  const { goal, balancePaise, pricePaise, todayISO } = params;
  const itemName = (params.itemName ?? '').trim();
  const safePricePaise = Math.max(Math.round(pricePaise), 0);
  const afterBalancePaise = balancePaise - safePricePaise;

  const nowGoal = computeGoalStatus(goal, balancePaise, todayISO);
  const afterGoal = computeGoalStatus(goal, afterBalancePaise, todayISO);

  const deltaDailyPaise = Math.max(
    afterGoal.requiredPerDayPaise - nowGoal.requiredPerDayPaise,
    0
  );

  const balanceWarning =
    afterBalancePaise < 0
      ? `Your pocket balance would drop below ₹0 to ${formatINR(afterBalancePaise)}.`
      : null;

  const formattedPrice = formatINR(safePricePaise, { compactWhole: true });
  const itemLabel = itemName ? `"${itemName}" (${formattedPrice})` : `this ${formattedPrice} purchase`;

  if (!goal || nowGoal.state === 'no_goal') {
    if (afterBalancePaise < 0) {
      return {
        itemName,
        pricePaise: safePricePaise,
        nowBalancePaise: balancePaise,
        afterBalancePaise,
        nowGoal,
        afterGoal,
        deltaDailyPaise: 0,
        headline: 'Balance would drop below ₹0',
        explanation: `Buying ${itemLabel} puts your balance at ${formatINR(afterBalancePaise)} (${formatINR(Math.abs(afterBalancePaise), { compactWhole: true })} over what you have). Set a savings goal or wait for your next pocket-money inflow.`,
        balanceWarning,
        tone: 'danger',
      };
    }

    return {
      itemName,
      pricePaise: safePricePaise,
      nowBalancePaise: balancePaise,
      afterBalancePaise,
      nowGoal,
      afterGoal,
      deltaDailyPaise: 0,
      headline: `Leaves ${formatINR(afterBalancePaise, { compactWhole: true })} in your pocket`,
      explanation: `No savings goal is active yet. Buying ${itemLabel} reduces your balance from ${formatINR(balancePaise, { compactWhole: true })} to ${formatINR(afterBalancePaise, { compactWhole: true })}.`,
      balanceWarning,
      tone: 'neutral',
    };
  }

  if (nowGoal.state === 'completed') {
    if (afterGoal.state === 'completed') {
      const cushion = afterBalancePaise - goal.targetPaise;
      return {
        itemName,
        pricePaise: safePricePaise,
        nowBalancePaise: balancePaise,
        afterBalancePaise,
        nowGoal,
        afterGoal,
        deltaDailyPaise: 0,
        headline: 'Your goal stays 100% funded',
        explanation:
          cushion > 0
            ? `Even after buying ${itemLabel}, your balance still covers your goal with ${formatINR(cushion, { compactWhole: true })} cushion remaining.`
            : `After buying ${itemLabel}, your balance matches your goal target exactly with ₹0 extra cushion.`,
        balanceWarning,
        tone: 'positive',
      };
    }

    if (afterGoal.state === 'expired') {
      return {
        itemName,
        pricePaise: safePricePaise,
        nowBalancePaise: balancePaise,
        afterBalancePaise,
        nowGoal,
        afterGoal,
        deltaDailyPaise,
        headline: 'Goal drops below target after past date',
        explanation: `Buying ${itemLabel} un-funds your completed goal and leaves a ${formatINR(afterGoal.remainingPaise, { compactWhole: true })} shortfall after its target date.`,
        balanceWarning,
        tone: 'danger',
      };
    }

    if (afterGoal.state === 'due_today') {
      return {
        itemName,
        pricePaise: safePricePaise,
        nowBalancePaise: balancePaise,
        afterBalancePaise,
        nowGoal,
        afterGoal,
        deltaDailyPaise,
        headline: 'You would miss your goal due today',
        explanation: `This purchase means you would miss your goal date today unless you save ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })} today.`,
        balanceWarning,
        tone: 'danger',
      };
    }

    return {
      itemName,
      pricePaise: safePricePaise,
      nowBalancePaise: balancePaise,
      afterBalancePaise,
      nowGoal,
      afterGoal,
      deltaDailyPaise,
      headline: `This purchase adds ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })} per day to your savings need`,
      explanation: `Buying ${itemLabel} drops your completed goal from 100% to ${Math.round(afterGoal.progressPct)}%, requiring ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })} per day over the remaining ${afterGoal.daysLeft} ${afterGoal.daysLeft === 1 ? 'day' : 'days'}.`,
      balanceWarning,
      tone: afterBalancePaise < 0 ? 'danger' : 'warning',
    };
  }

  if (nowGoal.state === 'expired') {
    return {
      itemName,
      pricePaise: safePricePaise,
      nowBalancePaise: balancePaise,
      afterBalancePaise,
      nowGoal,
      afterGoal,
      deltaDailyPaise,
      headline: 'Shortfall widens past your goal date',
      explanation: `Your goal deadline has already passed. Buying ${itemLabel} widens your shortfall from ${formatINR(nowGoal.remainingPaise, { compactWhole: true })} to ${formatINR(afterGoal.remainingPaise, { compactWhole: true })}.`,
      balanceWarning,
      tone: 'danger',
    };
  }

  if (nowGoal.state === 'due_today') {
    return {
      itemName,
      pricePaise: safePricePaise,
      nowBalancePaise: balancePaise,
      afterBalancePaise,
      nowGoal,
      afterGoal,
      deltaDailyPaise,
      headline: 'This purchase means you would miss your goal date today',
      explanation: `This purchase means you would miss your goal date unless you save ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })} today (up from ${formatINR(nowGoal.requiredPerDayPaise, { compactWhole: true })}).`,
      balanceWarning,
      tone: 'danger',
    };
  }

  // Active goal
  const dayUnit = afterGoal.daysLeft === 1 ? 'day' : 'days';
  if (afterBalancePaise < 0) {
    return {
      itemName,
      pricePaise: safePricePaise,
      nowBalancePaise: balancePaise,
      afterBalancePaise,
      nowGoal,
      afterGoal,
      deltaDailyPaise,
      headline: `Misses target pace unless you save ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })}/day`,
      explanation: `This purchase drops your balance below ₹0 and means you would miss your goal date unless you save ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })} per day over the next ${afterGoal.daysLeft} ${dayUnit}.`,
      balanceWarning,
      tone: 'danger',
    };
  }

  if (deltaDailyPaise > 0) {
    return {
      itemName,
      pricePaise: safePricePaise,
      nowBalancePaise: balancePaise,
      afterBalancePaise,
      nowGoal,
      afterGoal,
      deltaDailyPaise,
      headline: `This purchase adds ${formatINR(deltaDailyPaise, { compactWhole: true })} per day to your savings need`,
      explanation: `Your required daily savings rises from ${formatINR(nowGoal.requiredPerDayPaise, { compactWhole: true })}/day to ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })}/day across your remaining ${afterGoal.daysLeft} ${dayUnit}.`,
      balanceWarning,
      tone: deltaDailyPaise >= 5000 ? 'danger' : 'warning',
    };
  }

  return {
    itemName,
    pricePaise: safePricePaise,
    nowBalancePaise: balancePaise,
    afterBalancePaise,
    nowGoal,
    afterGoal,
    deltaDailyPaise: 0,
    headline: 'Daily savings pace stays unchanged',
    explanation: `Buying ${itemLabel} lowers progress to ${Math.round(afterGoal.progressPct)}%, while keeping your rounded daily requirement at ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })}/day.`,
    balanceWarning,
    tone: 'neutral',
  };
}

export interface MonthlyCategoryBudgetStatus {
  category: ExpenseCategory;
  limitPaise: number;
  spentPaise: number;
  remainingPaise: number;
  overPaise: number;
  percent: number;
  barWidthPct: number;
  tone: 'ok' | 'warning' | 'danger';
  statusLabel: string;
}

export interface MonthlyBudgetsResult {
  monthLabel: string;
  monthPrefix: string;
  items: MonthlyCategoryBudgetStatus[];
}

export function computeMonthlyBudgets(
  transactions: Transaction[],
  budgets: Partial<Record<ExpenseCategory, number>>,
  todayISO: string
): MonthlyBudgetsResult {
  const parts = parseISODateParts(todayISO);
  const monthPrefix = todayISO.slice(0, 7);
  const monthLabel = parts
    ? new Date(parts.year, parts.month - 1, 1).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      })
    : monthPrefix;

  const spentByCategory = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) {
    spentByCategory.set(cat, 0);
  }

  for (const tx of transactions) {
    if (tx.type === 'out' && tx.date.startsWith(monthPrefix)) {
      const cat = tx.category as ExpenseCategory;
      if (spentByCategory.has(cat)) {
        spentByCategory.set(cat, (spentByCategory.get(cat) ?? 0) + tx.amountPaise);
      }
    }
  }

  const items: MonthlyCategoryBudgetStatus[] = [];
  for (const category of EXPENSE_CATEGORIES) {
    const limitPaise = budgets[category];
    if (typeof limitPaise !== 'number' || !Number.isInteger(limitPaise) || limitPaise <= 0) {
      continue;
    }

    const spentPaise = spentByCategory.get(category) ?? 0;
    const rawPct = (spentPaise / limitPaise) * 100;
    const percent = Math.round(rawPct);
    const barWidthPct = Math.min(Math.max(rawPct, 0), 100);

    let tone: MonthlyCategoryBudgetStatus['tone'] = 'ok';
    let statusLabel = 'On track';

    if (spentPaise > limitPaise) {
      tone = 'danger';
      statusLabel = 'Over budget';
    } else if (spentPaise === limitPaise) {
      tone = 'danger';
      statusLabel = 'Limit reached';
    } else if (spentPaise * 100 >= limitPaise * 80) {
      tone = 'warning';
      statusLabel = 'Near limit';
    }

    items.push({
      category,
      limitPaise,
      spentPaise,
      remainingPaise: Math.max(limitPaise - spentPaise, 0),
      overPaise: Math.max(spentPaise - limitPaise, 0),
      percent,
      barWidthPct,
      tone,
      statusLabel,
    });
  }

  return {
    monthLabel,
    monthPrefix,
    items,
  };
}

export interface DecisionScoreFactor {
  id: string;
  label: string;
  detail: string;
  points: number;
  kind: 'answer' | 'data';
}

export interface DecisionDataFact {
  id: string;
  label: string;
  value: string;
}

export interface ShouldIBuyResult {
  itemName: string;
  pricePaise: number;
  balancePaise: number;
  afterBalancePaise: number;
  balanceSharePct: number | null;
  answerScore: number;
  dataAdjustment: number;
  totalScore: number;
  verdict: DecisionVerdictKind;
  verdictLabel: string;
  reasons: string[];
  needShortfallNote: string | null;
  facts: DecisionDataFact[];
  scoreFactors: DecisionScoreFactor[];
  simulation: PurchaseSimulationResult;
}

export function computeShouldIBuyDecision(params: {
  itemName: string;
  pricePaise: number;
  answers: DecisionAnswers;
  transactions: Transaction[];
  goal: SavingsGoal | null;
  budgets: CategoryBudgets;
  todayISO: string;
}): ShouldIBuyResult {
  const { answers, transactions, goal, budgets, todayISO } = params;
  const itemName = params.itemName.trim();
  const safePricePaise = Math.max(Math.round(params.pricePaise), 1);

  const summary = computeSummary(transactions);
  const balancePaise = summary.balancePaise;
  const weeklyInsight = computeWeeklyInsight(transactions, todayISO);
  const simulation = simulatePurchaseImpact({
    goal,
    balancePaise,
    pricePaise: safePricePaise,
    todayISO,
    itemName,
  });
  const monthlyBudgets = computeMonthlyBudgets(transactions, budgets, todayISO);

  // 1. Score from the 4 deterministic questions
  const needPoints =
    answers.needOrWant === 'need' ? 2 : answers.needOrWant === 'want' ? -1 : 0;
  const usagePoints =
    answers.usageFreq === 'daily'
      ? 2
      : answers.usageFreq === 'weekly'
        ? 1
        : -1;
  const waitPoints = answers.canWait7Days === 'yes' ? -1 : 1;
  const similarPoints = answers.ownsSimilar === 'yes' ? -1 : 1;

  const answerScore = needPoints + usagePoints + waitPoints + similarPoints;

  // 2. Real data facts
  const facts: DecisionDataFact[] = [];

  const balanceSharePct =
    balancePaise > 0 ? (safePricePaise / balancePaise) * 100 : null;
  const isAboveHalfBalance =
    balancePaise > 0 && safePricePaise * 2 > balancePaise;
  const leavesNegativeBalance = simulation.afterBalancePaise < 0;

  if (balancePaise <= 0) {
    facts.push({
      id: 'balance-share',
      label: 'Share of current balance',
      value: `Your balance isn't enough right now (${formatINR(balancePaise)} available).`,
    });
  } else if (balanceSharePct !== null) {
    const pctText =
      balanceSharePct < 1 ? 'under 1%' : `${Math.round(balanceSharePct)}%`;
    facts.push({
      id: 'balance-share',
      label: 'Share of current balance',
      value: `${pctText} of your ${formatINR(balancePaise, { compactWhole: true })} balance.`,
    });
  }

  // Fact B: Price vs last 7 days spending (skip if last7Paise <= 0)
  if (weeklyInsight.last7Paise > 0) {
    const avgDailySpend = weeklyInsight.last7Paise / 7;
    const eqDays = safePricePaise / avgDailySpend;
    let daysText: string;
    if (eqDays < 0.5) {
      daysText = 'less than half a day';
    } else if (Math.round(eqDays) === 1) {
      daysText = 'about 1 day';
    } else if (eqDays < 10) {
      daysText = `${eqDays.toFixed(1)} days`;
    } else {
      daysText = `${Math.round(eqDays)} days`;
    }
    facts.push({
      id: 'weekly-spend',
      label: 'Compared to recent spending',
      value: `Equal to ${daysText} of your usual spending (${formatINR(weeklyInsight.last7Paise, { compactWhole: true })} in the last 7 days).`,
    });
  }

  // Fact C: Savings goal impact & reachability
  const nowGoal = simulation.nowGoal;
  const afterGoal = simulation.afterGoal;
  const dailyCapacityPaise =
    summary.totalInPaise > 0
      ? Math.max(Math.round(summary.totalInPaise / 30), 10000)
      : 10000;

  let pushesGoalOutOfReach = false;
  if (nowGoal.state === 'no_goal') {
    pushesGoalOutOfReach = false;
    facts.push({
      id: 'goal-impact',
      label: 'Savings goal effect',
      value: `No savings goal set yet. Balance after purchase would be ${formatINR(simulation.afterBalancePaise)}.`,
    });
  } else if (nowGoal.state === 'completed') {
    if (afterGoal.state === 'completed') {
      pushesGoalOutOfReach = false;
      facts.push({
        id: 'goal-impact',
        label: 'Savings goal effect',
        value: `Goal stays 100% funded; remaining balance after purchase is ${formatINR(simulation.afterBalancePaise)}.`,
      });
    } else {
      pushesGoalOutOfReach =
        afterGoal.state === 'expired' ||
        afterGoal.state === 'due_today' ||
        afterGoal.requiredPerDayPaise > dailyCapacityPaise;
      facts.push({
        id: 'goal-impact',
        label: 'Savings goal effect',
        value:
          afterGoal.state === 'expired' || afterGoal.state === 'due_today'
            ? `Drops your completed goal below target (${Math.round(afterGoal.progressPct)}%), making the deadline hard to meet.`
            : `Drops goal from 100% to ${Math.round(afterGoal.progressPct)}% and requires ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })}/day.`,
      });
    }
  } else if (nowGoal.state === 'expired') {
    pushesGoalOutOfReach = true;
    facts.push({
      id: 'goal-impact',
      label: 'Savings goal effect',
      value: `Your goal date has already passed; shortfall widens from ${formatINR(nowGoal.remainingPaise, { compactWhole: true })} to ${formatINR(afterGoal.remainingPaise, { compactWhole: true })}.`,
    });
  } else if (nowGoal.state === 'due_today') {
    pushesGoalOutOfReach = afterGoal.remainingPaise > nowGoal.remainingPaise;
    facts.push({
      id: 'goal-impact',
      label: 'Savings goal effect',
      value: `Goal is due today — required amount today rises from ${formatINR(nowGoal.requiredPerDayPaise, { compactWhole: true })} to ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })}.`,
    });
  } else {
    // Active goal
    pushesGoalOutOfReach =
      (afterGoal.requiredPerDayPaise > dailyCapacityPaise &&
        afterGoal.requiredPerDayPaise > nowGoal.requiredPerDayPaise) ||
      (leavesNegativeBalance && afterGoal.daysLeft <= 14);

    facts.push({
      id: 'goal-impact',
      label: 'Savings goal effect',
      value: `Balance moves to ${formatINR(simulation.afterBalancePaise)}, progress drops from ${Math.round(nowGoal.progressPct)}% to ${Math.round(afterGoal.progressPct)}%, and daily savings need changes from ${formatINR(nowGoal.requiredPerDayPaise, { compactWhole: true })} to ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })}/day (${pushesGoalOutOfReach ? 'pushes goal date out of reach' : 'goal date still looks reachable'}).`,
    });
  }

  // Fact D: Current calendar month Spending in Shopping / Entertainment
  const monthPrefix = todayISO.slice(0, 7);
  let monthTotalOutPaise = 0;
  let monthShoppingPaise = 0;
  let monthEntertainmentPaise = 0;
  for (const tx of transactions) {
    if (tx.type === 'out' && tx.date.startsWith(monthPrefix)) {
      monthTotalOutPaise += tx.amountPaise;
      if (tx.category === 'Shopping') monthShoppingPaise += tx.amountPaise;
      if (tx.category === 'Entertainment') {
        monthEntertainmentPaise += tx.amountPaise;
      }
    }
  }

  const shoppingBudget = monthlyBudgets.items.find(
    (b) => b.category === 'Shopping'
  );
  const entertainmentBudget = monthlyBudgets.items.find(
    (b) => b.category === 'Entertainment'
  );

  if (shoppingBudget && shoppingBudget.percent >= 80) {
    facts.push({
      id: 'category-month',
      label: 'This month in Shopping',
      value: `You have already used ${shoppingBudget.percent}% of your Shopping budget (${formatINR(shoppingBudget.spentPaise, { compactWhole: true })} of ${formatINR(shoppingBudget.limitPaise, { compactWhole: true })}).`,
    });
  } else if (entertainmentBudget && entertainmentBudget.percent >= 80) {
    facts.push({
      id: 'category-month',
      label: 'This month in Entertainment',
      value: `You have already used ${entertainmentBudget.percent}% of your Entertainment budget (${formatINR(entertainmentBudget.spentPaise, { compactWhole: true })} of ${formatINR(entertainmentBudget.limitPaise, { compactWhole: true })}).`,
    });
  } else if (
    monthTotalOutPaise > 0 &&
    monthShoppingPaise + monthEntertainmentPaise > 0
  ) {
    const combinedPaise = monthShoppingPaise + monthEntertainmentPaise;
    const sharePct = Math.round((combinedPaise / monthTotalOutPaise) * 100);
    facts.push({
      id: 'category-month',
      label: 'Shopping & Entertainment this month',
      value:
        sharePct >= 35
          ? `Already ${sharePct}% of this month's spending (${formatINR(combinedPaise, { compactWhole: true })}) went to Shopping & Entertainment.`
          : `${formatINR(combinedPaise, { compactWhole: true })} spent on Shopping & Entertainment this month (${sharePct}% of monthly spending).`,
    });
  }

  // 3. Data adjustments for deterministic scoring
  const halfBalanceAdj = isAboveHalfBalance ? -2 : 0;
  const goalReachAdj = pushesGoalOutOfReach ? -2 : 0;
  const negativeBalanceAdj = leavesNegativeBalance ? -3 : 0;

  const dataAdjustment = halfBalanceAdj + goalReachAdj + negativeBalanceAdj;
  const totalScore = answerScore + dataAdjustment;

  const verdict: DecisionVerdictKind =
    totalScore >= 3
      ? 'go_ahead'
      : totalScore >= 0
        ? 'wait_7_days'
        : 'probably_skip';

  const verdictLabel =
    verdict === 'go_ahead'
      ? 'Go ahead'
      : verdict === 'wait_7_days'
        ? 'Wait 7 days'
        : 'Probably skip';

  // 4. Score breakdown for "How I decided"
  const scoreFactors: DecisionScoreFactor[] = [
    {
      id: 'need-want',
      label: 'Need vs Want',
      detail:
        answers.needOrWant === 'need'
          ? 'Marked as a Need'
          : answers.needOrWant === 'want'
            ? 'Marked as a Want'
            : 'Marked as Not sure',
      points: needPoints,
      kind: 'answer',
    },
    {
      id: 'usage',
      label: 'Expected usage',
      detail:
        answers.usageFreq === 'daily'
          ? 'Daily use'
          : answers.usageFreq === 'weekly'
            ? 'Weekly use'
            : 'Rare use',
      points: usagePoints,
      kind: 'answer',
    },
    {
      id: 'wait',
      label: '7-day wait test',
      detail:
        answers.canWait7Days === 'yes'
          ? 'Can wait 7 days'
          : 'Needed right away',
      points: waitPoints,
      kind: 'answer',
    },
    {
      id: 'similar',
      label: 'Already own similar',
      detail:
        answers.ownsSimilar === 'yes'
          ? 'Already own something similar'
          : 'Nothing similar owned',
      points: similarPoints,
      kind: 'answer',
    },
    {
      id: 'half-balance',
      label: 'Price vs 50% of balance',
      detail: isAboveHalfBalance
        ? `Price (${formatINR(safePricePaise, { compactWhole: true })}) is over half of your ${formatINR(balancePaise, { compactWhole: true })} balance`
        : balancePaise <= 0
          ? 'Percentage skipped (balance is not positive)'
          : 'Under 50% of current balance',
      points: halfBalanceAdj,
      kind: 'data',
    },
    {
      id: 'goal-reach',
      label: 'Goal deadline impact',
      detail:
        nowGoal.state === 'no_goal'
          ? 'No active savings goal affected'
          : pushesGoalOutOfReach
            ? 'Pushes goal target date out of reach'
            : 'Goal target stays on track',
      points: goalReachAdj,
      kind: 'data',
    },
    {
      id: 'negative-balance',
      label: 'Post-purchase balance',
      detail: leavesNegativeBalance
        ? `Balance would drop negative (${formatINR(simulation.afterBalancePaise)})`
        : `Balance remains non-negative (${formatINR(simulation.afterBalancePaise)})`,
      points: negativeBalanceAdj,
      kind: 'data',
    },
  ];

  // 5. Build 2-4 concise plain-language reasons tied to user's answers & real numbers
  const reasons: string[] = [];

  if (balanceSharePct !== null && nowGoal.state === 'active') {
    const roundedPct =
      balanceSharePct < 1 ? 'under 1%' : `${Math.round(balanceSharePct)}%`;
    reasons.push(
      `This price is ${roundedPct} of your balance and changes your daily saving need from ${formatINR(nowGoal.requiredPerDayPaise, { compactWhole: true })} to ${formatINR(afterGoal.requiredPerDayPaise, { compactWhole: true })}.`
    );
  } else if (balanceSharePct !== null) {
    const roundedPct =
      balanceSharePct < 1 ? 'under 1%' : `${Math.round(balanceSharePct)}%`;
    reasons.push(
      `This price takes ${roundedPct} of your current ${formatINR(balancePaise, { compactWhole: true })} balance, leaving ${formatINR(simulation.afterBalancePaise)}.`
    );
  } else {
    reasons.push(
      `Your current balance (${formatINR(balancePaise)}) cannot cover ${formatINR(safePricePaise, { compactWhole: true })} right now and would drop to ${formatINR(simulation.afterBalancePaise)}.`
    );
  }

  if (answers.needOrWant === 'need') {
    reasons.push(
      answers.usageFreq === 'daily'
        ? 'You marked this as a genuine need that you will use daily.'
        : `You marked this as a need with ${answers.usageFreq} use.`
    );
  } else if (answers.needOrWant === 'want') {
    reasons.push(
      answers.canWait7Days === 'yes'
        ? 'You marked this as a want and confirmed it can wait 7 days.'
        : `You marked this as a want for ${answers.usageFreq} use.`
    );
  } else {
    reasons.push(
      `You are unsure whether it is a need or want, and plan to use it ${answers.usageFreq}.`
    );
  }

  if (answers.ownsSimilar === 'yes') {
    reasons.push(
      'You already own something similar, which lowers the value of buying another one.'
    );
  } else if (pushesGoalOutOfReach && nowGoal.goal) {
    reasons.push(
      `Spending ${formatINR(safePricePaise, { compactWhole: true })} would put "${nowGoal.goal.title}" out of reach for its target date.`
    );
  }

  if (
    reasons.length < 3 &&
    weeklyInsight.last7Paise > 0
  ) {
    const eqDays = safePricePaise / (weeklyInsight.last7Paise / 7);
    const daysWord =
      eqDays < 0.5
        ? 'under half a day'
        : Math.round(eqDays) === 1
          ? 'about 1 day'
          : `${eqDays < 10 ? eqDays.toFixed(1) : Math.round(eqDays)} days`;
    reasons.push(
      `It equals ${daysWord} of your recent spending pace (${formatINR(weeklyInsight.last7Paise, { compactWhole: true })} over the last 7 days).`
    );
  }

  const needShortfallNote =
    answers.needOrWant === 'need' &&
    (balancePaise <= 0 || leavesNegativeBalance)
      ? `Since this is a genuine need and your balance (${formatINR(balancePaise)}) cannot cover ${formatINR(safePricePaise, { compactWhole: true })} right now, consider waiting for your next pocket-money inflow, talking with family if it is essential, or choosing a smaller/budget-friendly option.`
      : null;

  return {
    itemName,
    pricePaise: safePricePaise,
    balancePaise,
    afterBalancePaise: simulation.afterBalancePaise,
    balanceSharePct,
    answerScore,
    dataAdjustment,
    totalScore,
    verdict,
    verdictLabel,
    reasons: reasons.slice(0, 4),
    needShortfallNote,
    facts,
    scoreFactors,
    simulation,
  };
}

