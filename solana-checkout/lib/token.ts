/** Shopper-facing token, matching Tendr's checkout catalog. */
export interface Token {
  asset_id: string;
  symbol: string;
  blockchain: string;
  decimals: number;
  price_usd: string | number | null;
  popular: boolean;
  logo_url?: string | null;
  coingecko_id?: string | null;
  /** Solana mint when this row is a Solana token. */
  contract?: string | null;
}
