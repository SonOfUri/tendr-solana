import { USDC_MINT } from './constants';

const JUPITER = 'https://lite-api.jup.ag/swap/v1';

export type JupiterQuote = {
  outAmount?: string;
  swapTransaction?: string;
};

export async function jupiterQuote(inputMint: string, amount: string): Promise<JupiterQuote | null> {
  const url = new URL(`${JUPITER}/quote`);
  url.searchParams.set('inputMint', inputMint);
  url.searchParams.set('outputMint', USDC_MINT);
  url.searchParams.set('amount', amount);
  url.searchParams.set('slippageBps', '50');
  const res = await fetch(url, { cache: 'no-store' });
  if (res.status === 400) return null;
  if (!res.ok) throw new Error(`Jupiter could not quote this swap (${res.status})`);
  return (await res.json()) as JupiterQuote;
}

export async function jupiterSwap(input: {
  quote: JupiterQuote;
  userPublicKey: string;
  destinationTokenAccount: string;
}): Promise<{ transaction: string; lastValidBlockHeight: number }> {
  const res = await fetch(`${JUPITER}/swap`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      quoteResponse: input.quote,
      userPublicKey: input.userPublicKey,
      destinationTokenAccount: input.destinationTokenAccount,
      dynamicComputeUnitLimit: true,
      wrapAndUnwrapSol: true,
    }),
    cache: 'no-store',
  });
  const body = (await res.json()) as { swapTransaction?: string; lastValidBlockHeight?: number; error?: string };
  if (!res.ok || !body.swapTransaction || typeof body.lastValidBlockHeight !== 'number') {
    throw new Error(body.error ?? `Jupiter could not build the swap (${res.status})`);
  }
  return { transaction: body.swapTransaction, lastValidBlockHeight: body.lastValidBlockHeight };
}
