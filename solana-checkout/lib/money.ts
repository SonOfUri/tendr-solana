type Dec = { digits: bigint; scale: number };

function parseDec(value: string): Dec | null {
  const trimmed = value.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  const [whole, frac = ''] = trimmed.split('.');
  return { digits: BigInt((whole ?? '0') + frac), scale: frac.length };
}

function ceilDiv(numerator: bigint, denominator: bigint): bigint {
  return (numerator + denominator - 1n) / denominator;
}

/** `amount / rate`, rounded up, as an integer with `outScale` decimal places. */
export function divideCeil(amount: string, rate: string, outScale: number): bigint {
  const left = parseDec(amount);
  const right = parseDec(rate);
  if (!left || !right || right.digits === 0n) {
    throw new Error('Amount and rate must be positive decimals');
  }
  const numerator = left.digits * 10n ** BigInt(right.scale + outScale);
  const denominator = right.digits * 10n ** BigInt(left.scale);
  return ceilDiv(numerator, denominator);
}

export function formatUnits(raw: bigint, scale: number): string {
  const negative = raw < 0n;
  const value = negative ? -raw : raw;
  const text = value.toString().padStart(scale + 1, '0');
  const whole = text.slice(0, text.length - scale);
  const frac = text.slice(text.length - scale).replace(/0+$/, '');
  const body = frac ? `${whole}.${frac}` : whole;
  return negative ? `-${body}` : body;
}

export function formatGrouped(amount: string, maxFrac = 6): string {
  const [whole, frac = ''] = amount.split('.');
  const grouped = (whole ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const shown = frac.slice(0, maxFrac).replace(/0+$/, '');
  return shown ? `${grouped}.${shown}` : grouped;
}
