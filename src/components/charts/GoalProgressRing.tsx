import { GoalStateKind } from '../../calc';

interface GoalProgressRingProps {
  progressPct: number;
  state: GoalStateKind;
  size?: number;
  strokeWidth?: number;
}

export function GoalProgressRing({
  progressPct,
  state,
  size = 136,
  strokeWidth = 12,
}: GoalProgressRingProps) {
  const clamped = Math.min(Math.max(progressPct, 0), 100);
  const center = size / 2;
  const radius = center - strokeWidth / 2 - 4;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    state === 'completed'
      ? 'var(--mint)'
      : state === 'expired'
        ? 'var(--coral)'
        : state === 'no_goal'
          ? 'var(--surface-2)'
          : 'var(--lime)';

  const hasMilestoneGlow = clamped >= 25 && state !== 'no_goal';
  const roundedPct = Math.round(clamped);

  const glowColor =
    state === 'completed'
      ? 'var(--mint)'
      : state === 'expired'
        ? 'var(--coral)'
        : 'var(--lime)';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center rounded-full"
      style={
        hasMilestoneGlow
          ? {
              boxShadow: `0 0 26px -4px color-mix(in srgb, ${glowColor} 40%, transparent)`,
            }
          : undefined
      }
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`Savings goal progress: ${roundedPct}%`}
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={center}
          cy={center}
          r={radius + strokeWidth / 2}
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
        />
        {hasMilestoneGlow && (
          <circle
            cx={center}
            cy={center}
            r={radius + strokeWidth / 2 + 2.5}
            fill="none"
            stroke={glowColor}
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
        )}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{
            transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)',
            filter:
              state !== 'no_goal' && clamped > 0
                ? `drop-shadow(0 0 6px color-mix(in srgb, ${glowColor} 45%, transparent))`
                : undefined,
          }}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-sans text-2xl font-black tracking-tight text-[var(--white)] tabular-nums">
          {roundedPct}%
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
          {state === 'completed'
            ? 'Reached'
            : state === 'expired'
              ? 'Expired'
              : state === 'due_today'
                ? 'Due today'
                : state === 'no_goal'
                  ? 'No goal'
                  : 'Funded'}
        </span>
      </div>
    </div>
  );
}
