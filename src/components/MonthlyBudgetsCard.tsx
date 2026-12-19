import { AlertTriangle, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { MonthlyBudgetsResult, formatINR } from '../calc';

interface MonthlyBudgetsCardProps {
  monthlyBudgets: MonthlyBudgetsResult;
  onConfigureBudgets: () => void;
}

export function MonthlyBudgetsCard({
  monthlyBudgets,
  onConfigureBudgets,
}: MonthlyBudgetsCardProps) {
  const { monthLabel, items } = monthlyBudgets;

  return (
    <section
      aria-label="Monthly category budgets"
      className="ctrl-card rounded-2xl p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mint)]">
            {monthLabel} Limits
          </p>
          <h2 className="mt-0.5 font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
            Monthly Category Budgets
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Optional monthly spending caps for your active categories
          </p>
        </div>

        <button
          type="button"
          onClick={onConfigureBudgets}
          className="btn-secondary-ctrl inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{items.length > 0 ? 'Edit budgets' : 'Set budgets'}</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-4 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
            No monthly limits set yet. Set optional ₹ caps per category in
            Settings to track how close you are to each limit this month.
          </p>
          <button
            type="button"
            onClick={onConfigureBudgets}
            className="btn-primary-ctrl min-h-[44px] shrink-0 rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
          >
            Set category budgets
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => {
            const barClass =
              item.tone === 'danger'
                ? 'bg-[var(--coral)]'
                : item.tone === 'warning'
                  ? 'bg-[var(--amber)]'
                  : 'bg-[var(--lime)]';

            const statusBadgeClass =
              item.tone === 'danger'
                ? 'border-[var(--coral)]/45 bg-[var(--surface-tint-coral)] text-[var(--coral)]'
                : item.tone === 'warning'
                  ? 'border-[var(--amber)]/45 bg-[var(--surface-tint-amber)] text-[var(--amber)]'
                  : 'border-[var(--lime)]/40 bg-[var(--surface-tint-lime)] text-[var(--lime)]';

            return (
              <div
                key={item.category}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--white)]">
                    {item.category}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold whitespace-nowrap ${statusBadgeClass}`}
                  >
                    {item.tone === 'ok' ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                    <span>{item.statusLabel}</span>
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <p className="font-mono font-bold text-[var(--white)] tabular-nums">
                    {formatINR(item.spentPaise, { compactWhole: true })} of{' '}
                    {formatINR(item.limitPaise, { compactWhole: true })}
                  </p>
                  <p className="font-mono font-semibold text-[var(--muted)] tabular-nums">
                    {item.percent}% used
                  </p>
                </div>

                <div
                  role="progressbar"
                  aria-label={`${item.category} monthly budget`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(item.percent, 100)}
                  className="mt-2 h-2.5 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg)]"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                    style={{ width: `${item.barWidthPct}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-[var(--muted)]">
                  {item.overPaise > 0
                    ? `Exceeded limit by ${formatINR(item.overPaise, { compactWhole: true })} this month.`
                    : item.remainingPaise === 0
                      ? 'Exact monthly budget reached.'
                      : `${formatINR(item.remainingPaise, { compactWhole: true })} remaining for ${monthLabel}.`}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
