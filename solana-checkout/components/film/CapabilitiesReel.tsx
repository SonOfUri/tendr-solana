'use client';

import { useEffect, useRef, useState } from 'react';
import { chainLogo } from '@/lib/chain-logos';
import { DEMO_KNOWN_ASSETS } from '@/lib/demo-assets';

const CHAIN_IDS = [
  'eth',
  'btc',
  'sol',
  'base',
  'arb',
  'near',
  'bsc',
  'op',
  'pol',
  'avax',
  'tron',
  'ton',
  'sui',
  'aptos',
  'gnosis',
  'doge',
  'xrp',
  'ltc',
  'bch',
  'stellar',
  'cardano',
  'dash',
  'zec',
  'bera',
  'scroll',
  'starknet',
  'monad',
  'aleo',
  'plasma',
  'hypercore',
  'hood',
  'movement',
  'fogo',
  'abs',
  'xlayer',
  'adi',
] as const;

const CHAINS = CHAIN_IDS.map((id) => chainLogo(id)).filter((chain) => chain.logoSrc);
const ASSETS = DEMO_KNOWN_ASSETS.filter((asset) => asset.logoSrc);

type Step = 'infra' | 'capabilities' | 'network' | 'hold';

const STEPS: { kind: Step; hold: number }[] = [
  { kind: 'infra', hold: 6000 },
  { kind: 'capabilities', hold: 8000 },
  { kind: 'network', hold: 12000 },
  { kind: 'hold', hold: 0 },
];

const REEL_MS = STEPS.reduce((sum, step) => sum + step.hold, 0);

const CAPABILITIES = [
  {
    title: 'Checkout',
    detail: 'Customizable for the store',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M3 9.5h18" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    title: 'Payment links',
    detail: 'A link for any amount',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M10 13a5 5 0 0 0 7.07.07l1.41-1.41a5 5 0 0 0-7.07-7.07L10 6"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M14 11a5 5 0 0 0-7.07-.07L5.5 12.34a5 5 0 0 0 7.07 7.07L14 18"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    title: 'Invoices',
    detail: 'Send one, get paid',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M7 3.5h8l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-10.5A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path d="M15 3.5V8h4.5M8.5 12.5h7M8.5 16h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
] as const;

function countTo(el: HTMLElement, target: number) {
  const t0 = performance.now();
  const ms = 1100;
  function frame(now: number) {
    const p = Math.min(1, (now - t0) / ms);
    const eased = 1 - (1 - p) ** 3;
    el.textContent = Math.round(target * eased).toLocaleString('en-US');
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function IconRow({
  items,
  reverse,
}: {
  items: { src: string; name: string }[];
  reverse?: boolean;
}) {
  const loop = [...items, ...items];
  return (
    <div className={`cap-marquee${reverse ? ' cap-marquee-reverse' : ''}`}>
      <div className="cap-track">
        {loop.map((item, index) => (
          <img key={`${item.name}-${index}`} src={item.src} alt="" title={item.name} />
        ))}
      </div>
    </div>
  );
}

export function CapabilitiesReel() {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const assetCount = useRef<HTMLElement>(null);
  const chainCount = useRef<HTMLElement>(null);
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

  useEffect(() => {
    if (!started || step.kind !== 'network') return;
    if (assetCount.current) countTo(assetCount.current, 234);
    if (chainCount.current) countTo(chainCount.current, 39);
  }, [started, step.kind]);

  const assetRowA = ASSETS.filter((_, i) => i % 2 === 0).map((asset) => ({ src: asset.logoSrc, name: asset.symbol }));
  const assetRowB = ASSETS.filter((_, i) => i % 2 === 1).map((asset) => ({ src: asset.logoSrc, name: asset.symbol }));
  const chainRow = CHAINS.map((chain) => ({ src: chain.logoSrc, name: chain.name }));

  return (
    <div className="film cap-reel">
      {started ? <div className="film-bar" ref={barRef} /> : null}

      {started && step.kind === 'infra' ? (
        <section className="film-card" key="infra">
          <div className="film-brand rise">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <p className="film-kicker rise film-d2">One infrastructure</p>
          <h1 className="rise film-d3">
            Every way
            <br />
            to get paid.
          </h1>
        </section>
      ) : null}

      {started && step.kind === 'capabilities' ? (
        <section className="film-card cap-capabilities" key="capabilities">
          <p className="film-kicker rise">For businesses</p>
          <div className="cap-cards">
            {CAPABILITIES.map((item, n) => (
              <article key={item.title} className={`cap-card rise film-d${n + 2}`}>
                <span className="cap-card-icon">{item.icon}</span>
                <h2>{item.title}</h2>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {started && (step.kind === 'network' || step.kind === 'hold') ? (
        <section className="cap-network" key="network">
          <div className="cap-stats">
            <div className="rise">
              <b ref={assetCount}>0</b>
              <span>assets</span>
            </div>
            <div className="rise film-d2">
              <b ref={chainCount}>0</b>
              <span>chains</span>
            </div>
          </div>
          <IconRow items={assetRowA} />
          <IconRow items={assetRowB} reverse />
          <IconRow items={chainRow} />
          <p className="cap-settle rise film-d4">Settle in the asset and network you choose.</p>
        </section>
      ) : null}

      {!started ? (
        <div className="film-card film-start">
          <div className="film-brand">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <p>Capabilities. Assets. Chains.</p>
          <button type="button" onClick={() => setStarted(true)}>
            Play from the start
          </button>
        </div>
      ) : null}
    </div>
  );
}
