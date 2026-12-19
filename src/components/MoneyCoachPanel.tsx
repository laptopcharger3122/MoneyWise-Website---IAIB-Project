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
      className="ctrl-card rounded-2xl rounded-bl-sm p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-sans text-xl font-extrabold tracking-tight text-[var(--white)]">
              Money Coach
            </h2>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--mint)]">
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
              className="btn-primary-ctrl min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
            >
              Add Transaction
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSchool}
            className="btn-secondary-ctrl min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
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
              accent: 'text-[var(--mint)]',
              surface: 'border-[var(--emerald)]/40 bg-[var(--surface-tint-emerald)]',
            },
            warning: {
              Icon: TrendingUp,
              accent: 'text-[var(--amber)]',
              surface: 'border-[var(--amber)]/40 bg-[var(--surface-tint-amber)]',
            },
            danger: {
              Icon: AlertTriangle,
              accent: 'text-[var(--coral)]',
              surface: 'border-[var(--coral)]/45 bg-[var(--surface-tint-coral)]',
            },
            neutral: {
              Icon:
                tip.id === 'daily-target'
                  ? PiggyBank
                  : tip.id === 'budget-suggestion'
                    ? Lightbulb
                    : Compass,
              accent: 'text-[var(--lime)]',
              surface: 'border-[var(--border)] bg-[var(--surface-2)]',
            },
          }[tip.tone];

          const TipIcon = iconConfig.Icon;

          return (
            <div
              key={tip.id}
              className={`flex items-start gap-3 rounded-xl border p-4 ${iconConfig.surface}`}
            >
              <TipIcon
                className={`mt-0.5 h-4 w-4 shrink-0 ${iconConfig.accent}`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {tip.label}
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--white)]">
                  {tip.headline}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--white)]/80">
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
