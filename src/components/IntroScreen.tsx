import { useCallback, useEffect, useRef, useState } from 'react';

export type IntroMode = 'full' | 'returning';

interface IntroScreenProps {
  mode: IntroMode;
  isDashboardReady: boolean;
  onRevealStart: () => void;
  onComplete: () => void;
}

const LETTERS = ['M', 'o', 'n', 'e', 'y', 'W', 'i', 's', 'e'] as const;

// 10 asymmetric fractured polygons covering the 240x240 coin viewBox around hub (114, 124)
const SHARD_POLYGONS: Array<{
  id: string;
  points: string;
  dx: number;
  dy: number;
  rotate: number;
}> = [
  {
    id: 'mw-shard-0',
    points: '114,124 68,54 0,0 142,0 126,58',
    dx: -36,
    dy: -155,
    rotate: -28,
  },
  {
    id: 'mw-shard-1',
    points: '114,124 126,58 142,0 240,0 182,76',
    dx: 92,
    dy: -148,
    rotate: 24,
  },
  {
    id: 'mw-shard-2',
    points: '114,124 182,76 240,0 240,104 188,118',
    dx: 162,
    dy: -62,
    rotate: 34,
  },
  {
    id: 'mw-shard-3',
    points: '114,124 188,118 240,104 240,210 178,166',
    dx: 168,
    dy: 46,
    rotate: 22,
  },
  {
    id: 'mw-shard-4',
    points: '114,124 178,166 240,210 240,240 168,240 142,190',
    dx: 118,
    dy: 144,
    rotate: 38,
  },
  {
    id: 'mw-shard-5',
    points: '114,124 142,190 168,240 76,240 102,192',
    dx: 18,
    dy: 166,
    rotate: -19,
  },
  {
    id: 'mw-shard-6',
    points: '114,124 102,192 76,240 0,240 64,172',
    dx: -102,
    dy: 148,
    rotate: -36,
  },
  {
    id: 'mw-shard-7',
    points: '114,124 64,172 0,240 0,148 52,132',
    dx: -164,
    dy: 58,
    rotate: -26,
  },
  {
    id: 'mw-shard-8',
    points: '114,124 52,132 0,148 0,56 62,92',
    dx: -168,
    dy: -48,
    rotate: 29,
  },
  {
    id: 'mw-shard-9',
    points: '114,124 62,92 0,56 0,0 68,54',
    dx: -124,
    dy: -126,
    rotate: -42,
  },
];

// Gold crack lines traced along the exact fracture seams inside the coin circle (r=108)
const CRACK_PATHS = [
  'M 114 124 L 68 54 L 36 16',
  'M 114 124 L 126 58 L 136 12',
  'M 114 124 L 182 76 L 214 32',
  'M 114 124 L 188 118 L 228 108',
  'M 114 124 L 178 166 L 212 194',
  'M 114 124 L 142 190 L 158 224',
  'M 114 124 L 102 192 L 88 226',
  'M 114 124 L 64 172 L 26 206',
  'M 114 124 L 52 132 L 12 142',
  'M 114 124 L 62 92 L 22 68',
];

const EDGE_TICKS = Array.from({ length: 48 }, (_, i) => i * (360 / 48));

const MIN_COIN_MS = 1600;
const MAX_READINESS_MS = 3000;
const FAILSAFE_MS = 6000;

function findVisibleBrandTarget(): HTMLElement | null {
  try {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>('[data-brand-target]')
    );
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return el;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function IntroScreen({
  mode,
  isDashboardReady,
  onRevealStart,
  onComplete,
}: IntroScreenProps) {
  const [prefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [percentText, setPercentText] = useState(0);
  const [showCounter, setShowCounter] = useState(mode === 'full');
  const [showWordmark, setShowWordmark] = useState(mode === 'returning');

  const overlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const coinWrapperRef = useRef<HTMLDivElement>(null);
  const coinTiltRef = useRef<HTMLDivElement>(null);
  const intactCoinRef = useRef<SVGGElement>(null);
  const glowRingRef = useRef<SVGCircleElement>(null);
  const cracksGroupRef = useRef<SVGGElement>(null);
  const shardsGroupRef = useRef<SVGGElement>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement>(null);
  const wordmarkNavyRef = useRef<HTMLHeadingElement>(null);
  const wordmarkCreamRef = useRef<HTMLSpanElement>(null);
  const underlineRef = useRef<HTMLDivElement>(null);
  const taglinesRef = useRef<HTMLDivElement>(null);

  const activeAnimationsRef = useRef<Set<Animation>>(new Set());
  const finishedRef = useRef(false);
  const fontsReadyRef = useRef(false);
  const dashboardReadyRef = useRef(isDashboardReady);
  const pausedRef = useRef(false);

  useEffect(() => {
    dashboardReadyRef.current = isDashboardReady;
  }, [isDashboardReady]);

  const trackAnimation = useCallback((anim: Animation | undefined | null) => {
    if (!anim) return null;
    activeAnimationsRef.current.add(anim);
    anim.finished
      .catch(() => {})
      .finally(() => {
        activeAnimationsRef.current.delete(anim);
      });
    return anim;
  }, []);

  const clearAllAnimations = useCallback(() => {
    for (const anim of activeAnimationsRef.current) {
      try {
        anim.cancel();
      } catch {
        // ignore
      }
    }
    activeAnimationsRef.current.clear();
  }, []);

  const completeSafely = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearAllAnimations();
    onRevealStart();
    onComplete();
  }, [clearAllAnimations, onComplete, onRevealStart]);

  const handleSkip = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearAllAnimations();
    onRevealStart();

    const backdrop = overlayRef.current;
    if (backdrop && typeof backdrop.animate === 'function' && !prefersReducedMotion) {
      try {
        backdrop.style.willChange = 'opacity';
        const fade = backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 200,
          easing: 'ease-out',
          fill: 'forwards',
        });
        fade.finished
          .catch(() => {})
          .finally(() => {
            if (backdrop) backdrop.style.willChange = 'auto';
            onComplete();
          });
        return;
      } catch {
        // fallback immediately
      }
    }
    onComplete();
  }, [clearAllAnimations, onComplete, onRevealStart, prefersReducedMotion]);

  // Focus Skip button as first focusable control + bind Enter / Esc keys
  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      skipBtnRef.current?.focus();
    }, 15);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        const active = document.activeElement;
        // Let Enter on the reduced-motion CTA button trigger its click normally
        if (
          e.key === 'Enter' &&
          active instanceof HTMLButtonElement &&
          active.dataset.reducedEnter === 'true'
        ) {
          return;
        }
        e.preventDefault();
        handleSkip();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [handleSkip]);

  // Pause/resume WAAPI animations when tab visibility changes
  useEffect(() => {
    const onVisibilityChange = () => {
      const hidden = document.hidden;
      pausedRef.current = hidden;
      for (const anim of activeAnimationsRef.current) {
        try {
          if (hidden) {
            anim.pause();
          } else {
            anim.play();
          }
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Returning user short 500ms centered wordmark fade
  useEffect(() => {
    if (mode !== 'returning') return;

    onRevealStart();

    if (prefersReducedMotion) {
      const t = window.setTimeout(completeSafely, 120);
      return () => window.clearTimeout(t);
    }

    let cancelled = false;
    const overlay = overlayRef.current;
    if (overlay && typeof overlay.animate === 'function') {
      try {
        overlay.style.willChange = 'opacity';
        const fade = trackAnimation(
          overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 500,
            easing: 'ease-in-out',
            fill: 'forwards',
          })
        );
        fade?.finished
          .catch(() => {})
          .finally(() => {
            if (overlay) overlay.style.willChange = 'auto';
            if (!cancelled) completeSafely();
          });
      } catch {
        completeSafely();
      }
    } else {
      const t = window.setTimeout(completeSafely, 500);
      return () => window.clearTimeout(t);
    }

    return () => {
      cancelled = true;
    };
  }, [
    completeSafely,
    mode,
    onRevealStart,
    prefersReducedMotion,
    trackAnimation,
  ]);

  // Full cinematic sequence ("The Coin Breaks")
  useEffect(() => {
    if (mode !== 'full' || prefersReducedMotion) return;

    let cancelled = false;
    const timers = new Set<number>();

    const sleepPausable = (ms: number): Promise<void> =>
      new Promise((resolve) => {
        let elapsed = 0;
        let lastTs = performance.now();
        const step = (now: number) => {
          if (cancelled || finishedRef.current) {
            resolve();
            return;
          }
          const dt = pausedRef.current ? 0 : Math.min(now - lastTs, 80);
          lastTs = now;
          elapsed += dt;
          if (elapsed >= ms) {
            resolve();
          } else {
            const id = window.requestAnimationFrame(step);
            timers.add(id);
          }
        };
        const id = window.requestAnimationFrame(step);
        timers.add(id);
      });

    // Hard 6-second failsafe so the user is never stranded
    const failsafeTimer = window.setTimeout(() => {
      completeSafely();
    }, FAILSAFE_MS);

    // Track real document.fonts.ready readiness
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          fontsReadyRef.current = true;
        })
        .catch(() => {
          fontsReadyRef.current = true;
        });
    } else {
      fontsReadyRef.current = true;
    }

    const runSequence = async () => {
      try {
        // STAGE 1: COIN IN (0..2.0s; min 1.6s, max 3.0s)
        const coinWrap = coinWrapperRef.current;
        const coinTilt = coinTiltRef.current;

        if (coinWrap && typeof coinWrap.animate === 'function') {
          coinWrap.style.willChange = 'transform, opacity, filter';
          trackAnimation(
            coinWrap.animate(
              [
                { opacity: 0, transform: 'scale(0.84)' },
                { opacity: 1, transform: 'scale(1)' },
              ],
              {
                duration: 550,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                fill: 'forwards',
              }
            )
          );
        }

        if (coinTilt && typeof coinTilt.animate === 'function') {
          coinTilt.style.willChange = 'transform';
          trackAnimation(
            coinTilt.animate(
              [
                {
                  transform:
                    'translateY(0px) rotateX(6deg) rotateY(-8deg)',
                },
                {
                  transform:
                    'translateY(-8px) rotateX(-5deg) rotateY(8deg)',
                },
                {
                  transform:
                    'translateY(0px) rotateX(6deg) rotateY(-8deg)',
                },
              ],
              {
                duration: 2100,
                iterations: Infinity,
                easing: 'ease-in-out',
              }
            )
          );
        }

        // Real readiness loop driving --progress 0 -> 1
        await new Promise<void>((resolve) => {
          let activeElapsed = 0;
          let progress = 0;
          let lastTs = performance.now();

          const tick = (now: number) => {
            if (cancelled || finishedRef.current) {
              resolve();
              return;
            }
            const dt = pausedRef.current ? 0 : Math.min(now - lastTs, 64);
            lastTs = now;
            activeElapsed += dt;

            const allReady =
              (fontsReadyRef.current && dashboardReadyRef.current) ||
              activeElapsed >= MAX_READINESS_MS;

            const minRatio = Math.min(activeElapsed / MIN_COIN_MS, 1);
            const cap = allReady ? 1 : 0.86;
            const target = Math.min(minRatio, cap);

            progress = Math.min(
              target,
              progress + Math.max((target - progress) * 0.16, dt / 1800)
            );
            if (allReady && activeElapsed >= MIN_COIN_MS && target >= 0.995) {
              progress = Math.min(1, progress + dt / 260);
            }

            if (coinWrap) {
              coinWrap.style.setProperty('--progress', progress.toFixed(3));
            }
            setPercentText(Math.round(progress * 100));

            if (progress >= 1 && allReady && activeElapsed >= MIN_COIN_MS) {
              if (coinWrap) coinWrap.style.setProperty('--progress', '1');
              setPercentText(100);
              resolve();
              return;
            }

            const id = window.requestAnimationFrame(tick);
            timers.add(id);
          };

          const id = window.requestAnimationFrame(tick);
          timers.add(id);
        });

        if (cancelled || finishedRef.current) return;

        // STAGE 2: CRACK AND SHATTER (~600ms)
        setShowCounter(false);

        const intact = intactCoinRef.current;
        const glowRing = glowRingRef.current;
        const cracksGroup = cracksGroupRef.current;
        const shardsGroup = shardsGroupRef.current;

        if (coinWrap && typeof coinWrap.animate === 'function') {
          trackAnimation(
            coinWrap.animate(
              [
                { transform: 'scale(1)' },
                { transform: 'scale(1.07)' },
                { transform: 'scale(1)' },
              ],
              {
                duration: 240,
                easing: 'ease-in-out',
              }
            )
          );
        }

        if (glowRing && typeof glowRing.animate === 'function') {
          glowRing.style.opacity = '1';
          trackAnimation(
            glowRing.animate(
              [
                { transform: 'scale(0.86)', opacity: 0.85 },
                { transform: 'scale(1.42)', opacity: 0 },
              ],
              {
                duration: 420,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                fill: 'forwards',
              }
            )
          );
        }

        if (cracksGroup) {
          cracksGroup.style.opacity = '1';
          const crackEls = cracksGroup.querySelectorAll<SVGPathElement>('path');
          crackEls.forEach((p, idx) => {
            try {
              const len = p.getTotalLength();
              p.style.strokeDasharray = `${len}`;
              p.style.strokeDashoffset = `${len}`;
              trackAnimation(
                p.animate(
                  [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
                  {
                    duration: 230,
                    delay: idx * 10,
                    easing: 'ease-out',
                    fill: 'forwards',
                  }
                )
              );
            } catch {
              // ignore
            }
          });
        }

        await sleepPausable(270);
        if (cancelled || finishedRef.current) return;

        // Swap intact coin to 10 flying asymmetric shards
        if (intact) intact.style.opacity = '0';
        if (cracksGroup) cracksGroup.style.opacity = '0';
        if (shardsGroup) {
          shardsGroup.style.opacity = '1';
          const shardNodes = shardsGroup.querySelectorAll<SVGGElement>('[data-shard-index]');
          shardNodes.forEach((shardNode, i) => {
            const spec = SHARD_POLYGONS[i];
            if (!spec || typeof shardNode.animate !== 'function') return;
            shardNode.style.willChange = 'transform, opacity';
            const anim = trackAnimation(
              shardNode.animate(
                [
                  {
                    transform: 'translate3d(0px, 0px, 0px) rotate(0deg) scale(1)',
                    opacity: 1,
                  },
                  {
                    transform: `translate3d(${spec.dx}px, ${spec.dy}px, 0px) rotate(${spec.rotate}deg) scale(0.84)`,
                    opacity: 0,
                  },
                ],
                {
                  duration: 500,
                  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                  fill: 'forwards',
                }
              )
            );
            anim?.finished
              .catch(() => {})
              .finally(() => {
                shardNode.style.willChange = 'auto';
              });
          });
        }

        if (coinWrap) coinWrap.style.willChange = 'auto';
        if (coinTilt) coinTilt.style.willChange = 'auto';

        // STAGE 3: WORDMARK BURST (~600ms)
        await sleepPausable(140);
        if (cancelled || finishedRef.current) return;

        setShowWordmark(true);
        await new Promise<void>((resolve) =>
          window.requestAnimationFrame(() => resolve())
        );
        if (cancelled || finishedRef.current) return;

        const wordmarkNavy = wordmarkNavyRef.current;
        const underline = underlineRef.current;
        const taglines = taglinesRef.current;

        if (wordmarkNavy) {
          const letterSpans =
            wordmarkNavy.querySelectorAll<HTMLSpanElement>('[data-letter]');
          letterSpans.forEach((span, idx) => {
            if (typeof span.animate !== 'function') return;
            span.style.willChange = 'transform, opacity, filter';
            const anim = trackAnimation(
              span.animate(
                [
                  {
                    opacity: 0,
                    transform: 'scale(0.6)',
                    filter: 'blur(8px)',
                  },
                  {
                    opacity: 1,
                    transform: 'scale(1)',
                    filter: 'blur(0px)',
                  },
                ],
                {
                  duration: 320,
                  delay: idx * 30,
                  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                  fill: 'forwards',
                }
              )
            );
            anim?.finished
              .catch(() => {})
              .finally(() => {
                span.style.willChange = 'auto';
              });
          });
        }

        if (underline && typeof underline.animate === 'function') {
          trackAnimation(
            underline.animate(
              [
                { transform: 'scaleX(0)', opacity: 0.4 },
                { transform: 'scaleX(1)', opacity: 1 },
              ],
              {
                duration: 360,
                delay: 140,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                fill: 'forwards',
              }
            )
          );
        }

        if (taglines && typeof taglines.animate === 'function') {
          trackAnimation(
            taglines.animate(
              [
                { opacity: 0, transform: 'translate3d(0, 10px, 0)' },
                { opacity: 1, transform: 'translate3d(0, 0, 0)' },
              ],
              {
                duration: 320,
                delay: 220,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                fill: 'forwards',
              }
            )
          );
        }

        await sleepPausable(640);
        if (cancelled || finishedRef.current) return;

        // STAGE 4: SHRINK INTO THE APP (~600ms FLIP)
        if (taglines && typeof taglines.animate === 'function') {
          trackAnimation(
            taglines.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 180,
              easing: 'ease-out',
              fill: 'forwards',
            })
          );
        }
        if (underline && typeof underline.animate === 'function') {
          trackAnimation(
            underline.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 180,
              easing: 'ease-out',
              fill: 'forwards',
            })
          );
        }

        await sleepPausable(160);
        if (cancelled || finishedRef.current) return;

        const wordmarkWrap = wordmarkWrapRef.current;
        const wordmarkCream = wordmarkCreamRef.current;
        const backdrop = backdropRef.current;
        const targetEl = findVisibleBrandTarget();

        onRevealStart();

        if (
          wordmarkWrap &&
          targetEl &&
          typeof wordmarkWrap.animate === 'function'
        ) {
          const fromRect = wordmarkWrap.getBoundingClientRect();
          const toRect = targetEl.getBoundingClientRect();

          const dx =
            toRect.left +
            toRect.width / 2 -
            (fromRect.left + fromRect.width / 2);
          const dy =
            toRect.top +
            toRect.height / 2 -
            (fromRect.top + fromRect.height / 2);
          const scale =
            fromRect.width > 0 ? toRect.width / fromRect.width : 0.25;

          wordmarkWrap.style.willChange = 'transform';

          const flipAnim = trackAnimation(
            wordmarkWrap.animate(
              [
                { transform: 'translate3d(0px, 0px, 0px) scale(1)' },
                {
                  transform: `translate3d(${dx}px, ${dy}px, 0px) scale(${scale})`,
                },
              ],
              {
                duration: 600,
                easing: 'cubic-bezier(0.45, 0, 0.25, 1)',
                fill: 'forwards',
              }
            )
          );

          // Cross-fade navy wordmark -> cream wordmark to match target logo on navy header/sidebar
          if (wordmarkNavy && typeof wordmarkNavy.animate === 'function') {
            trackAnimation(
              wordmarkNavy.animate(
                [
                  { opacity: 1, offset: 0 },
                  { opacity: 1, offset: 0.42 },
                  { opacity: 0, offset: 0.92 },
                  { opacity: 0, offset: 1 },
                ],
                { duration: 600, fill: 'forwards' }
              )
            );
          }

          if (wordmarkCream && typeof wordmarkCream.animate === 'function') {
            trackAnimation(
              wordmarkCream.animate(
                [
                  { opacity: 0, offset: 0 },
                  { opacity: 0, offset: 0.42 },
                  { opacity: 1, offset: 0.92 },
                  { opacity: 1, offset: 1 },
                ],
                { duration: 600, fill: 'forwards' }
              )
            );
          }

          if (backdrop && typeof backdrop.animate === 'function') {
            backdrop.style.willChange = 'opacity';
            trackAnimation(
              backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
                duration: 560,
                easing: 'ease-in-out',
                fill: 'forwards',
              })
            );
          }

          await flipAnim?.finished;
          wordmarkWrap.style.willChange = 'auto';
          if (backdrop) backdrop.style.willChange = 'auto';
        } else {
          // Target missing fallback: smoothly fade wordmark & backdrop out
          if (wordmarkWrap && typeof wordmarkWrap.animate === 'function') {
            trackAnimation(
              wordmarkWrap.animate([{ opacity: 1 }, { opacity: 0 }], {
                duration: 280,
                easing: 'ease-out',
                fill: 'forwards',
              })
            );
          }
          if (backdrop && typeof backdrop.animate === 'function') {
            const fade = trackAnimation(
              backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
                duration: 300,
                easing: 'ease-out',
                fill: 'forwards',
              })
            );
            await fade?.finished;
          }
        }

        if (!cancelled) {
          completeSafely();
        }
      } catch {
        completeSafely();
      }
    };

    runSequence();

    return () => {
      cancelled = true;
      window.clearTimeout(failsafeTimer);
      for (const id of timers) {
        window.cancelAnimationFrame(id);
      }
      timers.clear();
      clearAllAnimations();
    };
  }, [
    clearAllAnimations,
    completeSafely,
    mode,
    onRevealStart,
    prefersReducedMotion,
    trackAnimation,
  ]);

  // Static accessible render for prefers-reduced-motion (full mode)
  if (mode === 'full' && prefersReducedMotion) {
    return (
      <div
        ref={overlayRef}
        role="dialog"
        aria-modal="true"
        aria-label="MoneyWise intro"
        className="ctrl-page-bg fixed inset-0 z-50 flex h-[100svh] flex-col justify-between overflow-hidden px-5 py-6 text-[var(--white)] sm:px-10 sm:py-8"
      >
        <div aria-hidden="true" className="ctrl-ambient-layer" />
        <p className="sr-only" aria-live="polite">
          Loading MoneyWise
        </p>

        <div className="relative z-10 flex justify-end">
          <button
            ref={skipBtnRef}
            type="button"
            onClick={handleSkip}
            className="btn-secondary-ctrl min-h-[44px] rounded-lg bg-[var(--surface-2)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
          >
            Skip
          </button>
        </div>

        <div className="relative z-10 my-auto flex flex-col items-center gap-5 text-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            className="h-[min(42vw,200px)] w-[min(42vw,200px)]"
          >
            <defs>
              <g id="mw-coin-reduced">
                <circle cx="120" cy="120" r="112" fill="var(--lime)" />
                <circle
                  cx="120"
                  cy="120"
                  r="109"
                  fill="none"
                  stroke="var(--white)"
                  strokeOpacity="0.4"
                  strokeWidth="1.5"
                />
                {EDGE_TICKS.map((deg) => (
                  <line
                    key={deg}
                    x1="120"
                    y1="10"
                    x2="120"
                    y2="19"
                    stroke="var(--bg)"
                    strokeOpacity="0.55"
                    strokeWidth="2"
                    transform={`rotate(${deg} 120 120)`}
                  />
                ))}
                <circle cx="120" cy="120" r="94" fill="var(--bg)" />
                <circle
                  cx="120"
                  cy="120"
                  r="84"
                  fill="none"
                  stroke="var(--mint)"
                  strokeOpacity="0.6"
                  strokeWidth="1.5"
                  strokeDasharray="3 4"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="78"
                  fill="none"
                  stroke="var(--lime)"
                  strokeWidth="1.5"
                />
                <path
                  d="M90 80 H152 M90 102 H152 M116 80 C138 80 144 96 138 112 C133 125 116 130 96 130 L144 174"
                  fill="none"
                  stroke="var(--lime)"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </defs>
            <use href="#mw-coin-reduced" />
          </svg>

          <div className="space-y-3">
            <h1
              aria-label="MoneyWise"
              className="font-sans font-black leading-none tracking-tight text-[var(--white)] whitespace-nowrap"
              style={{ fontSize: 'clamp(2.9rem, 13.5vw, 6.5rem)' }}
            >
              MoneyWise
            </h1>
            <div className="mx-auto h-1 w-40 rounded-full bg-[var(--lime)] shadow-[var(--glow-lime)]" />
            <p className="text-xl font-semibold text-[var(--white)] sm:text-2xl">
              Make Every Rupee Count.
            </p>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--muted)]">
              Your money. Your decisions. Your future.
            </p>
          </div>

          <button
            type="button"
            data-reduced-enter="true"
            onClick={handleSkip}
            className="btn-primary-ctrl mt-2 min-h-[48px] rounded-lg px-7 py-3 text-sm font-extrabold whitespace-nowrap"
          >
            Enter Your Dashboard
          </button>
        </div>

        <div />
      </div>
    );
  }

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="MoneyWise intro"
      className="fixed inset-0 z-50 flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden select-none"
    >
      <p className="sr-only" aria-live="polite">
        Loading MoneyWise
      </p>

      {/* Fading midnight control-room backdrop */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="ctrl-page-bg absolute inset-0"
      >
        <div className="ctrl-ambient-layer" />
      </div>

      {/* Skip Button (first focusable element in dialog) */}
      {mode === 'full' && (
        <div className="absolute top-4 right-4 z-30 sm:top-6 sm:right-8">
          <button
            ref={skipBtnRef}
            type="button"
            onClick={handleSkip}
            className="btn-secondary-ctrl min-h-[44px] rounded-lg bg-[var(--surface-2)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
          >
            Skip
          </button>
        </div>
      )}

      {/* Coin Stage (Stages 1 & 2) */}
      {mode === 'full' && (
        <div
          aria-hidden="true"
          className="coin-stage-3d pointer-events-none relative z-10 flex flex-col items-center justify-center"
        >
          <div
            ref={coinWrapperRef}
            className="coin-progress-filter relative flex items-center justify-center"
            style={
              {
                '--progress': 0,
                width: 'min(60vw, 320px)',
                height: 'min(60vw, 320px)',
              } as React.CSSProperties
            }
          >
            <div ref={coinTiltRef} className="h-full w-full">
              <svg
                viewBox="0 0 240 240"
                className="h-full w-full overflow-visible"
              >
                <defs>
                  {/* Single coin vector definition reused by intact coin and all 10 shards */}
                  <g id="mw-coin-artwork">
                    {/* Outer lime rim */}
                    <circle cx="120" cy="120" r="112" fill="var(--lime)" />
                    <circle
                      cx="120"
                      cy="120"
                      r="109"
                      fill="none"
                      stroke="var(--white)"
                      strokeOpacity="0.4"
                      strokeWidth="1.5"
                    />

                    {/* Fine edge ridges */}
                    {EDGE_TICKS.map((deg) => (
                      <line
                        key={deg}
                        x1="120"
                        y1="10"
                        x2="120"
                        y2="19"
                        stroke="var(--bg)"
                        strokeOpacity="0.55"
                        strokeWidth="2"
                        transform={`rotate(${deg} 120 120)`}
                      />
                    ))}

                    {/* Midnight coin face */}
                    <circle cx="120" cy="120" r="94" fill="var(--bg)" />

                    {/* Mint & lime concentric control-room rings */}
                    <circle
                      cx="120"
                      cy="120"
                      r="85"
                      fill="none"
                      stroke="var(--surface-2)"
                      strokeWidth="4"
                    />
                    <circle
                      cx="120"
                      cy="120"
                      r="81"
                      fill="none"
                      stroke="var(--mint)"
                      strokeOpacity="0.65"
                      strokeWidth="1.5"
                      strokeDasharray="3 4"
                    />
                    <circle
                      cx="120"
                      cy="120"
                      r="74"
                      fill="none"
                      stroke="var(--lime)"
                      strokeOpacity="0.85"
                      strokeWidth="1.5"
                    />

                    {/* Embossed ₹ symbol (emerald shadow + lime body + white highlight) */}
                    <path
                      d="M90 80 H152 M90 102 H152 M116 80 C138 80 144 96 138 112 C133 125 116 130 96 130 L144 174"
                      transform="translate(2, 2.5)"
                      fill="none"
                      stroke="var(--emerald)"
                      strokeOpacity="0.6"
                      strokeWidth="11"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M90 80 H152 M90 102 H152 M116 80 C138 80 144 96 138 112 C133 125 116 130 96 130 L144 174"
                      fill="none"
                      stroke="var(--lime)"
                      strokeWidth="11"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M90 80 H152 M90 102 H152 M116 80 C138 80 144 96 138 112 C133 125 116 130 96 130 L144 174"
                      transform="translate(-1, -1)"
                      fill="none"
                      stroke="var(--white)"
                      strokeOpacity="0.35"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>

                  {/* 10 asymmetric polygonal clip paths for shatter shards */}
                  {SHARD_POLYGONS.map((shard) => (
                    <clipPath key={shard.id} id={shard.id}>
                      <polygon points={shard.points} />
                    </clipPath>
                  ))}
                </defs>

                {/* Expanding lime glow ring on pulse */}
                <circle
                  ref={glowRingRef}
                  cx="120"
                  cy="120"
                  r="112"
                  fill="none"
                  stroke="var(--lime)"
                  strokeWidth="4"
                  style={{ opacity: 0, transformOrigin: '120px 120px' }}
                />

                {/* Intact coin */}
                <g ref={intactCoinRef}>
                  <use href="#mw-coin-artwork" />
                </g>

                {/* Lime crack lines along fracture seams */}
                <g ref={cracksGroupRef} style={{ opacity: 0 }}>
                  {CRACK_PATHS.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill="none"
                      stroke="var(--lime)"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </g>

                {/* 10 asymmetric shards reusing single <use href="#mw-coin-artwork" /> */}
                <g ref={shardsGroupRef} style={{ opacity: 0 }}>
                  {SHARD_POLYGONS.map((shard, idx) => (
                    <g
                      key={shard.id}
                      data-shard-index={idx}
                      clipPath={`url(#${shard.id})`}
                      style={{ transformOrigin: '120px 120px' }}
                    >
                      <use href="#mw-coin-artwork" />
                    </g>
                  ))}
                </g>
              </svg>
            </div>
          </div>

          {/* Monospace readiness counter */}
          <div
            className={`mt-5 flex flex-col items-center gap-1 transition-opacity duration-200 ${
              showCounter ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span className="font-mono text-sm font-bold text-[var(--lime)] tabular-nums">
              {percentText}%
            </span>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">
              OPENING YOUR LEDGER
            </span>
          </div>
        </div>
      )}

      {/* Stage 3 & 4: Wordmark Burst & FLIP Target */}
      {showWordmark && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center">
          <div
            ref={wordmarkWrapRef}
            className="relative inline-block max-w-full"
            style={{ transformOrigin: 'center center' }}
          >
            <h1
              ref={wordmarkNavyRef}
              aria-label="MoneyWise"
              className="font-sans font-black leading-none tracking-tight text-[var(--white)] whitespace-nowrap"
              style={{
                fontSize:
                  mode === 'returning'
                    ? 'clamp(2.4rem, 11vw, 5rem)'
                    : 'clamp(2.6rem, 13.8vw, 10.5rem)',
                textShadow: '0 0 36px rgba(198, 255, 61, 0.16)',
              }}
            >
              {LETTERS.map((char, idx) => (
                <span
                  key={`${char}-${idx}`}
                  data-letter={idx}
                  aria-hidden="true"
                  className="inline-block"
                  style={
                    mode === 'full' ? { opacity: 0 } : undefined
                  }
                >
                  {char}
                </span>
              ))}
            </h1>

            {/* Warm-white duplicate stacked identically for smooth crossfade onto sidebar/header logo target */}
            {mode === 'full' && (
              <span
                ref={wordmarkCreamRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 font-sans font-black leading-none tracking-tight text-[var(--white)] whitespace-nowrap"
                style={{
                  opacity: 0,
                  fontSize: 'clamp(2.6rem, 13.8vw, 10.5rem)',
                }}
              >
                MoneyWise
              </span>
            )}

            {/* Full-wordmark glowing lime underline (positioned outside flow so FLIP rect matches tight text box) */}
            <div
              ref={underlineRef}
              aria-hidden="true"
              className="absolute top-full right-0 left-0 mt-2 h-[3px] rounded-full bg-[var(--lime)] shadow-[var(--glow-lime)] sm:h-1"
              style={
                mode === 'full'
                  ? { transform: 'scaleX(0)', transformOrigin: 'center' }
                  : undefined
              }
            />
          </div>

          {/* Taglines (shown only during full burst, fade out before FLIP) */}
          {mode === 'full' && (
            <div
              ref={taglinesRef}
              className="mt-5 max-w-xl space-y-2 px-2"
              style={{ opacity: 0 }}
            >
              <p className="text-lg font-semibold text-[var(--white)] sm:text-2xl">
                Make Every Rupee Count.
              </p>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)] sm:text-xs">
                Your money. Your decisions. Your future.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
