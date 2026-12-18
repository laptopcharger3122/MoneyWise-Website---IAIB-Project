import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Lightbulb,
  PiggyBank,
  TrendingUp,
} from 'lucide-react';
import { MoneyCoachTip } from '../calc';

interface MoneyCoachPanelProps {
  tips: MoneyCoachTip[];
  isEmptyData: boolean;
  onQuickAdd: () => void;
  onOpenSchool: () => void;
}

export function MoneyCoachPanel({
  tips,
  isEmptyData,
  onQuickAdd,
  onOpenSchool,
}: MoneyCoachPanelProps) {
  return (
    <section
      aria-label="Money Coach rule-based insights"
      className="ledger-card rounded-xl p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-xl text-[var(--navy)]">
              Money Coach
            </h2>
            <span aria-hidden="true" className="text-[var(--line)]">
              ·
            </span>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--blue)]">
              Rule-based insights
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Deterministic tips calculated directly from your recorded rupees
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEmptyData && (
            <button
              type="button"
              onClick={onQuickAdd}
              className="btn-primary-ledger min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
            >
              Add Transaction
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSchool}
            className="min-h-[44px] rounded-lg border border-[var(--navy)] px-3.5 py-2 text-xs font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
          >
            Learn in Money School
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {tips.map((tip) => {
          const iconConfig = {
            positive: {
              Icon: CheckCircle2,
              accent: 'text-[var(--income)]',
              surface: 'border-[var(--income)]/35 bg-[var(--surface-tint-income)]',
            },
            warning: {
              Icon: TrendingUp,
              accent: 'text-[var(--blue)]',
              surface: 'border-[var(--blue)]/35 bg-[var(--surface-tint-blue)]',
            },
            danger: {
              Icon: AlertTriangle,
              accent: 'text-[var(--expense)]',
              surface: 'border-[var(--expense)]/40 bg-[var(--surface-tint-expense)]',
            },
            neutral: {
              Icon:
                tip.id === 'daily-target'
                  ? PiggyBank
                  : tip.id === 'budget-suggestion'
                    ? Lightbulb
                    : Compass,
              accent: 'text-[var(--blue)]',
              surface: 'border-[var(--line)] bg-[var(--cream)]',
            },
          }[tip.tone];

          const TipIcon = iconConfig.Icon;

          return (
            <div
              key={tip.id}
              className={`flex items-start gap-3 rounded-lg border p-4 ${iconConfig.surface}`}
            >
              <TipIcon
                className={`mt-0.5 h-4 w-4 shrink-0 ${iconConfig.accent}`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {tip.label}
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--navy)]">
                  {tip.headline}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--navy)]/85">
                  {tip.detail}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
