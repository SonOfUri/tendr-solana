export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const BONK_MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

/** A payment that would take more of the pool than this is refused. */
export const MAX_POOL_SHARE = 0.05;
/** Pools smaller than this cannot settle a checkout into USDC. */
export const MIN_RESERVE_USD = 5_000;
/** Jupiter must return at least this fraction of the CoinGecko USDC amount. */
export const MIN_SWAP_FILL = 0.97;

export const FIAT = [
  { code: 'USD', label: 'US dollar', symbol: '$', flag: 'us' },
  { code: 'NGN', label: 'Nigerian naira', symbol: '₦', flag: 'ng' },
  { code: 'EUR', label: 'Euro', symbol: '€', flag: 'eu' },
  { code: 'GBP', label: 'Pound sterling', symbol: '£', flag: 'gb' },
  { code: 'CAD', label: 'Canadian dollar', symbol: 'CA$', flag: 'ca' },
  { code: 'AUD', label: 'Australian dollar', symbol: 'A$', flag: 'au' },
  { code: 'MYR', label: 'Malaysian ringgit', symbol: 'RM', flag: 'my' },
  { code: 'PHP', label: 'Philippine peso', symbol: '₱', flag: 'ph' },
] as const;

export type FiatCode = (typeof FIAT)[number]['code'];

export function fiatOf(code: string) {
  return FIAT.find((item) => item.code === code.toUpperCase()) ?? null;
}
