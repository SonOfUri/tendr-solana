'use client';

import type { DepositPhase } from '@/lib/intents';

type Props = {
  status: DepositPhase;
  originTxHash: string | null;
  destinationTxHash: string | null;
  destinationExplorerUrl: string | null;
};

function safeUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function shortHash(hash: string) {
  return hash.length > 14 ? `${hash.slice(0, 8)}…${hash.slice(-6)}` : hash;
}

function TxLine({ label, hash, href }: { label: string; hash: string | null; href: string | null }) {
  if (!hash) return null;
  return (
    <p className="pay-progress-tx">
      <span>{label}</span>{' '}
      {href ? (
        <a href={href} target="_blank" rel="noreferrer">
          {shortHash(hash)}
        </a>
      ) : (
        <span className="pay-progress-hash">{shortHash(hash)}</span>
      )}
    </p>
  );
}

export function DepositProgress({ status, originTxHash, destinationTxHash, destinationExplorerUrl }: Props) {
  const destinationHref = safeUrl(destinationExplorerUrl);

  if (status === 'SUCCESS') {
    return (
      <section className="pay-progress" aria-labelledby="pay-done-title">
        <h3 id="pay-done-title">Payment complete</h3>
        <p className="pay-progress-note">USDC is in the Solana address from Customise experience.</p>
        <TxLine label="Deposit" hash={originTxHash} href={null} />
        <TxLine label="USDC" hash={destinationTxHash} href={destinationHref} />
      </section>
    );
  }

  if (status === 'REFUNDED') {
    return (
      <section className="pay-progress" aria-labelledby="pay-refund-title">
        <h3 id="pay-refund-title">Your money was returned</h3>
        <p className="pay-progress-note">
          This order wasn&apos;t paid. The money you sent was sent back to you. The cost of sending it back is taken
          from the amount returned.
        </p>
      </section>
    );
  }

  if (status === 'FAILED') {
    return (
      <section className="pay-progress" aria-labelledby="pay-failed-title">
        <h3 id="pay-failed-title">We couldn&apos;t complete this payment</h3>
        <p className="pay-progress-note">Please start the checkout again. Don&apos;t send more to this address.</p>
      </section>
    );
  }

  if (status === 'INCOMPLETE_DEPOSIT') {
    return (
      <section className="pay-progress" aria-labelledby="pay-topup-title">
        <h3 id="pay-topup-title">You sent less than the full amount</h3>
        <p className="pay-progress-note">
          Send the rest to the same address before the timer ends. If it doesn&apos;t arrive in time, what you sent is
          returned to you.
        </p>
      </section>
    );
  }

  const converting = status === 'PROCESSING';
  const steps = [
    { label: 'Payment detected', state: 'done' as const },
    { label: 'Converting', state: converting ? ('current' as const) : ('todo' as const) },
    { label: 'Settled', state: 'todo' as const },
  ];

  return (
    <section className="pay-progress" aria-labelledby="pay-progress-title">
      <h3 id="pay-progress-title">We&apos;ve got your payment</h3>
      <ol className="pay-steps">
        {steps.map((step) => (
          <li key={step.label} data-state={step.state} aria-current={step.state === 'current' ? 'step' : undefined}>
            <span aria-hidden>{step.state === 'done' ? '✓' : step.state === 'current' ? '◌' : '○'}</span> {step.label}
            {step.state === 'current' ? '…' : ''}
          </li>
        ))}
      </ol>
      <p className="pay-progress-note">
        This usually takes a minute or two. You can leave this page. USDC is sent to the Solana address from Customise
        experience.
      </p>
      <TxLine label="Deposit" hash={originTxHash} href={null} />
    </section>
  );
}
