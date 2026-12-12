'use client';

import { useCallback, useEffect, useState } from 'react';
import { Checkout, type CheckoutLaunch } from '@/app/checkout';
import { DEMOS, type DemoSlug } from '@/lib/demo';
import { fiatOf } from '@/lib/constants';
import { formatFiat, fromUsd, type FxRates } from '@/lib/fx';
import { isPublicKey } from '@/lib/solana';
import type { CartPricing } from './EcommerceCart';
import { CodePanel } from './CodePanel';
import { DemoFlowStepper, type DemoFlowStage } from './DemoFlowStepper';
import { DraggablePanel } from './DraggablePanel';
import { CurrencyToggle } from './CurrencyToggle';
import { ScenarioCard } from './ScenarioCards';
import { ScenarioToggle } from './ScenarioToggle';

type ViewMode = 'component' | 'code';
type ThemeMode = 'light' | 'dark';

const MERCHANT_KEY = 'tendr-hackathon-merchant';
const CURRENCY_KEY = 'tendr-hackathon-currencies';
const PRICE_KEY = 'tendr-hackathon-prices';

type PriceDrafts = {
  puffer: string;
  beige: string;
  fintech: string;
  gaming: string;
  prediction: string;
};

const DEFAULT_PRICES: PriceDrafts = {
  puffer: '999',
  beige: '1200',
  fintech: '20.00',
  gaming: '9.99',
  prediction: '25.00',
};

function parseUsd(value: string): number | null {
  const trimmed = value.trim().replace(/\.$/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const amount = Number(trimmed);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100) / 100;
}

function priceOf(drafts: PriceDrafts, key: keyof PriceDrafts): number {
  return parseUsd(drafts[key]) ?? parseUsd(DEFAULT_PRICES[key]) ?? 0;
}

const DEFAULT_CURRENCY: Record<DemoSlug, string> = {
  ecommerce: 'USD',
  fintech: 'NGN',
  gaming: 'EUR',
  'prediction-markets': 'GBP',
};

export function Playground() {
  const [slug, setSlug] = useState<DemoSlug>('ecommerce');
  const [view, setView] = useState<ViewMode>('component');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [error, setError] = useState<string | null>(null);
  const [accordionOpen, setAccordionOpen] = useState(true);
  const [checkout, setCheckout] = useState<CheckoutLaunch | null>(null);
  const [paid, setPaid] = useState(false);
  const [settledHint, setSettledHint] = useState<string | null>(null);
  const [cartPricing, setCartPricing] = useState<CartPricing | null>(null);
  const [merchant, setMerchant] = useState('');
  const [currencies, setCurrencies] = useState<Record<DemoSlug, string>>(DEFAULT_CURRENCY);
  const [priceDrafts, setPriceDrafts] = useState<PriceDrafts>(DEFAULT_PRICES);
  const [rates, setRates] = useState<FxRates | null>(null);

  const demo = DEMOS.find((item) => item.slug === slug) ?? DEMOS[0]!;
  const currency = currencies[slug] ?? 'USD';
  const fiat = fiatOf(currency);
  const symbol = fiat?.symbol ?? '$';
  const flowStage: DemoFlowStage = paid ? 'settled' : checkout ? 'checkout' : settledHint ? 'settled' : 'idle';
  const puffer = priceOf(priceDrafts, 'puffer');
  const beige = priceOf(priceDrafts, 'beige');
  const scenarioUsd =
    slug === 'fintech'
      ? priceOf(priceDrafts, 'fintech')
      : slug === 'gaming'
        ? priceOf(priceDrafts, 'gaming')
        : slug === 'prediction-markets'
          ? priceOf(priceDrafts, 'prediction')
          : puffer + beige + 1;
  const usdBase = slug === 'ecommerce' && cartPricing ? Number(cartPricing.total) : scenarioUsd;
  const priced = currency === 'USD' || rates ? fromUsd(usdBase, currency, rates) : null;
  const payAmount = priced === null ? '' : priced.toFixed(2);
  const formatUsd = useCallback((usd: number) => formatFiat(usd, currency, symbol, rates), [currency, symbol, rates]);
  const amountInCurrency = useCallback(
    (usd: number) => (currency !== 'USD' && !rates ? Number.NaN : fromUsd(usd, currency, rates)),
    [currency, rates],
  );

  useEffect(() => {
    const savedMerchant = window.localStorage.getItem(MERCHANT_KEY);
    if (savedMerchant) setMerchant(savedMerchant);
    const savedCurrencies = window.localStorage.getItem(CURRENCY_KEY);
    if (savedCurrencies) {
      try {
        const parsed = JSON.parse(savedCurrencies) as Partial<Record<DemoSlug, string>>;
        setCurrencies((current) => ({ ...current, ...parsed }));
      } catch {
        window.localStorage.removeItem(CURRENCY_KEY);
      }
    }
    const savedPrices = window.localStorage.getItem(PRICE_KEY);
    if (!savedPrices) return;
    try {
      const parsed = JSON.parse(savedPrices) as Partial<PriceDrafts>;
      setPriceDrafts((current) => {
        const next = { ...current };
        (Object.keys(DEFAULT_PRICES) as (keyof PriceDrafts)[]).forEach((key) => {
          if (typeof parsed[key] === 'string') next[key] = parsed[key];
        });
        return next;
      });
    } catch {
      window.localStorage.removeItem(PRICE_KEY);
    }
  }, []);

  useEffect(() => {
    let cancel = false;
    void fetch('/api/fx')
      .then((res) => res.json())
      .then((data: { rates?: FxRates; error?: string }) => {
        if (cancel) return;
        if (!data.rates) {
          setError(data.error || 'CoinGecko could not convert these prices.');
          return;
        }
        setRates(data.rates);
      })
      .catch(() => {
        if (!cancel) setError('CoinGecko could not convert these prices.');
      });
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    const urls = [
      '/demo/kane.webp',
      '/demo/mbappe.webp',
      '/demo/puffer-jacket.webp',
      '/demo/beige-coat.webp',
      ...DEMOS.map((item) => item.branding.defaultLogoUrl),
    ];
    for (const src of urls) {
      const img = new Image();
      img.src = src;
    }
  }, []);

  const onCartPricingChange = useCallback((pricing: CartPricing) => {
    setCartPricing(pricing);
  }, []);

  function saveMerchant(value: string) {
    setMerchant(value);
    window.localStorage.setItem(MERCHANT_KEY, value);
  }

  function savePrice(key: keyof PriceDrafts, value: string) {
    setPriceDrafts((current) => {
      const next = { ...current, [key]: value };
      window.localStorage.setItem(PRICE_KEY, JSON.stringify(next));
      return next;
    });
  }

  function saveCurrency(code: string) {
    setCurrencies((current) => {
      const next = { ...current, [slug]: code };
      window.localStorage.setItem(CURRENCY_KEY, JSON.stringify(next));
      return next;
    });
  }

  const startCheckout = useCallback(
    (amount?: string) => {
      const address = merchant.trim();
      if (currency !== 'USD' && !rates) {
        setError('Still getting the CoinGecko rate.');
        return;
      }
      if (!isPublicKey(address)) {
        setAccordionOpen(true);
        setError('Paste the Solana address that receives USDC.');
        return;
      }
      setError(null);
      setPaid(false);
      setSettledHint(null);
      setView('component');
      const usd = Number(amount ?? usdBase);
      setCheckout({
        amount: fromUsd(usd, currency, rates).toFixed(2),
        currency,
        merchant: address,
        eyebrow: demo.branding.payEyebrow,
        title: demo.productName,
        logoUrl: demo.branding.defaultLogoUrl,
        skin: demo.slug,
        merchantName: demo.branding.defaultName,
        successHint: demo.successHint,
      });
    },
    [
      currency,
      demo.branding.defaultLogoUrl,
      demo.branding.defaultName,
      demo.branding.payEyebrow,
      demo.productName,
      demo.slug,
      demo.successHint,
      merchant,
      rates,
      usdBase,
    ],
  );

  return (
    <div className="demo-playground" data-theme={theme} data-scenario={slug}>
      <section className="demo-canvas" aria-label="Demo canvas">
        <div className="demo-canvas-chrome">
          <div className="demo-view-toggle" role="group" aria-label="View mode">
            <button type="button" aria-pressed={view === 'component'} onClick={() => setView('component')}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                <path d="M3 2.5 9 6 3 9.5V2.5Z" fill="currentColor" />
              </svg>
              Component
            </button>
            <button type="button" aria-pressed={view === 'code'} onClick={() => setView('code')}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                <path
                  d="M5 3.5 2.5 7 5 10.5M9 3.5 11.5 7 9 10.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Code
            </button>
          </div>
          <button
            type="button"
            className="demo-theme-toggle"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-pressed={theme === 'dark'}
            onClick={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M21 14.3A8.5 8.5 0 1 1 9.7 3 7 7 0 0 0 21 14.3Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
                <path
                  d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>

        <div className="demo-stage">
          <DraggablePanel key={`component-${demo.slug}`} kind="component" visible={view === 'component' && !checkout} anchor="center">
            <ScenarioCard
              demo={demo}
              busy={false}
              symbol={symbol}
              usd={scenarioUsd}
              cartPrices={{ puffer, beige }}
              formatUsd={formatUsd}
              amountInCurrency={amountInCurrency}
              onFund={startCheckout}
              onCartPricingChange={onCartPricingChange}
            />
          </DraggablePanel>
          <DraggablePanel key={`code-${demo.slug}`} kind="code" visible={view === 'code' && !checkout} anchor="top">
            <CodePanel demo={demo} />
          </DraggablePanel>
        </div>

        {checkout ? (
          <Checkout
            launch={{ ...checkout, currency, amount: payAmount }}
            onClose={() => {
              setCheckout(null);
              if (paid) setSettledHint(demo.successHint);
            }}
            onCurrency={saveCurrency}
            onPaid={() => setPaid(true)}
          />
        ) : null}
      </section>

      <aside className="demo-sidebar">
        <div className="demo-sidebar-top">
          <p className="demo-sidebar-label">Usecases</p>
          <ScenarioToggle
            value={slug}
            onChange={(next) => {
              setSlug(next);
              setError(null);
              setSettledHint(null);
              setPaid(false);
              setCheckout(null);
              setCartPricing(null);
            }}
          />
        </div>

        <div className="demo-sidebar-body">
          <DemoFlowStepper
            key={demo.slug}
            demo={demo}
            stage={flowStage}
            entityName={demo.branding.defaultName}
            entityLogoUrl={demo.branding.defaultLogoUrl}
            amount={payAmount || '…'}
            symbol={symbol}
            discountLabel={slug === 'ecommerce' && cartPricing?.discountOn ? 'TENDR · 25% off' : null}
          />
          {settledHint ? <p className="demo-sidebar-note">{settledHint}</p> : null}
          {error ? (
            <p className="demo-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="demo-sidebar-footer">
          <button
            type="button"
            className="demo-accordion-trigger"
            aria-expanded={accordionOpen}
            onClick={() => setAccordionOpen((open) => !open)}
          >
            Customize experience
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              aria-hidden
              style={{ transform: accordionOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 180ms ease' }}
            >
              <path d="M4 6.5 8 10.5 12 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          </button>
          <div className="demo-accordion-panel" hidden={!accordionOpen}>
            <div className="demo-field">
              <label id="demo-currency-label">Currency for {demo.shortTitle}</label>
              <CurrencyToggle value={currency} onChange={saveCurrency} />
            </div>
            {slug === 'ecommerce' ? (
              <>
                <div className="demo-field">
                  <label htmlFor="price-puffer">Puffer jacket (USD)</label>
                  <input
                    id="price-puffer"
                    inputMode="decimal"
                    value={priceDrafts.puffer}
                    onChange={(event) => savePrice('puffer', event.target.value)}
                  />
                </div>
                <div className="demo-field">
                  <label htmlFor="price-beige">Women jacket (USD)</label>
                  <input
                    id="price-beige"
                    inputMode="decimal"
                    value={priceDrafts.beige}
                    onChange={(event) => savePrice('beige', event.target.value)}
                  />
                </div>
              </>
            ) : (
              <div className="demo-field">
                <label htmlFor="price-scenario">
                  {slug === 'fintech' ? 'Amount (USD)' : slug === 'gaming' ? 'Skin price (USD)' : 'Stake (USD)'}
                </label>
                <input
                  id="price-scenario"
                  inputMode="decimal"
                  value={priceDrafts[slug === 'fintech' ? 'fintech' : slug === 'gaming' ? 'gaming' : 'prediction']}
                  onChange={(event) =>
                    savePrice(slug === 'fintech' ? 'fintech' : slug === 'gaming' ? 'gaming' : 'prediction', event.target.value)
                  }
                />
              </div>
            )}
            <p className="demo-price-note">US dollars. The currency above converts these prices.</p>
            <div className="demo-field">
              <label htmlFor="demo-merchant">Solana address that receives USDC</label>
              <input
                id="demo-merchant"
                value={merchant}
                onChange={(event) => saveMerchant(event.target.value)}
                placeholder="Your wallet address"
                spellCheck={false}
                autoComplete="off"
              />
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
