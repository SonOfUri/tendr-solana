import { fiatOf } from '@/lib/constants';
import { CoinGeckoError, usdcFiatRate } from '@/lib/coingecko';
import { divideCeil, formatUnits } from '@/lib/money';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { amount?: string; currency?: string } | null;
  const currency = body?.currency?.trim().toUpperCase() ?? '';
  const amount = body?.amount?.trim() ?? '';
  const fiat = fiatOf(currency);
  if (!fiat) return NextResponse.json({ error: 'Choose USD, EUR, GBP, CAD, AUD, MYR, NGN, or PHP.' }, { status: 400 });
  if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
    return NextResponse.json({ error: 'Enter an amount with up to 2 decimal places.' }, { status: 400 });
  }

  try {
    const priced = await usdcFiatRate(currency);
    const usdcRaw = divideCeil(amount, priced.rate, 6);
    return NextResponse.json({
      amount,
      currency,
      symbol: fiat.symbol,
      usdc: formatUnits(usdcRaw, 6),
      rate: priced.rate,
      asOf: priced.asOf,
      source: 'coingecko',
    });
  } catch (error) {
    const message = error instanceof CoinGeckoError ? error.message : 'CoinGecko is unavailable. Try again.';
    const status = error instanceof CoinGeckoError ? error.status : 502;
    return NextResponse.json({ error: message }, { status: status >= 400 && status < 600 ? status : 502 });
  }
}
