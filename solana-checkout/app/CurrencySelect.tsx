'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FIAT } from '@/lib/constants';

type Props = {
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
};

export function CurrencySelect({ value, onChange, disabled }: Props) {
  const current = FIAT.find((item) => item.code === value) ?? FIAT[0];
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const cursorRef = useRef(0);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [box, setBox] = useState<{ top: number; left: number; width: number } | null>(null);
  onChangeRef.current = onChange;
  cursorRef.current = cursor;

  function place() {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = 280;
    const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
    const below = rect.bottom + 8;
    const menuHeight = 320;
    const top = below + menuHeight > window.innerHeight - 12 ? Math.max(12, rect.top - menuHeight - 8) : below;
    setBox({ top, left, width });
  }

  useEffect(() => {
    if (!open) return;
    place();
    const selected = Math.max(0, FIAT.findIndex((item) => item.code === value));
    setCursor(selected);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setCursor((index) => Math.min(FIAT.length - 1, index + 1));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setCursor((index) => Math.max(0, index - 1));
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const item = FIAT[cursorRef.current];
        if (item) onChangeRef.current(item.code);
        setOpen(false);
      }
    };
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, cursor]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="fx-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Currency, ${current.label}`}
        disabled={disabled}
        onClick={() => setOpen((next) => !next)}
      >
        <img className="fx-flag" src={`/flags/${current.flag}.svg`} alt="" />
        <span>{current.code}</span>
        <svg className="fx-chevron" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.2 4.3 6 8l3.8-3.7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      {open && box
        ? createPortal(
            <div
              ref={menuRef}
              className="fx-menu"
              role="listbox"
              aria-label="Currency"
              style={{ top: box.top, left: box.left, width: box.width }}
            >
              {FIAT.map((item, index) => (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  className="fx-option"
                  aria-selected={item.code === value}
                  data-active={index === cursor}
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => {
                    onChange(item.code);
                    setOpen(false);
                  }}
                >
                  <img className="fx-flag" src={`/flags/${item.flag}.svg`} alt="" />
                  <span className="fx-name">{item.label}</span>
                  <span className="fx-code">{item.code}</span>
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

