import { FIAT } from '@/lib/constants';
import { CoinGeckoError, usdcFiatRates } from '@/lib/coingecko';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const priced = await usdcFiatRates(FIAT.map((item) => item.code));
    const rates: Record<string, number> = {};
    for (const [code, rate] of Object.entries(priced.rates)) {
      const value = Number(rate);
      if (!Number.isFinite(value) || value <= 0) {
        return NextResponse.json({ error: `CoinGecko returned a bad ${code} rate.` }, { status: 502 });
      }
      rates[code] = value;
    }
    return NextResponse.json({ rates, asOf: priced.asOf, source: 'coingecko' });
  } catch (error) {
    const message = error instanceof CoinGeckoError ? error.message : 'CoinGecko is unavailable. Try again.';
    const status = error instanceof CoinGeckoError ? error.status : 502;
    return NextResponse.json({ error: message }, { status: status >= 400 && status < 600 ? status : 502 });
  }
}
