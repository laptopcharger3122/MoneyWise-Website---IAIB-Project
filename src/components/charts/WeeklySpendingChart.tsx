import { useState } from 'react';
import { WeeklyBarBucket, formatINR } from '../../calc';

interface WeeklySpendingChartProps {
  buckets: WeeklyBarBucket[];
}

export function WeeklySpendingChart({ buckets }: WeeklySpendingChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxPaise = Math.max(...buckets.map((b) => b.spentPaise), 0);
  const hasAnySpending = maxPaise > 0;
  const chartCeiling = hasAnySpending ? Math.ceil(maxPaise * 1.2) : 100000;

  const svgWidth = 420;
  const svgHeight = 200;
  const padLeft = 58;
  const padRight = 14;
  const padTop = 24;
  const padBottom = 34;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const colWidth = plotWidth / Math.max(buckets.length, 1);
  const barWidth = Math.min(38, colWidth * 0.56);

  const yTicks = [0, 0.5, 1];

  const activeBucket =
    hoveredIdx !== null ? buckets[hoveredIdx] ?? null : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-[var(--muted)]">
          {activeBucket
            ? `${activeBucket.rangeLabel}: ${formatINR(activeBucket.spentPaise, { compactWhole: true })}`
            : '5-week spending windows (7 days each)'}
        </span>

        {/* Legend with text labels */}
        <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--white)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-xs bg-[var(--mint)]"
            />
            <span>Prior weeks</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-xs bg-[var(--lime)]"
            />
            <span>Peak / Current</span>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Weekly spending bar chart over the last 5 weeks"
      >
        {/* Horizontal control-room gridlines + Y labels */}
        {yTicks.map((ratio) => {
          const y = padTop + plotHeight - ratio * plotHeight;
          const tickVal = Math.round(chartCeiling * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={svgWidth - padRight}
                y2={y}
                stroke={ratio === 0 ? 'var(--border-strong)' : 'var(--border)'}
                strokeDasharray={ratio === 0 ? undefined : '4 4'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--muted)"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {formatINR(tickVal, { compactWhole: true })}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {buckets.map((bucket, idx) => {
          const ratio = hasAnySpending
            ? bucket.spentPaise / chartCeiling
            : 0;
          const barH = Math.max(
            ratio * plotHeight,
            bucket.spentPaise > 0 ? 4 : 2
          );
          const x = padLeft + idx * colWidth + (colWidth - barWidth) / 2;
          const y = padTop + plotHeight - barH;

          const isHighest =
            hasAnySpending && bucket.spentPaise === maxPaise;
          const isHighlighted = bucket.isCurrentWeek || isHighest;
          const fill = isHighlighted ? 'var(--lime)' : 'var(--mint)';

          const isHovered = hoveredIdx === idx;

          return (
            <g
              key={bucket.id}
              tabIndex={0}
              role="button"
              aria-label={`${bucket.label} (${bucket.rangeLabel}): ${formatINR(bucket.spentPaise)}`}
              className="cursor-pointer focus:outline-none"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
            >
              {/* Transparent hit target */}
              <rect
                x={padLeft + idx * colWidth}
                y={padTop}
                width={colWidth}
                height={plotHeight + padBottom}
                fill="transparent"
              />

              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barH}
                rx="4"
                fill={bucket.spentPaise > 0 ? fill : 'var(--surface-2)'}
                stroke={bucket.spentPaise > 0 ? 'var(--bg)' : 'var(--border)'}
                strokeWidth="1"
                opacity={
                  hoveredIdx !== null && !isHovered ? 0.4 : 1
                }
                style={
                  bucket.spentPaise > 0 && isHighlighted
                    ? {
                        filter:
                          'drop-shadow(0 0 8px color-mix(in srgb, var(--lime) 40%, transparent))',
                      }
                    : undefined
                }
                className="animate-mw-bar-rise transition-opacity duration-150"
              />

              {/* Value label above bar on hover or current week */}
              {(isHovered ||
                (hoveredIdx === null &&
                  bucket.isCurrentWeek &&
                  bucket.spentPaise > 0)) && (
                <text
                  x={x + barWidth / 2}
                  y={Math.max(y - 6, 12)}
                  textAnchor="middle"
                  fill={isHighlighted ? 'var(--lime)' : 'var(--white)'}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {formatINR(bucket.spentPaise, { compactWhole: true })}
                </text>
              )}

              <text
                x={x + barWidth / 2}
                y={svgHeight - 10}
                textAnchor="middle"
                fill={bucket.isCurrentWeek ? 'var(--white)' : 'var(--muted)'}
                fontSize="10.5"
                fontWeight={bucket.isCurrentWeek ? '700' : '500'}
                fontFamily="var(--font-mono)"
              >
                {bucket.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
