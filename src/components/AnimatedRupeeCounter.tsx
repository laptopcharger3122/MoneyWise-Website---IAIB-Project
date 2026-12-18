import { useEffect, useRef, useState } from 'react';
import { formatINR } from '../calc';

interface AnimatedRupeeCounterProps {
  valuePaise: number;
  className?: string;
}

export function AnimatedRupeeCounter({
  valuePaise,
  className = '',
}: AnimatedRupeeCounterProps) {
  const [displayPaise, setDisplayPaise] = useState(valuePaise);
  const currentRef = useRef(valuePaise);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      currentRef.current = valuePaise;
      setDisplayPaise(valuePaise);
      return;
    }

    const from = currentRef.current;
    const to = valuePaise;
    if (from === to) {
      return;
    }

    const duration = 460;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const interpolated = Math.round(from + (to - from) * eased);
      currentRef.current = interpolated;
      setDisplayPaise(interpolated);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = to;
        setDisplayPaise(to);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [valuePaise]);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatINR(displayPaise)}
    </span>
  );
}
