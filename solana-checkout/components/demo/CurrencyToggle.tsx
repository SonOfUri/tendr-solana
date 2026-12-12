'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FIAT } from '@/lib/constants';

type Props = {
  value: string;
  onChange: (code: string) => void;
};

type Thumb = { left: number; width: number };

export function CurrencyToggle({ value, onChange }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [thumb, setThumb] = useState<Thumb>({ left: 4, width: 0 });
  const [ready, setReady] = useState(false);

  const measure = () => {
    const track = trackRef.current;
    const btn = btnRefs.current[value];
    if (!track || !btn) return;
    const trackBox = track.getBoundingClientRect();
    const btnBox = btn.getBoundingClientRect();
    setThumb({
      left: btnBox.left - trackBox.left,
      width: btnBox.width,
    });
    setReady(true);
  };

  useLayoutEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(track);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div
      ref={trackRef}
      className="demo-scenario-toggle demo-currency-toggle"
      role="tablist"
      aria-label="Currency"
      data-ready={ready ? 'true' : 'false'}
    >
      <span
        className="demo-scenario-thumb"
        aria-hidden
        style={{
          transform: `translateX(${thumb.left}px)`,
          width: thumb.width || undefined,
        }}
      />
      {FIAT.map((item) => {
        const active = item.code === value;
        return (
          <button
            key={item.code}
            ref={(el) => {
              btnRefs.current[item.code] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            title={item.label}
            className="demo-scenario-opt"
            onClick={() => onChange(item.code)}
          >
            {item.code}
          </button>
        );
      })}
    </div>
  );
}
