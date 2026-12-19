import { useState } from 'react';
import { CategoryBreakdownResult, formatINR } from '../../calc';

interface SpendingDonutChartProps {
  breakdown: CategoryBreakdownResult;
  onAddExpense?: () => void;
}

export function SpendingDonutChart({
  breakdown,
  onAddExpense,
}: SpendingDonutChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (breakdown.isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <svg
          viewBox="0 0 180 180"
          className="h-40 w-40"
          role="img"
          aria-label="Empty spending donut chart"
        >
          <circle
            cx="90"
            cy="90"
            r="64"
            fill="none"
            stroke="var(--surface-2)"
            strokeWidth="20"
          />
          <circle
            cx="90"
            cy="90"
            r="74"
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
          />
          <text
            x="90"
            y="86"
            textAnchor="middle"
            fill="var(--white)"
            fontSize="14"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            ₹0.00
          </text>
          <text
            x="90"
            y="105"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            NO EXPENSES
          </text>
        </svg>
        <p className="mt-3 text-sm font-semibold text-[var(--white)]">
          No spending recorded yet
        </p>
        {onAddExpense && (
          <button
            type="button"
            onClick={onAddExpense}
            className="btn-primary-ctrl mt-3 min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap"
          >
            Log first expense
          </button>
        )}
      </div>
    );
  }

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  const segments = breakdown.items.map((item, idx) => {
    const fraction = item.amountPaise / breakdown.totalExpensePaise;
    const strokeLength = fraction * circumference;
    const gap =
      breakdown.items.length > 1 ? Math.min(3.5, strokeLength * 0.18) : 0;
    const visibleLength = Math.max(strokeLength - gap, 1);
    const dashOffset = -(cumulativeFraction * circumference);
    cumulativeFraction += fraction;

    return {
      ...item,
      idx,
      dashArray: `${visibleLength} ${circumference}`,
      dashOffset,
    };
  });

  const activeItem =
    activeIndex !== null ? breakdown.items[activeIndex] ?? null : null;

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <div className="relative mx-auto flex shrink-0 items-center justify-center sm:mx-0">
        <svg
          viewBox="0 0 180 180"
          className="animate-mw-ring-enter h-44 w-44"
          role="img"
          aria-label={`Spending breakdown donut chart totaling ${formatINR(breakdown.totalExpensePaise)}`}
        >
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="var(--surface-2)"
            strokeWidth="22"
          />
          <g transform="rotate(-90 90 90)">
            {segments.map((seg) => {
              const isActive = activeIndex === seg.idx;
              const isDimmed = activeIndex !== null && !isActive;
              return (
                <circle
                  key={seg.category}
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isActive ? 25 : 21}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="butt"
                  opacity={isDimmed ? 0.3 : 1}
                  className="cursor-pointer transition-all duration-150 focus:outline-none"
                  style={
                    isActive
                      ? {
                          filter:
                            'drop-shadow(0 0 8px color-mix(in srgb, var(--lime) 45%, transparent))',
                        }
                      : undefined
                  }
                  tabIndex={0}
                  role="button"
                  aria-label={`${seg.category}: ${seg.percentage}%, ${formatINR(seg.amountPaise)}`}
                  onMouseEnter={() => setActiveIndex(seg.idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(seg.idx)}
                  onBlur={() => setActiveIndex(null)}
                />
              );
            })}
          </g>
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {activeItem ? `${activeItem.percentage}% share` : 'Total Spent'}
          </span>
          <span className="mt-0.5 font-sans text-base font-black tracking-tight text-[var(--white)] tabular-nums">
            {formatINR(
              activeItem
                ? activeItem.amountPaise
                : breakdown.totalExpensePaise,
              { compactWhole: true }
            )}
          </span>
          {activeItem && (
            <span className="mt-0.5 max-w-[96px] truncate text-[11px] font-bold text-[var(--lime)]">
              {activeItem.category}
            </span>
          )}
        </div>
      </div>

      {/* Legend with text labels */}
      <ul className="min-w-0 flex-1 space-y-2" aria-label="Category breakdown legend">
        {breakdown.items.map((item, idx) => (
          <li key={item.category}>
            <button
              type="button"
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(idx)}
              onBlur={() => setActiveIndex(null)}
              className={`flex min-h-[38px] w-full items-center justify-between gap-3 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                activeIndex === idx
                  ? 'border-[var(--lime)] bg-[var(--surface-tint-lime)] shadow-[var(--glow-lime-soft)]'
                  : 'border-transparent hover:border-[var(--border)] hover:bg-[var(--surface-2)]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 rounded-xs border border-[var(--border-strong)]"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-xs font-semibold text-[var(--white)] sm:text-sm">
                  {item.category}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums">
                <span className="text-[var(--muted)]">{item.percentage}%</span>
                <span className="font-bold text-[var(--white)]">
                  {formatINR(item.amountPaise, { compactWhole: true })}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
