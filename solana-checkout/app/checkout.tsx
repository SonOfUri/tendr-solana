'use client';

import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, VersionedTransaction } from '@solana/web3.js';
import { useEffect, useRef, useState } from 'react';
import { CurrencySelect } from './CurrencySelect';
import { DemoAssetModal } from './DemoAssetModal';
import { DepositProgress } from './DepositProgress';
import { TransferDetails } from './TransferDetails';
import { WalletPay } from './WalletPay';
import type { DepositProgress as DepositProgressState } from '@/lib/intents';
import { DemoStatusCard } from '@/components/demo/DemoStatusCard';
import { FIAT } from '@/lib/constants';
import type { DemoSlug } from '@/lib/demo';
import type { DemoAssetOption, DemoChainVariant } from '@/lib/demo-assets';
import { formatGrouped } from '@/lib/money';

type Rate = {
  amount: string;
  currency: string;
  symbol: string;
  usdc: string;
  rate: string;
};

type Quote = Rate & {
  mint: string;
  token: { name: string; symbol: string; imageUrl: string | null } | null;
  tokenAmount: string;
  tokenAmountRaw: string;
  accept: boolean;
  reason: string;
  depositAddress?: string;
  deadline?: string;
  needsRefund?: boolean;
  native?: boolean;
  decimals?: number;
};

type Paid = { signature: string };

function bytes(base64: string) {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function variantOf(options: DemoAssetOption[], assetId: string): DemoChainVariant | null {
  for (const option of options) {
    const found = option.chainVariants.find((variant) => variant.assetId === assetId);
    if (found) return found;
  }
  return null;
}

function PoweredBy() {
  return (
    <p className="powered-by">
      <span>Powered by</span>
      <img className="powered-by-tendr" src="/tendr-logo-black.png" alt="" />
      <strong>Tendr</strong>
      <span className="powered-by-x" aria-hidden="true">×</span>
      <a href="https://www.coingecko.com/?utm_source=tendr&utm_medium=referral" target="_blank" rel="noreferrer">
        <img className="powered-by-gecko" src="/coingecko.svg" alt="" />
        <span>CoinGecko</span>
      </a>
    </p>
  );
}

function validAddress(value: string) {
  const trimmed = value.trim();
  try {
    return new PublicKey(trimmed).toBase58() === trimmed;
  } catch {
    return false;
  }
}

function preferredAsset(options: DemoAssetOption[]): string {
  for (const option of options) {
    const usdc = option.chainVariants.find(
      (variant) => variant.blockchain.toLowerCase() === 'sol' && variant.token.symbol.toUpperCase() === 'USDC',
    );
    if (usdc) return usdc.assetId;
  }
  return options[0]?.chainVariants[0]?.assetId ?? options[0]?.value ?? '';
}

export type CheckoutLaunch = {
  amount: string;
  currency: string;
  merchant: string;
  eyebrow: string;
  title: string;
  logoUrl: string;
  skin: DemoSlug;
  merchantName: string;
  successHint: string;
};

export function Checkout({
  launch,
  onClose,
  onCurrency,
  onPaid,
}: {
  launch: CheckoutLaunch;
  onClose: () => void;
  onCurrency: (code: string) => void;
  onPaid: () => void;
}) {
  const { connection } = useConnection();
  const { publicKey, signTransaction } = useWallet();
  const [amount, setAmount] = useState(launch.amount);
  const [currency, setCurrency] = useState(launch.currency);
  const [merchant, setMerchant] = useState(launch.merchant);
  const [options, setOptions] = useState<DemoAssetOption[]>([]);
  const [assetId, setAssetId] = useState('');
  const [method, setMethod] = useState<'transfer' | 'wallet'>('transfer');
  const [rate, setRate] = useState<Rate | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [paid, setPaid] = useState<Paid | null>(null);
  const [error, setError] = useState('');
  const [refundAddress, setRefundAddress] = useState('');
  const [busy, setBusy] = useState<'rate' | 'quote' | 'pay' | ''>('');
  const [progress, setProgress] = useState<DepositProgressState | null>(null);
  const locked = useRef(false);
  const toldPaid = useRef(false);
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  const fiat = FIAT.find((item) => item.code === currency) ?? FIAT[0];
  const variant = variantOf(options, assetId);

  useEffect(() => {
    let cancel = false;
    void fetch('/api/assets')
      .then((res) => res.json())
      .then((data: { options?: DemoAssetOption[] }) => {
        if (cancel) return;
        const next = data.options ?? [];
        setOptions(next);
        setAssetId((current) => current || preferredAsset(next));
      })
      .catch(() => {
        if (!cancel) setError('The asset list could not be loaded.');
      });
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (locked.current) return;
    const controller = new AbortController();
    setAmount(launch.amount);
    setCurrency(launch.currency);
    setMerchant(launch.merchant);
    setBusy('rate');
    setError('');
    setPaid(null);
    setQuote(null);
    void (async () => {
      try {
        const res = await fetch('/api/rate', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ amount: launch.amount, currency: launch.currency }),
          signal: controller.signal,
        });
        const data = (await res.json()) as Rate & { error?: string };
        if (!res.ok) throw new Error(data.error || 'The rate failed.');
        if (locked.current || controller.signal.aborted) return;
        setRate(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        setRate(null);
        setError(err instanceof Error ? err.message : 'The rate failed.');
      } finally {
        if (!controller.signal.aborted) setBusy((current) => (current === 'rate' ? '' : current));
      }
    })();
    return () => controller.abort();
  }, [launch.amount, launch.currency, launch.merchant]);

  useEffect(() => {
    if (locked.current) return;
    if (!rate || !variant) return;
    if (!validAddress(merchant.trim())) {
      setQuote(null);
      setBusy('');
      return;
    }
    const controller = new AbortController();
    setBusy('quote');
    setError('');
    setPaid(null);
    const run = async () => {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          amount: rate.amount,
          currency: rate.currency,
          assetId: variant.assetId,
          merchant: merchant.trim(),
          refundTo: refundAddress.trim(),
        }),
        signal: controller.signal,
      });
      const data = (await res.json()) as Quote & { error?: string };
      if (!res.ok) throw new Error(data.error || 'The token check failed.');
      if (locked.current || controller.signal.aborted) return;
      setQuote({
        ...rate,
        ...data,
        token: { name: variant.name, symbol: variant.token.symbol, imageUrl: variant.logoSrc },
      });
      setBusy('');
    };
    void run().catch((err: unknown) => {
      if (controller.signal.aborted) return;
      setQuote(null);
      setError(err instanceof Error ? err.message : 'The token check failed.');
      setBusy('');
    });
    return () => controller.abort();
  }, [rate, variant, merchant, refundAddress]);

  useEffect(() => {
    const depositAddress = quote?.accept ? quote.depositAddress?.trim() : '';
    if (!depositAddress || locked.current) return;
    setProgress(null);
    let cancel = false;
    toldPaid.current = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/status?depositAddress=${encodeURIComponent(depositAddress)}`, {
          cache: 'no-store',
        });
        const data = (await res.json()) as DepositProgressState & { error?: string };
        if (cancel || !res.ok || !data.status) return;
        setProgress(data);
        if (data.status !== 'PENDING_DEPOSIT' && data.status !== 'CHECKING') locked.current = true;
        if (data.status === 'SUCCESS' && !toldPaid.current) {
          toldPaid.current = true;
          onPaidRef.current();
        }
        if (data.status === 'SUCCESS' || data.status === 'REFUNDED' || data.status === 'FAILED') cancel = true;
      } catch {
        // A missed poll leaves the transfer screen up. The next tick tries again.
      }
    };
    void tick();
    const timer = window.setInterval(() => {
      if (!cancel) void tick();
    }, 2000);
    return () => {
      cancel = true;
      window.clearInterval(timer);
    };
  }, [quote?.accept, quote?.depositAddress]);

  async function pay() {
    if (!quote?.accept || !quote.depositAddress || !publicKey || !signTransaction) return;
    setBusy('pay');
    setError('');
    try {
      const res = await fetch('/api/swap', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mint: quote.mint,
          native: quote.native,
          decimals: quote.decimals,
          amountRaw: quote.tokenAmountRaw,
          userPublicKey: publicKey.toBase58(),
          depositAddress: quote.depositAddress,
        }),
      });
      const built = (await res.json()) as { transaction?: string; lastValidBlockHeight?: number; error?: string };
      if (!res.ok || !built.transaction || typeof built.lastValidBlockHeight !== 'number') {
        throw new Error(built.error || 'The payment could not be built.');
      }
      const tx = VersionedTransaction.deserialize(bytes(built.transaction));
      const signed = await signTransaction(tx);
      const signature = await connection.sendRawTransaction(signed.serialize(), { skipPreflight: false });
      await connection.confirmTransaction(
        { signature, blockhash: tx.message.recentBlockhash, lastValidBlockHeight: built.lastValidBlockHeight },
        'confirmed',
      );
      setPaid({ signature });
      onPaid();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The payment was not sent.');
    } finally {
      setBusy('');
    }
  }

  const sendAmount = quote?.tokenAmount ? formatGrouped(quote.tokenAmount, 8) : '';
  const shownAmount = rate?.amount ?? amount;
  const phase = progress?.status ?? 'PENDING_DEPOSIT';
  const arrived = phase !== 'PENDING_DEPOSIT' && phase !== 'CHECKING';
  const settledView = arrived && phase !== 'INCOMPLETE_DEPOSIT';
  const showStatusCard = phase === 'KNOWN_DEPOSIT_TX' || phase === 'PROCESSING' || phase === 'SUCCESS';
  const amountLabel = `${fiat?.symbol ?? ''}${formatGrouped(shownAmount, 2)}`;

  if (showStatusCard) {
    const confirming = phase !== 'SUCCESS';
    return (
      <div
        className="demo-checkout-overlay demo-checkout-overlay-in"
        role="dialog"
        aria-modal="true"
        aria-label={confirming ? 'Confirming payment' : 'Payment complete'}
      >
        <DemoStatusCard
          variant={confirming ? 'confirming' : 'success'}
          skin={launch.skin}
          merchantName={launch.merchantName}
          merchantLogoUrl={launch.logoUrl}
          payEyebrow={launch.eyebrow}
          amountLabel={amountLabel}
          successHint={launch.successHint}
          confirmStep={phase === 'PROCESSING' ? 2 : 1}
          onClose={confirming ? onClose : undefined}
          onContinue={onClose}
        />
      </div>
    );
  }

  return (
      <div className="demo-checkout-overlay demo-checkout-overlay-in" role="dialog" aria-modal="true" aria-label="Tendr checkout">
        <div className="demo-checkout-card demo-checkout-card-wide demo-checkout-card-in">
          <div className="demo-checkout-card-top">
            <div className="demo-checkout-store">
              <img className="demo-checkout-store-logo" src={launch.logoUrl} alt="" />
              <div>
                <p className="demo-card-label">{launch.eyebrow}</p>
                <h2 className="demo-checkout-title">{launch.title}</h2>
              </div>
            </div>
            <button type="button" className="demo-checkout-close" aria-label="Close checkout" onClick={onClose}>
              ×
            </button>
          </div>

          <div className="demo-price-row">
            <p className="demo-checkout-amount">
              {fiat?.symbol}
              {formatGrouped(shownAmount, 2)}
            </p>
            <CurrencySelect
              value={currency}
              disabled={busy === 'rate' || busy === 'pay' || arrived}
              onChange={onCurrency}
            />
          </div>

          {settledView && progress ? <DepositProgress {...progress} /> : null}

          {!arrived ? (
            options.length === 0 ? (
              <div className="demo-checkout-skeleton" aria-busy="true" aria-label="Loading assets">
                <span className="demo-skel demo-skel-pill" />
                <span className="demo-skel demo-skel-tabs" />
                <span className="demo-skel demo-skel-block" />
              </div>
            ) : (
              <DemoAssetModal
                options={options}
                value={assetId}
                disabled={busy === 'pay'}
                onChange={(id) => {
                  setAssetId(id);
                  setPaid(null);
                }}
              />
            )
          ) : null}

          {!arrived ? <div className="demo-pay-methods" role="tablist" aria-label="Payment method">
            <button type="button" role="tab" className="demo-pay-method" aria-selected={method === 'transfer'} onClick={() => setMethod('transfer')}>
              Transfer
            </button>
            <button type="button" role="tab" className="demo-pay-method" aria-selected={method === 'wallet'} onClick={() => setMethod('wallet')}>
              Connect wallet
            </button>
          </div> : null}

          {settledView ? null : busy === 'quote' || busy === 'rate' ? (
            <div className="demo-checkout-skeleton" aria-busy="true" aria-label="Getting price">
              <span className="demo-skel demo-skel-line" />
              <span className="demo-skel demo-skel-block" />
              <span className="demo-skel demo-skel-line short" />
            </div>
          ) : (
            <div className="demo-checkout-reveal">
              {!validAddress(merchant.trim()) ? (
                <label className="sc-field">
                  <span>Solana address that receives USDC</span>
                  <input
                    value={merchant}
                    onChange={(event) => setMerchant(event.target.value)}
                    placeholder="Your wallet address"
                    spellCheck={false}
                  />
                </label>
              ) : null}
              {quote?.needsRefund ? (
                <label className="sc-field">
                  <span>Your address on {variant?.name}, for a refund</span>
                  <input
                    value={refundAddress}
                    onChange={(event) => setRefundAddress(event.target.value)}
                    spellCheck={false}
                  />
                </label>
              ) : null}
              {quote && !quote.accept && !quote.needsRefund ? <p className="pay-summary-note">{quote.reason}</p> : null}
              {phase === 'INCOMPLETE_DEPOSIT' && progress ? <DepositProgress {...progress} /> : null}
              {(method === 'transfer' || phase === 'INCOMPLETE_DEPOSIT') && quote?.accept && quote.depositAddress && variant ? (
                <TransferDetails
                  address={quote.depositAddress}
                  amount={sendAmount}
                  symbol={variant.token.symbol}
                  network={variant.name}
                  deadline={quote.deadline || new Date(Date.now() + 12 * 60 * 1000).toISOString()}
                />
              ) : null}
              {method === 'wallet' && phase !== 'INCOMPLETE_DEPOSIT' && quote?.accept && variant ? (
                <WalletPay
                  amount={sendAmount}
                  symbol={variant.token.symbol}
                  solana={variant.blockchain.toLowerCase() === 'sol'}
                  busy={busy === 'pay'}
                  onPay={() => void pay()}
                />
              ) : null}
              {paid ? (
                <p className="demo-checkout-quote-value">
                  Paid.{' '}
                  <a href={`https://solscan.io/tx/${paid.signature}`} target="_blank" rel="noreferrer">
                    View the signature
                  </a>
                </p>
              ) : null}
            </div>
          )}

          {error ? <p className="demo-checkout-quote-value">{error}</p> : null}

          <PoweredBy />
        </div>
      </div>
  );
}
