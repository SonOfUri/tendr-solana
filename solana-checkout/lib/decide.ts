import { MAX_POOL_SHARE, MIN_RESERVE_USD, MIN_SWAP_FILL, USDC_MINT } from './constants';
import type { TokenMarket } from './coingecko';
import { divideCeil, formatUnits } from './money';

export type Decision = {
  accept: boolean;
  reason: string;
  tokenAmount: string;
  tokenAmountRaw: string;
  usdcAmount: string;
  usdcAmountRaw: string;
  share: number | null;
};

function numeric(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function decide(input: {
  mint: string;
  usdcRaw: bigint;
  market: TokenMarket | null;
  jupiterOutRaw: bigint | null;
}): Decision {
  const usdcAmount = formatUnits(input.usdcRaw, 6);
  const empty = {
    accept: false,
    tokenAmount: '0',
    tokenAmountRaw: '0',
    usdcAmount,
    usdcAmountRaw: input.usdcRaw.toString(),
    share: null as number | null,
  };

  if (input.mint === USDC_MINT) {
    return {
      ...empty,
      accept: true,
      tokenAmount: usdcAmount,
      tokenAmountRaw: input.usdcRaw.toString(),
      reason: 'This is already USDC. The merchant receives it directly.',
    };
  }

  const market = input.market;
  if (!market?.priceUsd) {
    return { ...empty, reason: 'CoinGecko has no market for this token, so Tendr will not take it.' };
  }

  let tokenRaw: bigint;
  try {
    tokenRaw = divideCeil(usdcAmount, market.priceUsd, market.decimals);
  } catch {
    return { ...empty, reason: 'CoinGecko did not return a usable price for this token.' };
  }
  const tokenAmount = formatUnits(tokenRaw, market.decimals);
  const reserve = numeric(market.reserveUsd);
  const share = reserve && reserve > 0 ? Number(usdcAmount) / reserve : null;
  const base = { ...empty, tokenAmount, tokenAmountRaw: tokenRaw.toString(), share };

  if (reserve === null || reserve < MIN_RESERVE_USD) {
    const held = reserve === null ? 'no measurable pool' : `$${Math.round(reserve).toLocaleString('en-US')}`;
    return {
      ...base,
      reason: `The best pool has ${held}. That is too thin to swap this order into USDC.`,
    };
  }

  const last = market.lastTradeAt ? Date.parse(market.lastTradeAt) : NaN;
  const stale = !Number.isFinite(last) || Date.now() - last > 24 * 60 * 60 * 1000;
  const volume = numeric(market.volume24hUsd) ?? 0;
  if (stale && volume <= 0) {
    return { ...base, reason: 'Nobody has traded this token in the last day, so Tendr will not take it.' };
  }

  if (share !== null && share > MAX_POOL_SHARE) {
    return {
      ...base,
      reason: `This payment is ${Math.round(share * 100)}% of the pool. Tendr will not move the price that far.`,
    };
  }

  if (input.jupiterOutRaw === null) {
    return { ...base, reason: 'No Solana swap can turn this token into USDC right now.' };
  }

  const minimum = (input.usdcRaw * BigInt(Math.round(MIN_SWAP_FILL * 1000))) / 1000n;
  if (input.jupiterOutRaw < minimum) {
    return {
      ...base,
      reason: `A swap would return about ${formatUnits(input.jupiterOutRaw, 6)} USDC, short of the ${usdcAmount} USDC this order needs.`,
    };
  }

  const pool = market.poolName ?? 'the top pool';
  const pct = share === null ? '' : ` This order is ${(share * 100).toFixed(share < 0.01 ? 2 : 1)}% of it.`;
  return {
    ...base,
    accept: true,
    reason: `Pay ${tokenAmount} ${market.symbol}. ${pool} holds about $${Math.round(reserve).toLocaleString('en-US')}.${pct} The merchant receives about ${usdcAmount} USDC.`,
  };
}

/** Pool check only. A refusal here means Intents must not be asked for a route. */
export function poolGate(usdcAmount: string, market: TokenMarket): { accept: boolean; reason: string } {
  if (!market.priceUsd) {
    return { accept: false, reason: 'CoinGecko has no market for this token, so Tendr will not take it.' };
  }
  const reserve = numeric(market.reserveUsd);
  const share = reserve && reserve > 0 ? Number(usdcAmount) / reserve : null;
  if (reserve === null || reserve < MIN_RESERVE_USD) {
    const held = reserve === null ? 'no measurable pool' : `$${Math.round(reserve).toLocaleString('en-US')}`;
    return { accept: false, reason: `The best pool has ${held}. That is too thin to swap this order into USDC.` };
  }
  const last = market.lastTradeAt ? Date.parse(market.lastTradeAt) : NaN;
  const stale = !Number.isFinite(last) || Date.now() - last > 24 * 60 * 60 * 1000;
  const volume = numeric(market.volume24hUsd) ?? 0;
  if (stale && volume <= 0) {
    return { accept: false, reason: 'Nobody has traded this token in the last day, so Tendr will not take it.' };
  }
  if (share !== null && share > MAX_POOL_SHARE) {
    return {
      accept: false,
      reason: `This payment is ${Math.round(share * 100)}% of the pool. Tendr will not move the price that far.`,
    };
  }
  return { accept: true, reason: '' };
}
