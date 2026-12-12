type Props = {
  busy?: boolean;
  /** Shown with the spinner while busy (defaults to the idle label). */
  busyLabel?: string;
  children: string;
};

/** Idle label; when busy: spinner + busyLabel (or the same label). */
export function DemoButtonLabel({ busy, busyLabel, children }: Props) {
  const label = busy ? (busyLabel ?? children) : children;
  return (
    <span className="demo-btn-label">
      {busy ? <span className="demo-spinner" aria-hidden /> : null}
      <span>{label}</span>
    </span>
  );
}
