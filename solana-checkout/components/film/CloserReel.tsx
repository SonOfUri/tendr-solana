'use client';

import { useEffect, useRef, useState } from 'react';
import { FIAT } from '@/lib/constants';
import { formatFiat, type FxRates } from '@/lib/fx';

type Step = 'adapt' | 'honest' | 'audience' | 'lockup' | 'hold';

const STEPS: { kind: Step; hold: number }[] = [
  { kind: 'adapt', hold: 8000 },
  { kind: 'honest', hold: 8000 },
  { kind: 'audience', hold: 5000 },
  { kind: 'lockup', hold: 7000 },
  { kind: 'hold', hold: 0 },
];

const REEL_MS = STEPS.reduce((sum, step) => sum + step.hold, 0);

const BUSINESSES = [
  {
    title: 'E-commerce',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M6 8h12l-1 11H7L6 8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M9 8V6.5A3 3 0 0 1 12 3.5 3 3 0 0 1 15 6.5V8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Fintech',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="3.5" y="6" width="17" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M3.5 10h17" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    title: 'Gaming',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M7 15.5 5 19l3.2-1.2L12 19l3.8-1.2L19 19l-2-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="4" y="8" width="16" height="8" rx="4" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 12h3M9.5 10.5v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Prediction',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M4 16.5 9 11l3.2 3.2L20 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14.5 7H20v5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
] as const;

export function CloserReel() {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [fiatIndex, setFiatIndex] = useState(0);
  const [rates, setRates] = useState<FxRates | null>(null);
  const [rateState, setRateState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const barRef = useRef<HTMLDivElement>(null);
  const step = STEPS[index] ?? STEPS[0]!;
  const fiat = FIAT[fiatIndex] ?? FIAT[0];

  useEffect(() => {
    let cancel = false;
    const load = async () => {
      for (let attempt = 0; attempt < 4 && !cancel; attempt += 1) {
        try {
          const res = await fetch('/api/fx');
          const data = (await res.json()) as { rates?: FxRates };
          if (data.rates) {
            if (!cancel) {
              setRates(data.rates);
              setRateState('ready');
            }
            return;
          }
        } catch {
          // The first request can miss while the rate route starts. Try again.
        }
        await new Promise((resolve) => window.setTimeout(resolve, 500));
      }
      if (!cancel) setRateState('missing');
    };
    void load();
    return () => {
      cancel = true;
    };
  }, []);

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

  useEffect(() => {
    if (!started || step.kind !== 'honest') return;
    setFiatIndex(0);
    let cursor = 0;
    const timer = window.setInterval(() => {
      cursor = (cursor + 1) % FIAT.length;
      setFiatIndex(cursor);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [started, step.kind]);

  const oneUsdc = rates ? formatFiat(1, fiat.code, fiat.symbol, rates) : '';

  return (
    <div className="film close-reel">
      {started ? <div className="film-bar" ref={barRef} /> : null}

      {started && step.kind === 'adapt' ? (
        <section className="film-card close-adapt" key="adapt">
          <p className="film-kicker rise">From checkout to settlement</p>
          <div className="close-flow rise film-d2">
            <span>Checkout</span>
            <i aria-hidden />
            <span>Settlement</span>
          </div>
          <div className="close-biz">
            {BUSINESSES.map((item, n) => (
              <article key={item.title} className={`close-biz-card rise film-d${n + 3}`}>
                <span>{item.icon}</span>
                <h2>{item.title}</h2>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {started && step.kind === 'honest' ? (
        <section className="film-card close-honest" key="honest">
          <article className="close-panel rise">
            <p className="film-kicker">
              <img src="/coingecko.svg" alt="" />
              CoinGecko
            </p>
            <div className="close-rate">
              <img src="/demo/assets/3408.png" alt="" />
              <strong>1 USDC</strong>
              <em>=</em>
              <b key={fiat.code}>{oneUsdc || 'Live rate'}</b>
            </div>
            <p>The price stays honest.</p>
          </article>
          <article className="close-panel close-stop rise film-d3">
            <p className="film-kicker">Solana</p>
            <div className="close-meter" aria-hidden>
              <i />
            </div>
            <h2>Thin market</h2>
            <p>This order does not fill.</p>
          </article>
        </section>
      ) : null}

      {started && step.kind === 'audience' ? (
        <section className="film-card close-audience" key="audience">
          <article className="rise">
            <p className="film-kicker">Built for</p>
            <h2>Developers</h2>
            <p>Widget · API · SDK</p>
          </article>
          <article className="rise film-d3">
            <p className="film-kicker">Designed for</p>
            <h2>Businesses</h2>
            <p>Checkout · Links · Invoices</p>
          </article>
        </section>
      ) : null}

      {started && (step.kind === 'lockup' || step.kind === 'hold') ? (
        <section className="film-card close-lockup" key="lockup">
          <div className="film-brand rise">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <h1 className="rise film-d2">
            One checkout.
            <br />
            Every way to pay.
          </h1>
          <p className="film-url rise film-d4">usetendr.tech</p>
        </section>
      ) : null}

      {!started ? (
        <div className="film-card film-start">
          <div className="film-brand">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <p>{rateState === 'loading' ? 'Getting the live CoinGecko rate.' : 'Checkout to settlement. Then the lockup.'}</p>
          <button type="button" onClick={() => setStarted(true)} disabled={rateState === 'loading'}>
            {rateState === 'loading' ? 'Loading the rate' : 'Play from the start'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
