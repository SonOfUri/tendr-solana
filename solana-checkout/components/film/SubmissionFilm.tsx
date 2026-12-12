'use client';

import { useEffect, useRef, useState } from 'react';
import { DemoStatusCard } from '@/components/demo/DemoStatusCard';
import { getDemo } from '@/lib/demo';

type Step =
  | { kind: 'intro' | 'tagline' | 'landing' | 'stats' | 'prices' | 'pool' | 'confirming' | 'success' | 'end'; hold: number }
  | { kind: 'demo'; action: 'cart' | 'ngn' | 'usd' | 'checkout' | 'assets' | 'transfer'; hold: number };

const STEPS: Step[] = [
  { kind: 'intro', hold: 10000 },
  { kind: 'tagline', hold: 8000 },
  { kind: 'landing', hold: 26000 },
  { kind: 'stats', hold: 9000 },
  { kind: 'demo', action: 'cart', hold: 11000 },
  { kind: 'demo', action: 'ngn', hold: 8000 },
  { kind: 'demo', action: 'usd', hold: 7000 },
  { kind: 'prices', hold: 11000 },
  { kind: 'demo', action: 'checkout', hold: 14000 },
  { kind: 'demo', action: 'assets', hold: 9000 },
  { kind: 'pool', hold: 22000 },
  { kind: 'demo', action: 'transfer', hold: 9000 },
  { kind: 'confirming', hold: 8000 },
  { kind: 'success', hold: 9000 },
  { kind: 'end', hold: 0 },
];

const ecommerce = getDemo('ecommerce')!;
const FILM_MS = 3 * 60 * 1000;
const RING = 2 * Math.PI * 18;

function formatLeft(ms: number) {
  const left = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(left / 60);
  const s = left % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function labeled(doc: Document, label: string) {
  const nodes = [...doc.querySelectorAll('button, [role="tab"]')];
  return nodes.find((node) => (node.textContent || '').replace(/\s+/g, ' ').trim() === label) ?? null;
}

function selected(doc: Document, label: string) {
  return labeled(doc, label)?.getAttribute('aria-selected') === 'true';
}

function press(node: Element | null) {
  if (!node) return;
  const key = Object.keys(node).find((item) => item.startsWith('__reactProps'));
  const props = key ? (node as unknown as Record<string, { onClick?: () => void }>)[key] : undefined;
  if (typeof props?.onClick === 'function') {
    props.onClick();
    return;
  }
  if ('click' in node && typeof node.click === 'function') node.click();
}

function runDemo(frame: HTMLIFrameElement | null, action: 'cart' | 'ngn' | 'usd' | 'checkout' | 'assets' | 'transfer') {
  const doc = frame?.contentDocument;
  if (!doc || action === 'cart') return;
  if (action === 'ngn' && !selected(doc, 'NGN')) press(labeled(doc, 'NGN'));
  if (action === 'usd' && !selected(doc, 'USD')) press(labeled(doc, 'USD'));
  if (action === 'checkout' && !doc.querySelector('.demo-checkout-overlay')) {
    if (!selected(doc, 'USD')) {
      press(labeled(doc, 'USD'));
      return;
    }
    const pay = labeled(doc, 'Continue to Payment');
    if (pay && !('disabled' in pay && pay.disabled)) press(pay);
  }
  if (action === 'assets' && !doc.querySelector('.demo-asset-modal')) {
    press(doc.querySelector('.demo-asset-trigger'));
  }
  if (action === 'transfer') {
    press(doc.querySelector('.demo-asset-modal-close'));
    const transfer = labeled(doc, 'Transfer');
    if (transfer?.getAttribute('aria-selected') !== 'true') press(transfer);
  }
}

function countTo(el: HTMLElement, target: number) {
  const t0 = performance.now();
  const ms = 1200;
  function frame(now: number) {
    const p = Math.min(1, (now - t0) / ms);
    const eased = 1 - (1 - p) ** 3;
    el.textContent = Math.round(target * eased).toLocaleString('en-US');
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function SubmissionFilm() {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const demoRef = useRef<HTMLIFrameElement>(null);
  const assetCount = useRef<HTMLElement>(null);
  const chainCount = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const step = STEPS[index] ?? STEPS[0]!;
  const showDemo = started && step.kind === 'demo';
  const showLanding = started && step.kind === 'landing';
  const showCard = started && step.kind !== 'demo' && step.kind !== 'landing';

  useEffect(() => {
    if (!started) return;
    const startedAt = performance.now();
    let timer = 0;
    let raf = 0;
    const paint = (elapsed: number) => {
      const p = Math.min(1, elapsed / FILM_MS);
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING * (1 - p));
      if (timeRef.current) timeRef.current.textContent = formatLeft(FILM_MS - elapsed);
    };
    const frame = () => {
      const elapsed = performance.now() - startedAt;
      paint(elapsed);
      if (elapsed < FILM_MS) raf = requestAnimationFrame(frame);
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
    timer = window.setInterval(tick, 250);
    return () => {
      window.clearInterval(timer);
      cancelAnimationFrame(raf);
    };
  }, [started]);

  useEffect(() => {
    if (!started) return;
    if (step.kind === 'stats') {
      if (assetCount.current) countTo(assetCount.current, 234);
      if (chainCount.current) countTo(chainCount.current, 39);
    }
    if (step.kind !== 'demo' || step.action === 'cart') return;
    const action = step.action;
    const attempt = () => runDemo(demoRef.current, action);
    attempt();
    const timer = window.setInterval(attempt, 500);
    return () => window.clearInterval(timer);
  }, [started, index, step]);

  function begin() {
    setIndex(0);
    setStarted(true);
  }

  return (
    <div className="film">
      <iframe
        ref={demoRef}
        className="film-web"
        title="Tendr checkout"
        src="/?record=1"
        style={{ visibility: showDemo ? 'visible' : 'hidden' }}
      />
      {showLanding ? (
        <div className="film-landing on">
          <iframe title="Tendr" src="https://usetendr.tech" />
        </div>
      ) : null}

      {showCard && step.kind === 'intro' ? (
        <section className="film-card" key="intro">
          <div className="film-brand rise">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <p className="film-sub rise film-d2">Universal payment infrastructure.</p>
        </section>
      ) : null}

      {showCard && step.kind === 'tagline' ? (
        <section className="film-card" key="tagline">
          <p className="film-kicker rise">One checkout</p>
          <h1 className="rise film-d2">Every way<br />to pay.</h1>
        </section>
      ) : null}

      {showCard && step.kind === 'stats' ? (
        <section className="film-card" key="stats">
          <p className="film-kicker rise">Supported today</p>
          <div className="film-stats">
            <div className="film-stat rise film-d2">
              <b ref={assetCount}>0</b>
              <span>assets</span>
            </div>
            <div className="film-stat rise film-d3">
              <b ref={chainCount}>0</b>
              <span>chains</span>
            </div>
          </div>
        </section>
      ) : null}

      {showCard && step.kind === 'prices' ? (
        <section className="film-card" key="prices">
          <p className="film-kicker rise">CoinGecko</p>
          <h1 className="rise film-d2">Prices the order.</h1>
          <p className="film-sub rise film-d3">The store’s currency becomes the USDC amount the payment must settle.</p>
          <div className="film-pills" aria-hidden="true">
            {['USD', 'NGN', 'EUR', 'GBP', 'CAD', 'AUD', 'MYR', 'PHP'].map((code, n) => (
              <i key={code} className={`film-d${Math.min(n + 3, 8)}`}>{code}</i>
            ))}
          </div>
          <p className="film-with rise film-d8">
            <img src="/coingecko.svg" alt="" />
            Live rate. Not a fixed guess.
          </p>
        </section>
      ) : null}

      {showCard && step.kind === 'pool' ? (
        <section className="film-card" key="pool">
          <p className="film-kicker rise">CoinGecko</p>
          <h1 className="rise film-d2">Checks the pool.</h1>
          <p className="film-sub rise film-d3">A Solana token other than USDC is allowed only when all four are true.</p>
          <ul className="film-rules">
            {[
              'CoinGecko has a market',
              'The pool holds at least $5,000',
              'The order is at most 5% of that pool',
              'The token traded in the last day',
            ].map((rule, n) => (
              <li key={rule} className={`film-d${n + 4}`}>
                <span className="film-tick" aria-hidden="true">✓</span>
                {rule}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {showCard && (step.kind === 'confirming' || step.kind === 'success') ? (
        <div className="film-card film-status" key={step.kind}>
          <DemoStatusCard
            variant={step.kind === 'confirming' ? 'confirming' : 'success'}
            skin="ecommerce"
            merchantName={ecommerce.branding.defaultName}
            merchantLogoUrl={ecommerce.branding.defaultLogoUrl}
            payEyebrow={ecommerce.branding.payEyebrow}
            amountLabel="$3.00"
            successHint={ecommerce.successHint}
            confirmStep={2}
          />
        </div>
      ) : null}

      {showCard && step.kind === 'end' ? (
        <section className="film-card" key="end">
          <div className="film-brand rise">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <h1 className="rise film-d2" style={{ fontSize: 'clamp(2.4rem, 5vw, 4.2rem)', marginTop: '1.5rem' }}>
            One checkout.
            <br />
            Every way to pay.
          </h1>
          <p className="film-url rise film-d4">usetendr.tech</p>
        </section>
      ) : null}

      {started ? (
        <>
          <div className="film-bar" ref={barRef} />
          <div className="film-clock" aria-hidden="true">
            <svg viewBox="0 0 44 44">
              <circle className="film-clock-track" cx="22" cy="22" r="18" />
              <circle
                ref={ringRef}
                className="film-clock-ring"
                cx="22"
                cy="22"
                r="18"
                strokeDasharray={RING}
                strokeDashoffset={RING}
              />
            </svg>
            <span ref={timeRef}>3:00</span>
          </div>
        </>
      ) : null}

      {!started ? (
        <div className="film-card film-start">
          <div className="film-brand">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <p>Full submission film. It plays straight through.</p>
          <button type="button" onClick={begin}>
            Play from the start
          </button>
        </div>
      ) : null}
    </div>
  );
}
