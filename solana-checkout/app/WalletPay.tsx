'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';

function shortAddress(value: string) {
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

export function WalletPay({
  amount,
  symbol,
  solana,
  busy,
  onPay,
}: {
  amount: string;
  symbol: string;
  solana: boolean;
  busy: boolean;
  onPay: () => void;
}) {
  const { publicKey, connected, disconnect } = useWallet();
  const { setVisible } = useWalletModal();

  if (!solana) {
    return (
      <div className="demo-wallet-slot">
        <div className="pay-wallet">
          <p className="muted small">
            Paying from a connected wallet isn&apos;t available for {symbol}. Send it yourself using Transfer.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="demo-wallet-slot">
      <div className="pay-wallet">
        {!connected || !publicKey ? (
          <button type="button" className="pay-button" onClick={() => setVisible(true)}>
            <span className="pay-button-label">
              <span>Connect wallet</span>
            </span>
          </button>
        ) : (
          <>
            <p className="small">
              Paying from <span>{shortAddress(publicKey.toBase58())}</span>{' '}
              <button type="button" className="link-button" onClick={() => void disconnect()} disabled={busy}>
                Disconnect
              </button>
            </p>
            <button type="button" className="pay-button" onClick={onPay} disabled={busy} aria-busy={busy}>
              <span className="pay-button-label">
                {busy ? <span className="pay-button-spinner" aria-hidden /> : null}
                <span>{busy ? 'Confirm in your wallet' : `Pay ${amount} ${symbol}`}</span>
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
