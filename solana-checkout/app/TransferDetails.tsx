'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

const QUOTE_WINDOW_MS = 12 * 60 * 1000;

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function CopyChip({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const timer = window.setTimeout(() => setState('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [state]);

  return (
    <button
      type="button"
      className="demo-copy-chip"
      aria-label={label}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(
          () => setState('copied'),
          () => setState('failed'),
        );
      }}
    >
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Failed' : 'Copy'}
    </button>
  );
}

function QrImage({ value }: { value: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let live = true;
    void QRCode.toDataURL(value, { margin: 1, width: 148 }).then((url) => {
      if (live) setSrc(url);
    });
    return () => {
      live = false;
    };
  }, [value]);
  if (!src) return <div className="qr" style={{ width: 148, height: 148 }} aria-hidden />;
  return <img className="qr" src={src} alt="" width={148} height={148} />;
}

export function TransferDetails({
  address,
  amount,
  symbol,
  network,
  deadline,
}: {
  address: string;
  amount: string;
  symbol: string;
  network: string;
  deadline: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = Date.parse(deadline) - now;
  const expired = left <= 0;
  const progress = Math.min(1, Math.max(0, left / QUOTE_WINDOW_MS));

  return (
    <div className="demo-transfer">
      <div className="demo-transfer-timer" data-expired={expired ? 'true' : 'false'} role="status">
        <div className="demo-transfer-timer-top">
          <span className="demo-transfer-timer-label">{expired ? 'Price expired' : 'Price holds for'}</span>
          <span className="demo-transfer-timer-value">{formatCountdown(left)}</span>
        </div>
        <div className="demo-transfer-timer-track" aria-hidden>
          <div className="demo-transfer-timer-fill" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>

      <div className="demo-transfer-qr">
        <QrImage value={address} />
      </div>

      <div className="demo-transfer-row">
        <div>
          <p className="demo-transfer-label">Amount</p>
          <p className="demo-transfer-value">
            {amount} {symbol}
          </p>
        </div>
        <CopyChip value={amount} label={`Copy amount ${amount} ${symbol}`} />
      </div>

      <div className="demo-transfer-row">
        <div className="demo-transfer-addr-wrap">
          <p className="demo-transfer-label">Deposit address</p>
          <p className="demo-transfer-addr">{address}</p>
        </div>
        <CopyChip value={address} label="Copy deposit address" />
      </div>

      <p className="demo-transfer-warn" role="note">
        Send only on <strong>{network}</strong>, exactly{' '}
        <strong>
          {amount} {symbol}
        </strong>
        . Wrong network or amount can lose funds.
      </p>
    </div>
  );
}
