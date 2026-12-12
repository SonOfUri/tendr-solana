/** Fiat units per 1 USDC, keyed by currency code. */
export type FxRates = Record<string, number>;

/** Demo prices are stored in USD. USD stays exact; every other currency uses CoinGecko. */
export function fromUsd(usd: number, currency: string, rates: FxRates | null): number {
  if (!rates || currency === 'USD') return usd;
  const base = rates.USD;
  const quote = rates[currency];
  if (!base || !quote) return usd;
  return Math.round(((usd * quote) / base) * 100) / 100;
}

export function formatFiat(usd: number, currency: string, symbol: string, rates: FxRates | null): string {
  if (!rates || (currency !== 'USD' && !rates[currency])) return `${symbol}…`;
  const value = fromUsd(usd, currency, rates);
  return `${symbol}${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
