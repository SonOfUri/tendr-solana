'use client';

import { useEffect, useRef, useState } from 'react';

type Step = 'developers' | 'platforms' | 'hold';

const STEPS: { kind: Step; hold: number }[] = [
  { kind: 'developers', hold: 9000 },
  { kind: 'platforms', hold: 11000 },
  { kind: 'hold', hold: 0 },
];

const REEL_MS = STEPS.reduce((sum, step) => sum + step.hold, 0);

const OPTIONS = [
  {
    title: 'Checkout widget',
    detail: 'Drop it into the page',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M3 9h18M8 13.5h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'API',
    detail: 'Talk to Tendr directly',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M8 8.5 4.5 12 8 15.5M16 8.5 19.5 12 16 15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'SDK',
    detail: 'Build it in your stack',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 3.5 19 7.5v9L12 20.5 5 16.5v-9L12 3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M12 12 19 7.5M12 12v8.5M12 12 5 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    ),
  },
] as const;

export function DevelopersReel() {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const step = STEPS[index] ?? STEPS[0]!;

  useEffect(() => {
    if (!started) return;
    const startedAt = performance.now();
    let timer = 0;
    let raf = 0;
    const paint = (elapsed: number) => {
      const p = Math.min(1, elapsed / REEL_MS);
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    const frame = () => {
      const elapsed = performance.now() - startedAt;
      paint(elapsed);
      if (elapsed < REEL_MS) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const tick = () => {
      const elapsed = performance.now() - startedAt;
      let acc = 0;
      let next = STEPS.length - 1;
      for (let i = 0; i < STEPS.length; i++) {
        const hold = STEPS[i]!.hold;
        if (hold === 0) {
          next = i;
          break;
        }
        acc += hold;
        if (elapsed < acc) {
          next = i;
          break;
        }
      }
      setIndex((current) => (current === next ? current : next));
      if (next === STEPS.length - 1) window.clearInterval(timer);
    };
    timer = window.setInterval(tick, 200);
    return () => {
      window.clearInterval(timer);
      cancelAnimationFrame(raf);
    };
  }, [started]);

  return (
    <div className="film dev-reel">
      {started ? <div className="film-bar" ref={barRef} /> : null}

      {started && step.kind === 'developers' ? (
        <section className="film-card dev-developers" key="developers">
          <p className="film-kicker rise">For developers</p>
          <div className="dev-cards">
            {OPTIONS.map((item, n) => (
              <article key={item.title} className={`dev-card rise film-d${n + 2}`}>
                <span className="dev-card-icon">{item.icon}</span>
                <h2>{item.title}</h2>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {started && (step.kind === 'platforms' || step.kind === 'hold') ? (
        <section className="film-card dev-platforms" key="platforms">
          <p className="film-kicker rise">For existing stores</p>
          <div className="dev-platforms-row">
            <article className="dev-platform rise film-d2">
              <img src="/plugins/woocommerce.svg" alt="" />
              <h2>WooCommerce</h2>
              <p>Available now</p>
            </article>
            <article className="dev-platform dev-platform-soon rise film-d4">
              <img src="/plugins/shopify.svg" alt="" />
              <h2>Shopify</h2>
              <p>Coming soon</p>
            </article>
          </div>
        </section>
      ) : null}

      {!started ? (
        <div className="film-card film-start">
          <div className="film-brand">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <p>Developers. WooCommerce. Shopify.</p>
          <button type="button" onClick={() => setStarted(true)}>
            Play from the start
          </button>
        </div>
      ) : null}
    </div>
  );
}
