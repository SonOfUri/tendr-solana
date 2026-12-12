'use client';

import { useEffect, useRef, useState } from 'react';
import { chainLogo } from '@/lib/chain-logos';
import { FIAT } from '@/lib/constants';
import { DEMO_KNOWN_ASSETS } from '@/lib/demo-assets';
import { formatFiat, fromUsd, type FxRates } from '@/lib/fx';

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
const ORDER_USD = 3;

type Step = 'rate' | 'network' | 'hold';

const STEPS: { kind: Step; hold: number }[] = [
  { kind: 'rate', hold: 18000 },
  { kind: 'network', hold: 12000 },
  { kind: 'hold', hold: 0 },
];

const REEL_MS = STEPS.reduce((sum, step) => sum + step.hold, 0);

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

function IconRow({ items, reverse }: { items: { src: string; name: string }[]; reverse?: boolean }) {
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

export function PriceReel() {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [fiatIndex, setFiatIndex] = useState(0);
  const [rates, setRates] = useState<FxRates | null>(null);
  const [rateState, setRateState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const barRef = useRef<HTMLDivElement>(null);
  const assetCount = useRef<HTMLElement>(null);
  const chainCount = useRef<HTMLElement>(null);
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
    if (!started || step.kind !== 'rate') return;
    setFiatIndex(0);
    let cursor = 0;
    const timer = window.setInterval(() => {
      cursor = (cursor + 1) % FIAT.length;
      setFiatIndex(cursor);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [started, step.kind]);

  useEffect(() => {
    if (!started || step.kind !== 'network') return;
    if (assetCount.current) countTo(assetCount.current, 234);
    if (chainCount.current) countTo(chainCount.current, 39);
  }, [started, step.kind]);

  const oneUsdc = formatFiat(1, fiat.code, fiat.symbol, rates);
  const cart = formatFiat(ORDER_USD, fiat.code, fiat.symbol, rates);
  const usdcAmount = fromUsd(ORDER_USD, 'USD', rates).toFixed(2);
  const assetRowA = ASSETS.filter((_, i) => i % 2 === 0).map((asset) => ({ src: asset.logoSrc, name: asset.symbol }));
  const assetRowB = ASSETS.filter((_, i) => i % 2 === 1).map((asset) => ({ src: asset.logoSrc, name: asset.symbol }));
  const chainRow = CHAINS.map((chain) => ({ src: chain.logoSrc, name: chain.name }));

  return (
    <div className="film price-reel">
      {started ? <div className="film-bar" ref={barRef} /> : null}

      {started && step.kind === 'rate' ? (
        <section className="film-card price-rate" key="rate">
          <p className="film-kicker rise">
            <img src="/coingecko.svg" alt="" />
            CoinGecko
          </p>
          <div className="price-equation rise film-d2">
            <div className="price-token">
              <img src="/demo/assets/3408.png" alt="" />
              <strong>1 USDC</strong>
            </div>
            <span className="price-eq" aria-hidden>
              =
            </span>
            <div className="price-fiat" key={fiat.code}>
              <img src={`/flags/${fiat.flag}.svg`} alt="" />
              <strong>{oneUsdc}</strong>
              <em>{fiat.code}</em>
            </div>
          </div>
          <div className="price-cart rise film-d3">
            <span>Cart</span>
            <b key={fiat.code}>{cart}</b>
            <span className="price-arrow" aria-hidden>
              →
            </span>
            <img src="/demo/assets/3408.png" alt="" />
            <b>{usdcAmount} USDC</b>
          </div>
          <p className="price-live rise film-d4">A live rate. Not a fixed guess.</p>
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
          <p className="cap-settle rise film-d4">They choose what works for them.</p>
        </section>
      ) : null}

      {!started ? (
        <div className="film-card film-start">
          <div className="film-brand">
            <img src="/tendr-logo.png" alt="" />
            <strong>Tendr</strong>
          </div>
          <p>{rateState === 'loading' ? 'Getting the live CoinGecko rate.' : 'CoinGecko prices the order. Then every asset and chain.'}</p>
          <button type="button" onClick={() => setStarted(true)} disabled={rateState === 'loading'}>
            {rateState === 'loading' ? 'Loading the rate' : 'Play from the start'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
