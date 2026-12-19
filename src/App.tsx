import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  GraduationCap,
  LayoutDashboard,
  ListOrdered,
  Plus,
  RotateCcw,
  Settings,
  Target,
  Undo2,
  X,
} from 'lucide-react';
import {
  addDaysISO,
  computeCategoryBreakdown,
  computeDynamicAlerts,
  computeGoalStatus,
  computeMoneyCoachTips,
  computeMonthlyBudgets,
  computeSummary,
  computeWeeklyInsight,
  computeWeeklySpendingBars,
  getLocalTodayISO,
  sortTransactionsNewestFirst,
} from './calc';
import { ConfirmModal } from './components/ConfirmModal';
import { IntroMode, IntroScreen } from './components/IntroScreen';
import { Modal } from './components/Modal';
import { MoneySchoolView } from './components/MoneySchoolView';
import { OverviewView } from './components/OverviewView';
import { SavingsGoalsView } from './components/SavingsGoalsView';
import { SettingsView } from './components/SettingsView';
import { TransactionForm } from './components/TransactionForm';
import { TransactionsView } from './components/TransactionsView';
import { buildDemoGoal, buildDemoTransactions } from './demoData';
import {
  buildBackupPayload,
  loadInitialState,
  readIntroSeen,
  saveBudgets,
  saveGoal,
  saveMeta,
  saveTransactions,
  saveWishlist,
  writeIntroSeen,
} from './storage';
import {
  AppMeta,
  AppTab,
  CategoryBudgets,
  MoneyWiseBackup,
  SavingsGoal,
  Transaction,
  TransactionCategory,
  TransactionPrefill,
  TransactionType,
  WishlistItem,
} from './types';

type ConfirmState =
  | { kind: 'none' }
  | { kind: 'delete_tx'; tx: Transaction }
  | { kind: 'clear_goal' }
  | { kind: 'start_empty' }
  | { kind: 'reload_demo' }
  | { kind: 'clear_all' }
  | { kind: 'import_backup'; backup: MoneyWiseBackup };

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  shortLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    Icon: LayoutDashboard,
  },
  {
    id: 'transactions',
    label: 'Transactions',
    shortLabel: 'History',
    Icon: ListOrdered,
  },
  { id: 'goals', label: 'Savings Goals', shortLabel: 'Goals', Icon: Target },
  {
    id: 'school',
    label: 'Money School',
    shortLabel: 'School',
    Icon: GraduationCap,
  },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', Icon: Settings },
];

export default function App() {
  const [initial] = useState(() => loadInitialState());
  const [transactions, setTransactions] = useState<Transaction[]>(
    initial.transactions
  );
  const [goal, setGoal] = useState<SavingsGoal | null>(initial.goal);
  const [budgets, setBudgets] = useState<CategoryBudgets>(initial.budgets);
  const [wishlist, setWishlist] = useState<WishlistItem[]>(initial.wishlist);
  const [meta, setMeta] = useState<AppMeta>(initial.meta);
  const [introMode, setIntroMode] = useState<IntroMode | null>(() =>
    readIntroSeen() || initial.meta.hasSeenIntro ? 'returning' : 'full'
  );
  const [introRunId, setIntroRunId] = useState(1);
  const [isDashboardReady, setIsDashboardReady] = useState(false);
  const [dashboardRevealed, setDashboardRevealed] = useState(false);
  const [revealKey, setRevealKey] = useState(0);
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddPrefill, setQuickAddPrefill] =
    useState<TransactionPrefill | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>({ kind: 'none' });
  const [focusExtendSignal, setFocusExtendSignal] = useState(0);
  const [focusSimulatorSignal, setFocusSimulatorSignal] = useState(0);
  const [focusDecisionSignal, setFocusDecisionSignal] = useState(0);
  const [undoToastTx, setUndoToastTx] = useState<Transaction | null>(null);

  const mainRef = useRef<HTMLElement>(null);
  const revealTriggeredRunRef = useRef<number>(0);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIsDashboardReady(true);
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const todayISO = getLocalTodayISO();

  const sortedTransactions = useMemo(
    () => sortTransactionsNewestFirst(transactions),
    [transactions]
  );

  const summary = useMemo(
    () => computeSummary(sortedTransactions),
    [sortedTransactions]
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(sortedTransactions),
    [sortedTransactions]
  );

  const weeklyBars = useMemo(
    () => computeWeeklySpendingBars(sortedTransactions, todayISO, 5),
    [sortedTransactions, todayISO]
  );

  const weeklyInsight = useMemo(
    () => computeWeeklyInsight(sortedTransactions, todayISO),
    [sortedTransactions, todayISO]
  );

  const goalCalc = useMemo(
    () => computeGoalStatus(goal, summary.balancePaise, todayISO),
    [goal, summary.balancePaise, todayISO]
  );

  const alerts = useMemo(
    () => computeDynamicAlerts(goalCalc, categoryBreakdown),
    [goalCalc, categoryBreakdown]
  );

  const coachTips = useMemo(
    () =>
      computeMoneyCoachTips({
        summary,
        categoryBreakdown,
        weeklyInsight,
        goalCalc,
      }),
    [summary, categoryBreakdown, weeklyInsight, goalCalc]
  );

  const monthlyBudgets = useMemo(
    () => computeMonthlyBudgets(sortedTransactions, budgets, todayISO),
    [sortedTransactions, budgets, todayISO]
  );

  const handleRevealStart = useCallback(() => {
    setDashboardRevealed(true);
    if (revealTriggeredRunRef.current !== introRunId) {
      revealTriggeredRunRef.current = introRunId;
      setRevealKey((k) => k + 1);
    }
  }, [introRunId]);

  const handleIntroComplete = useCallback(() => {
    setIntroMode(null);
    setDashboardRevealed(true);
    writeIntroSeen(true);
    setMeta((prev) => {
      if (prev.hasSeenIntro) return prev;
      const next = { ...prev, hasSeenIntro: true };
      saveMeta(next);
      return next;
    });
    window.requestAnimationFrame(() => {
      mainRef.current?.focus();
    });
  }, []);

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0 });
    setDashboardRevealed(false);
    setIntroRunId((n) => n + 1);
    setIntroMode('full');
  }, []);

  const handleAddTransaction = (data: {
    date: string;
    type: TransactionType;
    category: TransactionCategory;
    amountPaise: number;
    note: string;
  }) => {
    const newTx: Transaction = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: data.date,
      type: data.type,
      category: data.category,
      amountPaise: data.amountPaise,
      note: data.note,
      createdAt: Date.now(),
    };
    const next = [newTx, ...transactions];
    setTransactions(next);
    saveTransactions(next);
  };

  const handleUpdateTransaction = (
    id: string,
    data: {
      date: string;
      type: TransactionType;
      category: TransactionCategory;
      amountPaise: number;
      note: string;
    }
  ) => {
    const next = transactions.map((tx) =>
      tx.id === id
        ? {
            ...tx,
            date: data.date,
            type: data.type,
            category: data.category,
            amountPaise: data.amountPaise,
            note: data.note,
          }
        : tx
    );
    setTransactions(next);
    saveTransactions(next);
  };

  const clearUndoToast = useCallback(() => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoToastTx(null);
  }, []);

  const handleDeleteTransaction = (id: string) => {
    const deleted = transactions.find((tx) => tx.id === id) ?? null;
    const next = transactions.filter((tx) => tx.id !== id);
    setTransactions(next);
    saveTransactions(next);

    if (deleted) {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
      setUndoToastTx(deleted);
      undoTimerRef.current = window.setTimeout(() => {
        setUndoToastTx(null);
        undoTimerRef.current = null;
      }, 6000);
    }
  };

  const handleUndoDelete = () => {
    if (!undoToastTx) return;
    const restored = undoToastTx;
    clearUndoToast();
    const next = transactions.some((tx) => tx.id === restored.id)
      ? transactions
      : [restored, ...transactions];
    setTransactions(next);
    saveTransactions(next);
  };

  const handleSaveGoal = (nextGoal: SavingsGoal) => {
    setGoal(nextGoal);
    saveGoal(nextGoal);
  };

  const handleSaveBudgets = (nextBudgets: CategoryBudgets) => {
    setBudgets(nextBudgets);
    saveBudgets(nextBudgets);
  };

  const handleAddWishlistItem = (item: {
    itemName: string;
    pricePaise: number;
  }) => {
    const savedDate = getLocalTodayISO();
    const newItem: WishlistItem = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `wish-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      itemName: item.itemName.trim() || 'Planned purchase',
      pricePaise: item.pricePaise,
      savedDate,
      reconsiderDate: addDaysISO(savedDate, 7),
      createdAt: Date.now(),
    };
    setWishlist((prev) => {
      const next = [newItem, ...prev];
      saveWishlist(next);
      return next;
    });
  };

  const handleRemoveWishlistItem = (id: string) => {
    setWishlist((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveWishlist(next);
      return next;
    });
  };

  const handleStartEmpty = () => {
    clearUndoToast();
    const nextMeta: AppMeta = {
      hasSeenIntro: true,
      isDemoData: false,
      initialized: true,
    };
    setTransactions([]);
    setGoal(null);
    setBudgets({});
    setMeta(nextMeta);
    saveTransactions([]);
    saveGoal(null);
    saveBudgets({});
    saveMeta(nextMeta);
  };

  const handleClearAll = () => {
    clearUndoToast();
    const nextMeta: AppMeta = {
      hasSeenIntro: true,
      isDemoData: false,
      initialized: true,
    };
    setTransactions([]);
    setGoal(null);
    setBudgets({});
    setWishlist([]);
    setMeta(nextMeta);
    saveTransactions([]);
    saveGoal(null);
    saveBudgets({});
    saveWishlist([]);
    saveMeta(nextMeta);
  };

  const handleReloadDemo = () => {
    clearUndoToast();
    const currentToday = getLocalTodayISO();
    const demoTx = buildDemoTransactions(currentToday);
    const demoGoal = buildDemoGoal(currentToday);
    const nextMeta: AppMeta = {
      hasSeenIntro: true,
      isDemoData: true,
      initialized: true,
    };
    setTransactions(demoTx);
    setGoal(demoGoal);
    setMeta(nextMeta);
    saveTransactions(demoTx);
    saveGoal(demoGoal);
    saveMeta(nextMeta);
  };

  const handleExportBackup = () => {
    const payload = buildBackupPayload(sortedTransactions, goal, budgets);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `moneywise-backup-${getLocalTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleConfirmImportBackup = (backup: MoneyWiseBackup) => {
    clearUndoToast();
    const nextMeta: AppMeta = {
      hasSeenIntro: true,
      isDemoData: false,
      initialized: true,
    };
    setTransactions(backup.transactions);
    setGoal(backup.goal);
    setBudgets(backup.budgets);
    setMeta(nextMeta);
    saveTransactions(backup.transactions);
    saveGoal(backup.goal);
    saveBudgets(backup.budgets);
    saveMeta(nextMeta);
  };

  const handleExtendGoalFromOverview = () => {
    setActiveTab('goals');
    setFocusExtendSignal((c) => c + 1);
  };

  const handleOpenSimulatorFromOverview = () => {
    setActiveTab('goals');
    setFocusSimulatorSignal((c) => c + 1);
  };

  const handleOpenDecisionHelperFromOverview = () => {
    setActiveTab('goals');
    setFocusDecisionSignal((c) => c + 1);
  };

  const openQuickAdd = (prefill: TransactionPrefill | null = null) => {
    setQuickAddPrefill(prefill);
    setQuickAddOpen(true);
  };

  const pageHeading: Record<AppTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview',
      subtitle: 'Live pocket-money balance, alerts, and spending breakdown',
    },
    transactions: {
      title: 'Transactions',
      subtitle: 'Log pocket money or expenses and filter your ledger',
    },
    goals: {
      title: 'Savings Goals',
      subtitle: 'Choose a goal category, track daily pace, and hit milestones',
    },
    school: {
      title: 'Money School',
      subtitle: 'Interactive lessons with student ₹ examples and a 5-question quiz',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Manage local browser storage and demo data',
    },
  };

  const shellVisible = introMode === null || dashboardRevealed;

  return (
    <>
      <div
        className={`ctrl-page-bg min-h-screen text-[var(--white)] transition-opacity duration-500 ${
          shellVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={introMode !== null && !dashboardRevealed}
      >
        <div aria-hidden="true" className="ctrl-ambient-layer" />

        {/* Desktop Sidebar (Midnight elevated surface, warm white text, lime active indicator with glow) */}
        <aside
          aria-label="Primary navigation"
          className="ctrl-sidebar fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-[var(--border)] px-5 py-6 text-[var(--white)] lg:flex"
        >
          <div className="space-y-8">
            <div>
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--lime)] shadow-[var(--glow-lime)]"
                />
                <span
                  data-brand-target
                  className={`inline-block font-sans text-[1.55rem] leading-none font-black tracking-tight text-[var(--white)] whitespace-nowrap ${
                    introMode !== null ? 'invisible' : 'visible'
                  }`}
                >
                  MoneyWise
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[var(--muted)]">
                Make Every Rupee Count
              </p>
            </div>

          <button
            type="button"
            onClick={() => openQuickAdd(null)}
            className="btn-primary-ctrl flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-extrabold whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Transaction</span>
          </button>

          <nav className="space-y-1.5" aria-label="Workspace tabs">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'ctrl-active-glow bg-[var(--lime)] text-[var(--bg)] font-bold'
                      : 'text-[var(--white)]/80 hover:bg-[var(--surface-2)] hover:text-[var(--white)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-[var(--bg)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[var(--border)] pt-4 text-xs text-[var(--muted)]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--mint)]">
            Classes 9–12 Edition
          </p>
          <p className="mt-1 leading-relaxed">
            Offline-ready browser ledger. Zero accounts required.
          </p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="relative z-10 flex min-h-screen flex-col pb-24 lg:pl-64 lg:pb-10">
        {/* Mobile Non-Sticky Compact Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 text-[var(--white)] lg:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-[var(--lime)] shadow-[var(--glow-lime)]"
            />
            <span
              data-brand-target
              className={`inline-block font-sans text-xl leading-none font-black tracking-tight text-[var(--white)] whitespace-nowrap ${
                introMode !== null ? 'invisible' : 'visible'
              }`}
            >
              MoneyWise
            </span>
          </div>
          <button
            type="button"
            onClick={() => openQuickAdd(null)}
            className="btn-primary-ctrl inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Entry</span>
          </button>
        </header>

        <main
          ref={mainRef}
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          {/* Storage Warning if localStorage blocked or recovered */}
          {(!initial.storageAvailable || initial.recoveredFromError) && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-[var(--coral)]/45 bg-[var(--surface-tint-coral)] px-4 py-3 text-xs font-medium text-[var(--white)]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--coral)]"
                aria-hidden="true"
              />
              <span>
                {!initial.storageAvailable
                  ? 'Browser local storage is unavailable. Changes apply for this session only.'
                  : 'Some corrupted local storage entries were safely skipped.'}
              </span>
            </div>
          )}

          {/* Demo Data Banner (Amber-tinted dark strip) */}
          {meta.isDemoData && (
            <div className="mb-6 flex flex-col justify-between gap-3 rounded-lg border border-[var(--amber)]/45 bg-[var(--surface-tint-amber)] px-4 py-3.5 text-[var(--white)] shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:px-5">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
                  DEMO DATA – fictional
                </p>
                <p className="mt-0.5 text-xs text-[var(--white)]/85">
                  Exploring with 5 weeks of sample student entries. Switch to a
                  blank ledger whenever you are ready.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmState({ kind: 'start_empty' })}
                  className="btn-primary-ctrl min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
                >
                  Start with empty tracker
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmState({ kind: 'reload_demo' })}
                  className="btn-secondary-ctrl inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reload demo</span>
                </button>
              </div>
            </div>
          )}

          {/* Page Title */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div>
              <h1
                className="font-sans font-black leading-none tracking-tight text-[var(--white)]"
                style={{ fontSize: 'clamp(1.85rem, 4.5vw, 2.75rem)' }}
              >
                {pageHeading[activeTab].title}
              </h1>
              <p className="mt-1.5 text-xs text-[var(--muted)] sm:text-sm">
                {pageHeading[activeTab].subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openQuickAdd(null)}
              className="btn-secondary-ctrl hidden min-h-[44px] items-center gap-2 rounded-lg bg-[var(--surface)] px-4 py-2 text-xs font-bold lg:inline-flex whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Quick Add</span>
            </button>
          </div>

          {/* Active Screen */}
          {activeTab === 'overview' && (
            <OverviewView
              key={revealKey}
              summary={summary}
              goalCalc={goalCalc}
              categoryBreakdown={categoryBreakdown}
              weeklyBars={weeklyBars}
              weeklyInsight={weeklyInsight}
              alerts={alerts}
              coachTips={coachTips}
              monthlyBudgets={monthlyBudgets}
              recentTransactions={sortedTransactions.slice(0, 5)}
              onNavigate={setActiveTab}
              onQuickAdd={() => openQuickAdd(null)}
              onExtendGoal={handleExtendGoalFromOverview}
              onOpenSimulator={handleOpenSimulatorFromOverview}
              onOpenDecisionHelper={handleOpenDecisionHelperFromOverview}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsView
              transactions={sortedTransactions}
              onAdd={handleAddTransaction}
              onUpdate={handleUpdateTransaction}
              onRequestDelete={(tx) => setConfirmState({ kind: 'delete_tx', tx })}
            />
          )}

          {activeTab === 'goals' && (
            <SavingsGoalsView
              goalCalc={goalCalc}
              balancePaise={summary.balancePaise}
              transactions={sortedTransactions}
              budgets={budgets}
              wishlist={wishlist}
              focusExtendSignal={focusExtendSignal}
              focusSimulatorSignal={focusSimulatorSignal}
              focusDecisionSignal={focusDecisionSignal}
              onSaveGoal={handleSaveGoal}
              onRequestClearGoal={() => setConfirmState({ kind: 'clear_goal' })}
              onRecordAsExpense={(prefill) => openQuickAdd(prefill)}
              onAddWishlistItem={handleAddWishlistItem}
              onRemoveWishlistItem={handleRemoveWishlistItem}
            />
          )}

          {activeTab === 'school' && <MoneySchoolView />}

          {activeTab === 'settings' && (
            <SettingsView
              meta={meta}
              transactionCount={transactions.length}
              hasGoal={Boolean(goal)}
              budgets={budgets}
              storageAvailable={initial.storageAvailable}
              onSaveBudgets={handleSaveBudgets}
              onExportBackup={handleExportBackup}
              onRequestImportBackup={(backup) =>
                setConfirmState({ kind: 'import_backup', backup })
              }
              onRequestStartEmpty={() => setConfirmState({ kind: 'start_empty' })}
              onRequestReloadDemo={() => setConfirmState({ kind: 'reload_demo' })}
              onRequestClearAll={() => setConfirmState({ kind: 'clear_all' })}
              onReplayIntro={handleReplayIntro}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (Elevated midnight surface, glowing lime active indicator) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 border-t border-[var(--border)] bg-[var(--surface)]/95 text-[var(--white)] backdrop-blur-sm lg:hidden"
      >
        {NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-0.5 transition-colors ${
                active
                  ? 'bg-[var(--surface-tint-lime)] text-[var(--lime)]'
                  : 'text-[var(--muted)] hover:text-[var(--white)]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-2 left-2 h-0.5 rounded-full bg-[var(--lime)] shadow-[var(--glow-lime)]"
                />
              )}
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                {shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Global Quick-Add Modal */}
      <Modal
        open={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setQuickAddPrefill(null);
        }}
        title="Quick Add Transaction"
        subtitle="Log Money In or Money Out from anywhere."
      >
        <TransactionForm
          prefill={quickAddPrefill}
          onSubmit={(data) => {
            handleAddTransaction(data);
            setQuickAddOpen(false);
            setQuickAddPrefill(null);
          }}
          onCancel={() => {
            setQuickAddOpen(false);
            setQuickAddPrefill(null);
          }}
        />
      </Modal>

      {/* Custom Accessible Confirm Modals */}
      <ConfirmModal
        open={confirmState.kind === 'delete_tx'}
        onClose={() => setConfirmState({ kind: 'none' })}
        onConfirm={() => {
          if (confirmState.kind === 'delete_tx') {
            handleDeleteTransaction(confirmState.tx.id);
          }
        }}
        title="Delete Transaction?"
        description={
          confirmState.kind === 'delete_tx'
            ? `Remove this ${confirmState.tx.category} entry (${confirmState.tx.note || 'no note'})? Your balance and charts will update immediately.`
            : ''
        }
        confirmLabel="Delete entry"
        tone="danger"
      />

      <ConfirmModal
        open={confirmState.kind === 'clear_goal'}
        onClose={() => setConfirmState({ kind: 'none' })}
        onConfirm={() => {
          setGoal(null);
          saveGoal(null);
        }}
        title="Remove Savings Goal?"
        description="This removes your current savings target and daily pace alert. Your transaction history will remain untouched."
        confirmLabel="Remove goal"
        tone="warning"
      />

      <ConfirmModal
        open={confirmState.kind === 'start_empty'}
        onClose={() => setConfirmState({ kind: 'none' })}
        onConfirm={handleStartEmpty}
        title="Start with Empty Tracker?"
        description="This will clear the fictional demo transactions and sample goal so you can begin recording your own real pocket money."
        confirmLabel="Start empty"
        tone="accent"
      />

      <ConfirmModal
        open={confirmState.kind === 'reload_demo'}
        onClose={() => setConfirmState({ kind: 'none' })}
        onConfirm={handleReloadDemo}
        title="Reload Demo Data?"
        description="This replaces your current transactions and goal with 5 weeks of fictional demo data relative to today."
        confirmLabel="Reload demo data"
        tone="warning"
      />

      <ConfirmModal
        open={confirmState.kind === 'clear_all'}
        onClose={() => setConfirmState({ kind: 'none' })}
        onConfirm={handleClearAll}
        title="Clear All Data?"
        description="This permanently removes all transactions, monthly category budgets, your wishlist, and your savings goal from browser storage. This action cannot be undone."
        confirmLabel="Clear everything"
        tone="danger"
      />

      <ConfirmModal
        open={confirmState.kind === 'import_backup'}
        onClose={() => setConfirmState({ kind: 'none' })}
        onConfirm={() => {
          if (confirmState.kind === 'import_backup') {
            handleConfirmImportBackup(confirmState.backup);
          }
        }}
        title="Restore Backup Data?"
        description={
          confirmState.kind === 'import_backup'
            ? `This will replace your current data with ${confirmState.backup.transactions.length} transactions, ${
                confirmState.backup.goal
                  ? `goal "${confirmState.backup.goal.title}"`
                  : 'no savings goal'
              }, and ${
                Object.keys(confirmState.backup.budgets).length
              } monthly category budget(s).`
            : ''
        }
        confirmLabel="Replace & restore"
        tone="warning"
      />

      {/* 6-Second Delete Undo Toast */}
      {undoToastTx && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-3 bottom-20 left-3 z-50 mx-auto flex max-w-md items-center justify-between gap-2 rounded-xl border border-[var(--lime)]/45 bg-[var(--surface-2)] px-4 py-2.5 text-[var(--white)] shadow-[var(--shadow-card)] lg:right-6 lg:bottom-6 lg:left-auto lg:min-w-[320px]"
        >
          <span className="truncate text-xs font-semibold sm:text-sm">
            Transaction deleted.
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndoDelete}
              className="btn-primary-ctrl inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={clearUndoToast}
              aria-label="Dismiss undo notice"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--white)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      </div>

      {introMode && (
        <IntroScreen
          key={introRunId}
          mode={introMode}
          isDashboardReady={isDashboardReady}
          onRevealStart={handleRevealStart}
          onComplete={handleIntroComplete}
        />
      )}
    </>
  );
}
