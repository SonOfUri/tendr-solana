import { fiatOf } from '@/lib/constants';
import { CoinGeckoError, onchainToken, usdcFiatRate } from '@/lib/coingecko';
import { poolGate } from '@/lib/decide';
import { intentsQuote } from '@/lib/intents';
import { divideCeil, formatUnits } from '@/lib/money';
import { fetchOneClickTokens } from '@/lib/oneclick-tokens';
import { isPublicKey } from '@/lib/solana';
import { NextResponse } from 'next/server';

const SOL_USDC = { blockchain: 'sol', symbol: 'USDC' };

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    amount?: string;
    currency?: string;
    assetId?: string;
    merchant?: string;
    refundTo?: string;
  } | null;
  const currency = body?.currency?.trim().toUpperCase() ?? '';
  const amount = body?.amount?.trim() ?? '';
  const assetId = body?.assetId?.trim() ?? '';
  const merchant = body?.merchant?.trim() ?? '';
  const refundTo = body?.refundTo?.trim() ?? '';
  const fiat = fiatOf(currency);
  if (!fiat) return NextResponse.json({ error: 'Choose USD, EUR, GBP, CAD, AUD, MYR, NGN, or PHP.' }, { status: 400 });
  if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
    return NextResponse.json({ error: 'Enter an amount with up to 2 decimal places.' }, { status: 400 });
  }
  if (!assetId) return NextResponse.json({ error: 'Choose an asset.' }, { status: 400 });
  if (!isPublicKey(merchant)) {
    return NextResponse.json({ error: 'Add the Solana address that receives the USDC.' }, { status: 400 });
  }

  try {
    const tokens = await fetchOneClickTokens();
    const origin = tokens.find((token) => token.assetId === assetId);
    const destination = tokens.find((token) => token.blockchain === SOL_USDC.blockchain && token.symbol === SOL_USDC.symbol);
    if (!origin || !destination) {
      return NextResponse.json({ error: 'That asset is not on the Intents list.' }, { status: 400 });
    }

    const priced = await usdcFiatRate(currency);
    const usdcRaw = divideCeil(amount, priced.rate, 6);
    const usdcAmount = formatUnits(usdcRaw, 6);
    const base = {
      amount,
      currency,
      symbol: fiat.symbol,
      rate: priced.rate,
      usdc: usdcAmount,
      mint: origin.contractAddress ?? '',
      native: origin.blockchain === 'sol' && origin.symbol.toUpperCase() === 'SOL',
      decimals: origin.decimals,
    };

    const solanaPool = origin.blockchain === 'sol' && origin.contractAddress && origin.symbol.toUpperCase() !== 'USDC';
    if (solanaPool && origin.contractAddress) {
      const market = await onchainToken(origin.contractAddress);
      const gate = market
        ? poolGate(usdcAmount, market)
        : { accept: false, reason: 'CoinGecko has no market for this token, so Tendr will not take it.' };
      if (!gate.accept) {
        return NextResponse.json({ ...base, accept: false, reason: gate.reason, depositAddress: '', tokenAmount: '', tokenAmountRaw: '0', deadline: '' });
      }
    }

    const refund = origin.blockchain === 'sol' ? merchant : refundTo;
    if (!refund) {
      return NextResponse.json({
        ...base,
        accept: false,
        needsRefund: true,
        reason: `Add your address on ${origin.blockchain.toUpperCase()} so a failed payment can be returned.`,
        depositAddress: '',
        tokenAmount: '',
        tokenAmountRaw: '0',
        deadline: '',
      });
    }

    const quoted = await intentsQuote({
      originAsset: origin.assetId,
      destinationAsset: destination.assetId,
      amountOut: usdcRaw.toString(),
      recipient: merchant,
      refundTo: refund,
    });
    return NextResponse.json({
      ...base,
      accept: true,
      reason: '',
      depositAddress: quoted.depositAddress,
      tokenAmount: quoted.amountInFormatted,
      tokenAmountRaw: quoted.amountIn,
      deadline: quoted.deadline,
    });
  } catch (error) {
    const message = error instanceof CoinGeckoError ? error.message : error instanceof Error ? error.message : 'The quote failed.';
    const status = error instanceof CoinGeckoError ? error.status : 502;
    return NextResponse.json({ error: message }, { status: status >= 400 && status < 600 ? status : 502 });
  }
}
