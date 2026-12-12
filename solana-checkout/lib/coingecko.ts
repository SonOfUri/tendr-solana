export type TokenMarket = {
  mint: string;
  name: string;
  symbol: string;
  decimals: number;
  imageUrl: string | null;
  priceUsd: string | null;
  reserveUsd: string | null;
  volume24hUsd: string | null;
  poolName: string | null;
  lastTradeAt: string | null;
};

type CgClient = { base: string; headers: Record<string, string>; keyed: boolean };

function client(): CgClient {
  const key = process.env.COINGECKO_API_KEY?.trim() ?? '';
  const tier = (process.env.COINGECKO_API_TIER ?? 'pro').toLowerCase();
  if (!key) {
    return { base: 'https://api.coingecko.com/api/v3', headers: { accept: 'application/json' }, keyed: false };
  }
  if (tier === 'demo') {
    return {
      base: 'https://api.coingecko.com/api/v3',
      headers: { accept: 'application/json', 'x-cg-demo-api-key': key },
      keyed: true,
    };
  }
  return {
    base: 'https://pro-api.coingecko.com/api/v3',
    headers: { accept: 'application/json', 'x-cg-pro-api-key': key },
    keyed: true,
  };
}

function asText(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'string' && value.trim()) return value.trim();
  return null;
}

export class CoinGeckoError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** 1 USDC priced in the merchant currency. `rate` is how much fiat buys one USDC. */
export async function usdcFiatRate(currency: string): Promise<{ rate: string; asOf: string }> {
  const priced = await usdcFiatRates([currency]);
  const rate = priced.rates[currency.toUpperCase()];
  if (!rate) throw new CoinGeckoError(`CoinGecko has no ${currency.toUpperCase()} price for USDC`, 404);
  return { rate, asOf: priced.asOf };
}

/** One CoinGecko call for every display currency. Each rate is fiat per 1 USDC. */
export async function usdcFiatRates(currencies: string[]): Promise<{ rates: Record<string, string>; asOf: string }> {
  const codes = [...new Set(currencies.map((code) => code.toLowerCase()))];
  const { base, headers } = client();
  const url = `${base}/simple/price?ids=usd-coin&vs_currencies=${codes.join(',')}&include_last_updated_at=true`;
  const res = await fetch(url, { headers, cache: 'no-store' });
  if (!res.ok) throw new CoinGeckoError('CoinGecko could not price USDC', res.status);
  const body = (await res.json()) as { 'usd-coin'?: Record<string, unknown> };
  const row = body['usd-coin'];
  const rates: Record<string, string> = {};
  for (const code of codes) {
    const rate = asText(row?.[code]);
    if (!rate) throw new CoinGeckoError(`CoinGecko has no ${code.toUpperCase()} price for USDC`, 404);
    rates[code.toUpperCase()] = rate;
  }
  const updated = row?.last_updated_at;
  const asOf = typeof updated === 'number' ? new Date(updated * 1000).toISOString() : new Date().toISOString();
  return { rates, asOf };
}

export async function onchainToken(mint: string): Promise<TokenMarket | null> {
  const { base, headers, keyed } = client();
  if (!keyed) {
    throw new CoinGeckoError('Add COINGECKO_API_KEY to check a Solana token and its pool', 401);
  }
  const url = `${base}/onchain/networks/solana/tokens/${encodeURIComponent(mint)}?include=top_pools&include_composition=true`;
  const res = await fetch(url, { headers, cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new CoinGeckoError('CoinGecko could not read this token', res.status);
  const body = (await res.json()) as {
    data?: { attributes?: Record<string, unknown> };
    included?: { attributes?: Record<string, unknown> }[];
  };
  const attrs = body.data?.attributes;
  if (!attrs) return null;
  const pool = body.included?.[0]?.attributes;
  const volume = attrs.volume_usd;
  const traded = asText(pool?.last_trade_timestamp) ?? asText(attrs.last_trade_timestamp);
  const lastTradeAt =
    traded && /^\d+$/.test(traded) ? new Date(Number(traded) * 1000).toISOString() : null;
  return {
    mint,
    name: asText(attrs.name) ?? 'Unknown token',
    symbol: asText(attrs.symbol) ?? 'TOKEN',
    decimals: typeof attrs.decimals === 'number' ? attrs.decimals : 0,
    imageUrl: asText(attrs.image_url),
    priceUsd: asText(attrs.price_usd),
    reserveUsd: asText(pool?.reserve_in_usd) ?? asText(attrs.total_reserve_in_usd),
    volume24hUsd: volume && typeof volume === 'object' ? asText((volume as { h24?: unknown }).h24) : null,
    poolName: asText(pool?.name),
    lastTradeAt,
  };
}
