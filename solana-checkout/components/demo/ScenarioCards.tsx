'use client';

import type { DemoDefinition } from '@/lib/demo';
import { DemoButtonLabel } from './DemoButtonLabel';
import { EcommerceCart, type CartItemPrices, type CartPricing } from './EcommerceCart';
import { GamingStore } from './GamingStore';
import { PredictionMarket } from './PredictionMarket';

type Props = {
  demo: DemoDefinition;
  busy: boolean;
  symbol: string;
  usd: number;
  cartPrices: CartItemPrices;
  formatUsd: (usd: number) => string;
  amountInCurrency: (usd: number) => number;
  onFund: (amount?: string) => void;
  onCartPricingChange?: (pricing: CartPricing) => void;
};

function Money({ amount, symbol }: { amount: number; symbol: string }) {
  if (!Number.isFinite(amount)) return <p className="demo-card-amount">{symbol}…</p>;
  const [whole, fraction = '00'] = amount.toFixed(2).split('.');
  return (
    <p className="demo-card-amount">
      {symbol}
      {Number(whole).toLocaleString('en-US')}
      <span>.{fraction}</span>
    </p>
  );
}

export function ScenarioCard({
  demo,
  busy,
  symbol,
  usd,
  cartPrices,
  formatUsd,
  amountInCurrency,
  onFund,
  onCartPricingChange,
}: Props) {
  if (demo.slug === 'fintech') {
    const changeUsd = Math.round(2.77 * (usd / 20) * 100) / 100;
    const raw = demo.changeLabel ?? '+ 13% ($2.77) · Last 30 days';
    const converted = raw.replace(/\$(\d+(?:\.\d+)?)/g, () => formatUsd(changeUsd));
    const [change, period = 'Last 30 days'] = converted.split(' · ');
    return (
      <div className="demo-card">
        <p className="demo-card-label">Dashboard</p>
        <Money amount={amountInCurrency(usd)} symbol={symbol} />
        <p className="demo-card-meta">
          <strong>{change}</strong>
          {' · '}
          {period}
        </p>
        <div className="demo-card-actions">
          <button type="button" className="primary" disabled={busy} onClick={() => onFund()} aria-busy={busy}>
            <DemoButtonLabel busy={busy} busyLabel="Opening">
              + Fund
            </DemoButtonLabel>
          </button>
          <button type="button" disabled>
            − Withdraw
          </button>
        </div>
      </div>
    );
  }

  if (demo.slug === 'gaming') {
    return <GamingStore demo={demo} busy={busy} usd={usd} formatUsd={formatUsd} onUnlock={() => onFund()} />;
  }

  if (demo.slug === 'prediction-markets') {
    return (
      <PredictionMarket demo={demo} busy={busy} usd={usd} formatUsd={formatUsd} onDeposit={(amount) => onFund(amount)} />
    );
  }

  return (
    <EcommerceCart
      busy={busy}
      prices={cartPrices}
      formatUsd={formatUsd}
      onCheckout={(amount) => onFund(amount)}
      onPricingChange={onCartPricingChange}
    />
  );
}
