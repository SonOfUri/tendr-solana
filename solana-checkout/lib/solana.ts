import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import { Connection, PublicKey, SystemProgram, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { USDC_MINT } from './constants';

const USDC = new PublicKey(USDC_MINT);

export function rpcUrl(): string {
  return process.env.SOLANA_RPC_URL?.trim() || 'https://api.mainnet-beta.solana.com';
}

export function connection(): Connection {
  return new Connection(rpcUrl(), 'confirmed');
}

export function usdcAccount(owner: string): string {
  return getAssociatedTokenAddressSync(USDC, new PublicKey(owner), true).toBase58();
}

export function isPublicKey(value: string): boolean {
  try {
    const key = new PublicKey(value);
    return key.toBase58() === value;
  } catch {
    return false;
  }
}

/** Send the customer's token to the NEAR Intents deposit address. */
export async function depositTransfer(input: {
  payer: string;
  depositAddress: string;
  mint: string | null;
  amount: bigint;
  decimals: number;
}): Promise<{ transaction: string; lastValidBlockHeight: number }> {
  const payer = new PublicKey(input.payer);
  const deposit = new PublicKey(input.depositAddress);
  const conn = connection();
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('confirmed');
  const mintAddress = input.mint;
  const instructions = mintAddress
    ? (() => {
        const mint = new PublicKey(mintAddress);
        const source = getAssociatedTokenAddressSync(mint, payer);
        const destination = getAssociatedTokenAddressSync(mint, deposit, true);
        return [
          createAssociatedTokenAccountIdempotentInstruction(payer, destination, deposit, mint),
          createTransferCheckedInstruction(source, mint, destination, payer, input.amount, input.decimals),
        ];
      })()
    : [SystemProgram.transfer({ fromPubkey: payer, toPubkey: deposit, lamports: input.amount })];
  const message = new TransactionMessage({
    payerKey: payer,
    recentBlockhash: blockhash,
    instructions,
  }).compileToV0Message();
  const tx = new VersionedTransaction(message);
  return {
    transaction: Buffer.from(tx.serialize()).toString('base64'),
    lastValidBlockHeight,
  };
}

/** A direct USDC transfer. The customer already holds the settlement asset. */
export async function usdcTransfer(input: {
  payer: string;
  merchant: string;
  amount: bigint;
}): Promise<{ transaction: string; lastValidBlockHeight: number }> {
  const payer = new PublicKey(input.payer);
  const merchant = new PublicKey(input.merchant);
  const source = getAssociatedTokenAddressSync(USDC, payer);
  const destination = getAssociatedTokenAddressSync(USDC, merchant, true);
  const conn = connection();
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('confirmed');
  const message = new TransactionMessage({
    payerKey: payer,
    recentBlockhash: blockhash,
    instructions: [
      createAssociatedTokenAccountIdempotentInstruction(payer, destination, merchant, USDC),
      createTransferCheckedInstruction(source, USDC, destination, payer, input.amount, 6),
    ],
  }).compileToV0Message();
  const tx = new VersionedTransaction(message);
  return {
    transaction: Buffer.from(tx.serialize()).toString('base64'),
    lastValidBlockHeight,
  };
}
