# Tendr hackathon checkout

**Live:** [demo.usetendr.tech](https://demo.usetendr.tech)

A merchant prices an order in USD, NGN, EUR, GBP, CAD, AUD, MYR, or PHP. CoinGecko turns that price into USDC and, for a Solana token that is not USDC, decides whether the pool can take the order. The customer pays with a token they already hold. The merchant receives USDC on Solana.

This is the checkout for the CoinGecko Long Tail submission. The rest of Tendr is in the [repository README](../README.md).

## Try it

Open [demo.usetendr.tech](https://demo.usetendr.tech). Under **Customize experience**, paste the Solana address that receives USDC and choose the store currency. Continue to payment and pick an asset. A refused Solana pool shows the reason and no deposit address. An accepted payment asks the customer to send their token to the deposit address. The price holds for 12 minutes. The shopper does not log in.

Sending funds moves real assets. The rate, the currency switch, and a pool refusal can be inspected without sending anything.

## Setup

```bash
cd solana-checkout
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3100.

`COINGECKO_API_KEY` is required for the Solana token and pool check. The fiat rate works without it. Use `COINGECKO_API_TIER=pro` for an Analyst or Pro key, or `demo` for a demo key. Never commit the key.

`MERCHANT_WALLET` prefills the address that receives USDC. The checkout can also type one in. A transfer needs the token and gas on the chain the customer pays from. A Solana wallet payment also needs a little SOL for the fee.

## How CoinGecko is used

- `/simple/price` prices 1 USDC in the store currency. USD stays exact. Every other currency uses that rate.
- The onchain token endpoint, with `include=top_pools` and `include_composition=true`, returns the token's USD price, the top pool, its reserve, 24-hour volume, and the last trade.
- The pool check runs only for a Solana token that is not USDC. Tendr refuses it when CoinGecko has no price, the pool is under $5,000, the order would take more than 5% of the pool, or the token has not traded in a day and has no 24-hour volume.
- A refusal does not request a route. Native SOL and USDC skip the pool check and still settle as USDC on Solana.

## How the payment is settled

Every accepted asset settles as exact USDC on the merchant's Solana address through NEAR Intents. The customer sends their token to the deposit address. A Solana asset can also be sent from a connected wallet. On 12 December 2026 the catalog was 234 assets across 39 chains.

The CoinGecko key stays on the server. The browser calls `/api/fx`, `/api/rate`, `/api/quote`, and `/api/status`.
