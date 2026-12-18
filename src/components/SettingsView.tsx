import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  WifiOff,
} from 'lucide-react';
import {
  getLocalTodayISO,
  paiseToInputString,
  rupeesStringToPaise,
} from '../calc';
import { useOfflineStatus } from '../offline';
import {
  AppMeta,
  CategoryBudgets,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  MoneyWiseBackup,
} from '../types';
import {
  BudgetFieldErrors,
  validateBackupPayload,
  validateBudgetDrafts,
} from '../validation';

interface SettingsViewProps {
  meta: AppMeta;
  transactionCount: number;
  hasGoal: boolean;
  budgets: CategoryBudgets;
  storageAvailable: boolean;
  onSaveBudgets: (nextBudgets: CategoryBudgets) => void;
  onExportBackup: () => void;
  onRequestImportBackup: (backup: MoneyWiseBackup) => void;
  onRequestStartEmpty: () => void;
  onRequestReloadDemo: () => void;
  onRequestClearAll: () => void;
  onReplayIntro: () => void;
}

function buildBudgetDrafts(
  budgets: CategoryBudgets
): Record<ExpenseCategory, string> {
  const drafts = {} as Record<ExpenseCategory, string>;
  for (const cat of EXPENSE_CATEGORIES) {
    const val = budgets[cat];
    drafts[cat] =
      typeof val === 'number' && val > 0 ? paiseToInputString(val) : '';
  }
  return drafts;
}

export function SettingsView({
  meta,
  transactionCount,
  hasGoal,
  budgets,
  storageAvailable,
  onSaveBudgets,
  onExportBackup,
  onRequestImportBackup,
  onRequestStartEmpty,
  onRequestReloadDemo,
  onRequestClearAll,
  onReplayIntro,
}: SettingsViewProps) {
  const offlineStatus = useOfflineStatus();
  const budgetFormId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [budgetDrafts, setBudgetDrafts] = useState<
    Record<ExpenseCategory, string>
  >(() => buildBudgetDrafts(budgets));
  const [budgetErrors, setBudgetErrors] = useState<BudgetFieldErrors>({});
  const [budgetSavedNotice, setBudgetSavedNotice] = useState(false);

  const [importError, setImportError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState(false);

  useEffect(() => {
    setBudgetDrafts(buildBudgetDrafts(budgets));
    setBudgetErrors({});
  }, [budgets]);

  const handleSaveBudgets = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateBudgetDrafts(budgetDrafts);
    if (!result.valid) {
      setBudgetErrors(result.errors);
      setBudgetSavedNotice(false);
      return;
    }

    const nextBudgets: CategoryBudgets = {};
    for (const cat of EXPENSE_CATEGORIES) {
      const raw = budgetDrafts[cat].trim();
      if (!raw) continue;
      const paise = rupeesStringToPaise(raw);
      if (paise > 0) {
        nextBudgets[cat] = paise;
      }
    }

    onSaveBudgets(nextBudgets);
    setBudgetErrors({});
    setBudgetSavedNotice(true);
    window.setTimeout(() => setBudgetSavedNotice(false), 3000);
  };

  const handleImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);

    if (file.size > 5 * 1024 * 1024) {
      setImportError(
        'File is too large (max 5 MB). Choose a valid MoneyWise JSON backup.'
      );
      return;
    }

    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setImportError(
          'Invalid JSON file: could not parse backup syntax. Your current data was left unchanged.'
        );
        return;
      }

      const validation = validateBackupPayload(parsed, getLocalTodayISO());
      if (!validation.valid) {
        setImportError(
          `Import rejected: ${validation.error} Your current data was left unchanged.`
        );
        return;
      }

      onRequestImportBackup(validation.data);
    } catch {
      setImportError(
        'Could not read the selected file. Your current data was left unchanged.'
      );
    }
  };

  const configuredBudgetCount = Object.values(budgets).filter(
    (v) => typeof v === 'number' && v > 0
  ).length;

  return (
    <div className="space-y-6">
      {/* Workspace Data Summary */}
      <section
        aria-label="Local storage data status"
        className="ledger-card rounded-xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--blue)]">
              Local Data Control
            </p>
            <h2 className="mt-1 font-serif text-2xl text-[var(--navy)]">
              Browser-Only Persistence
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
              All entries, budgets, and your savings goal are saved strictly
              inside your browser&apos;s local storage. Nothing is uploaded to
              any server or external service.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold whitespace-nowrap ${
                offlineStatus === 'ready'
                  ? 'border-[var(--income)]/40 bg-[var(--surface-tint-income)] text-[var(--income)]'
                  : offlineStatus === 'offline'
                    ? 'border-[var(--gold)] bg-[var(--surface-tint-gold)] text-[var(--navy)]'
                    : 'border-[var(--blue)]/35 bg-[var(--surface-tint-blue)] text-[var(--blue)]'
              }`}
            >
              {offlineStatus === 'ready' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : offlineStatus === 'offline' ? (
                <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Loader2
                  className="h-3.5 w-3.5 shrink-0 animate-spin"
                  aria-hidden="true"
                />
              )}
              <span>
                {offlineStatus === 'ready'
                  ? 'Offline-ready'
                  : offlineStatus === 'offline'
                    ? "You're offline"
                    : 'Caching…'}
              </span>
            </span>

            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[var(--navy)]">
              <ShieldCheck
                className="h-4 w-4 text-[var(--income)]"
                aria-hidden="true"
              />
              <span>
                {storageAvailable
                  ? 'Storage active'
                  : 'Session fallback (storage blocked)'}
              </span>
            </div>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--line)] pt-5 sm:grid-cols-4">
          <div>
            <dt className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Dataset Mode
            </dt>
            <dd className="mt-1 text-sm font-bold text-[var(--navy)]">
              {meta.isDemoData ? 'DEMO DATA – fictional' : 'Personal Tracker'}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Saved Transactions
            </dt>
            <dd className="mt-1 font-mono text-sm font-bold text-[var(--navy)] tabular-nums">
              {transactionCount}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Savings Goal
            </dt>
            <dd className="mt-1 text-sm font-bold text-[var(--navy)]">
              {hasGoal ? 'Configured' : 'Not set'}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Category Budgets
            </dt>
            <dd className="mt-1 font-mono text-sm font-bold text-[var(--navy)] tabular-nums">
              {configuredBudgetCount} active
            </dd>
          </div>
        </dl>
      </section>

      {/* Monthly Category Budgets Editor */}
      <section
        aria-label="Monthly category budgets"
        className="ledger-card rounded-xl rounded-tr-3xl p-5 sm:p-6"
      >
        <div className="mb-5 border-b border-[var(--line)] pb-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--blue)]">
            Spending Caps
          </p>
          <h2 className="mt-1 font-serif text-2xl text-[var(--navy)]">
            Monthly Category Budgets
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
            Set optional monthly ₹ limits per expense category. Leave a field
            blank to hide tracking for that category. Live progress bars appear
            on Overview.
          </p>
        </div>

        <form onSubmit={handleSaveBudgets} noValidate className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EXPENSE_CATEGORIES.map((category) => {
              const inputId = `${budgetFormId}-${category.replace(/[^a-zA-Z0-9]/g, '-')}`;
              const err = budgetErrors[category];
              const hasValue = budgetDrafts[category].trim().length > 0;

              return (
                <div
                  key={category}
                  className="rounded-lg border border-[var(--line)] bg-[var(--cream)] p-3.5"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor={inputId}
                      className="text-xs font-bold text-[var(--navy)]"
                    >
                      {category}
                    </label>
                    {hasValue && (
                      <button
                        type="button"
                        onClick={() => {
                          setBudgetDrafts((prev) => ({
                            ...prev,
                            [category]: '',
                          }));
                          if (err) {
                            setBudgetErrors((prev) => ({
                              ...prev,
                              [category]: undefined,
                            }));
                          }
                          setBudgetSavedNotice(false);
                        }}
                        className="font-mono text-[11px] font-semibold text-[var(--muted)] underline-offset-2 hover:text-[var(--navy)] hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs font-bold text-[var(--muted)]"
                    >
                      ₹
                    </span>
                    <input
                      id={inputId}
                      type="text"
                      inputMode="decimal"
                      placeholder="No limit"
                      value={budgetDrafts[category]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBudgetDrafts((prev) => ({ ...prev, [category]: val }));
                        if (err) {
                          setBudgetErrors((prev) => ({
                            ...prev,
                            [category]: undefined,
                          }));
                        }
                        setBudgetSavedNotice(false);
                      }}
                      aria-invalid={Boolean(err)}
                      aria-describedby={err ? `${inputId}-err` : undefined}
                      className={`min-h-[44px] w-full rounded-lg border bg-[var(--cream-surface)] py-2 pr-3 pl-7 font-mono text-sm text-[var(--navy)] tabular-nums placeholder:text-[var(--muted)]/60 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream)] focus:outline-none ${
                        err ? 'border-[var(--error-text)]' : 'border-[var(--line)]'
                      }`}
                    />
                  </div>

                  {err && (
                    <p
                      id={`${inputId}-err`}
                      className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-[var(--error-text)]"
                    >
                      <AlertCircle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{err}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {budgetSavedNotice ? (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--income)]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Monthly budgets saved</span>
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              className="btn-primary-ledger min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-bold whitespace-nowrap"
            >
              Save Budgets
            </button>
          </div>
        </form>
      </section>

      {/* Export & Import JSON Backup */}
      <section
        aria-label="Backup and restore"
        className="ledger-card rounded-xl p-5 sm:p-6"
      >
        <div className="mb-4 border-b border-[var(--line)] pb-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--blue)]">
            Full Snapshot Portability
          </p>
          <h2 className="mt-1 font-serif text-2xl text-[var(--navy)]">
            Backup &amp; Restore
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
            Download all transactions, your savings goal, and monthly budgets as
            a JSON file—or restore a verified backup file cleanly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onExportBackup();
              setImportError(null);
              setExportNotice(true);
              window.setTimeout(() => setExportNotice(false), 3000);
            }}
            className="btn-primary-ledger inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFileChange}
            className="hidden"
            aria-label="Choose MoneyWise backup JSON file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--navy)] bg-[var(--cream-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import backup</span>
          </button>

          {exportNotice && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--income)]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Backup JSON downloaded</span>
            </span>
          )}
        </div>

        {importError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-[var(--expense)] bg-[var(--surface-tint-expense)] px-4 py-3 text-xs font-medium text-[var(--error-text)] sm:text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{importError}</span>
          </div>
        )}
      </section>

      {/* Dataset Management Actions */}
      <section
        aria-label="Data management actions"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        <div className="ledger-card flex flex-col justify-between rounded-lg p-5 sm:p-6">
          <div>
            <h3 className="font-serif text-xl text-[var(--navy)]">
              Start with Empty Tracker
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
              Clears the fictional demo dataset and resets your balance to ₹0.00
              so you can log your own real pocket money and expenses from
              scratch.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={onRequestStartEmpty}
              className="btn-primary-ledger inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Start with empty tracker</span>
            </button>
          </div>
        </div>

        <div className="ledger-card flex flex-col justify-between rounded-lg p-5 sm:p-6">
          <div>
            <h3 className="font-serif text-xl text-[var(--navy)]">
              Reload Demo Data
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
              Restores 5 weeks of fictional student pocket-money transactions
              and a sample savings goal with dates anchored to today.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={onRequestReloadDemo}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--navy)] px-4 py-2.5 text-sm font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reload demo data</span>
            </button>
          </div>
        </div>

        <div className="ledger-card flex flex-col justify-between rounded-lg p-5 sm:p-6">
          <div>
            <h3 className="font-serif text-xl text-[var(--navy)]">
              Replay Welcome Intro
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
              View the animated 3.5-second MoneyWise launch screen again without
              changing any saved transactions or goals.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--navy)] px-4 py-2.5 text-sm font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Replay intro</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-[var(--expense)]/45 bg-[var(--surface-tint-expense)] p-5 shadow-[var(--shadow-warm)] sm:p-6">
          <div>
            <h3 className="font-serif text-xl text-[var(--expense)]">
              Clear All Data
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--navy)]/85">
              Permanently deletes all saved transactions and your active savings
              goal from local storage. This cannot be undone.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--expense)] px-4 py-2.5 text-sm font-bold text-[var(--cream)] transition-opacity hover:opacity-95 whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear all data</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
