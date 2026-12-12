const QUOTE_URL = 'https://1click.chaindefuser.com/v0/quote';
const STATUS_URL = 'https://1click.chaindefuser.com/v0/status';
/** Same window Tendr shows as "Price holds for". Intents often returns a much later deposit expiry. */
const QUOTE_TTL_MS = 12 * 60 * 1000;

export type IntentsDeposit = {
  depositAddress: string;
  amountIn: string;
  amountInFormatted: string;
  deadline: string;
};

/** Exact USDC out, on Solana, paid with whatever asset the customer picked. */
export async function intentsQuote(input: {
  originAsset: string;
  destinationAsset: string;
  amountOut: string;
  recipient: string;
  refundTo: string;
}): Promise<IntentsDeposit> {
  const requested = new Date(Date.now() + QUOTE_TTL_MS).toISOString();
  const res = await fetch(QUOTE_URL, {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({
      dry: false,
      swapType: 'EXACT_OUTPUT',
      slippageTolerance: 100,
      originAsset: input.originAsset,
      depositType: 'ORIGIN_CHAIN',
      destinationAsset: input.destinationAsset,
      amount: input.amountOut,
      recipient: input.recipient,
      recipientType: 'DESTINATION_CHAIN',
      refundTo: input.refundTo,
      refundType: 'ORIGIN_CHAIN',
      deadline: requested,
    }),
    cache: 'no-store',
  });
  const body = (await res.json().catch(() => null)) as {
    message?: string;
    quote?: {
      depositAddress?: string;
      amountIn?: string;
      amountInFormatted?: string;
      deadline?: string;
    };
  } | null;
  if (!res.ok) {
    throw new Error(body?.message || 'NEAR Intents could not price this payment.');
  }
  const quote = body?.quote;
  if (!quote?.depositAddress || !quote.amountIn || !quote.amountInFormatted) {
    throw new Error('NEAR Intents did not return a deposit address.');
  }
  const returned = quote.deadline ? new Date(quote.deadline) : new Date(requested);
  const deadline =
    Number.isNaN(returned.getTime()) || returned.getTime() > Date.parse(requested)
      ? requested
      : returned.toISOString();
  return {
    depositAddress: quote.depositAddress,
    amountIn: quote.amountIn,
    amountInFormatted: quote.amountInFormatted,
    deadline,
  };
}

export const DEPOSIT_PHASES = [
  'PENDING_DEPOSIT',
  'KNOWN_DEPOSIT_TX',
  'INCOMPLETE_DEPOSIT',
  'PROCESSING',
  'SUCCESS',
  'REFUNDED',
  'FAILED',
  'CHECKING',
] as const;

export type DepositPhase = (typeof DEPOSIT_PHASES)[number];

export type DepositProgress = {
  status: DepositPhase;
  originTxHash: string | null;
  destinationTxHash: string | null;
  destinationExplorerUrl: string | null;
};

const WAITING: DepositProgress = {
  status: 'PENDING_DEPOSIT',
  originTxHash: null,
  destinationTxHash: null,
  destinationExplorerUrl: null,
};

function firstTx(value: unknown): { hash: string | null; explorerUrl: string | null } {
  if (!Array.isArray(value) || value.length === 0) return { hash: null, explorerUrl: null };
  const item = value[0];
  if (typeof item === 'string') return { hash: item, explorerUrl: null };
  if (item && typeof item === 'object') {
    const record = item as { hash?: unknown; explorerUrl?: unknown };
    return {
      hash: typeof record.hash === 'string' ? record.hash : null,
      explorerUrl: typeof record.explorerUrl === 'string' ? record.explorerUrl : null,
    };
  }
  return { hash: null, explorerUrl: null };
}

/** What Intents has done with the deposit address from the quote. A missing swap is still waiting. */
export async function intentsStatus(depositAddress: string): Promise<DepositProgress> {
  const qs = new URLSearchParams({ depositAddress });
  const res = await fetch(`${STATUS_URL}?${qs}`, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
  });
  if (res.status === 404) return WAITING;
  const body = (await res.json().catch(() => null)) as {
    message?: string;
    status?: string;
    swapDetails?: {
      originChainTxHashes?: unknown;
      destinationChainTxHashes?: unknown;
    };
  } | null;
  if (!res.ok) {
    throw new Error(body?.message || 'NEAR Intents could not check this payment.');
  }
  const status = DEPOSIT_PHASES.includes(body?.status as DepositPhase)
    ? (body?.status as DepositPhase)
    : 'CHECKING';
  const origin = firstTx(body?.swapDetails?.originChainTxHashes);
  const destination = firstTx(body?.swapDetails?.destinationChainTxHashes);
  return {
    status,
    originTxHash: origin.hash,
    destinationTxHash: destination.hash,
    destinationExplorerUrl: destination.explorerUrl,
  };
}
