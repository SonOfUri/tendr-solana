import { depositTransfer, isPublicKey } from '@/lib/solana';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    mint?: string;
    native?: boolean;
    decimals?: number;
    amountRaw?: string;
    userPublicKey?: string;
    depositAddress?: string;
  } | null;
  const mint = body?.mint?.trim() ?? '';
  const native = Boolean(body?.native);
  const decimals = body?.decimals;
  const amountRaw = body?.amountRaw?.trim() ?? '';
  const userPublicKey = body?.userPublicKey?.trim() ?? '';
  const depositAddress = body?.depositAddress?.trim() ?? '';
  if (!isPublicKey(userPublicKey) || !isPublicKey(depositAddress) || (!native && !isPublicKey(mint))) {
    return NextResponse.json({ error: 'The wallet, deposit address, and token need to be valid.' }, { status: 400 });
  }
  if (!/^[1-9]\d*$/.test(amountRaw) || typeof decimals !== 'number') {
    return NextResponse.json({ error: 'The token amount is missing. Check the token again.' }, { status: 400 });
  }

  try {
    const built = await depositTransfer({
      payer: userPublicKey,
      depositAddress,
      mint: native ? null : mint,
      amount: BigInt(amountRaw),
      decimals,
    });
    return NextResponse.json(built);
  } catch (error) {
    console.error('deposit build failed', error);
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'The payment could not be built. Check the Solana RPC and try again.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
