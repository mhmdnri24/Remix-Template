import { Icon } from "./Icon";

export type SemanticTone = "info" | "ok" | "warn" | "err" | "none";

export function MessageStrip({
  tone = "info",
  children,
  onClose,
}: {
  tone?: Exclude<SemanticTone, "none">;
  children: React.ReactNode;
  onClose?: () => void;
}) {
  return (
    <div className={`strip strip-${tone}`}>
      <Icon name={tone} className="mt-0.5" />
      <div className="flex-1">{children}</div>
      {onClose && (
        <button type="button" className="x" aria-label="Tutup" onClick={onClose}>
          <Icon name="close" />
        </button>
      )}
    </div>
  );
}

export function Badge({
  tone = "none",
  children,
}: {
  tone?: SemanticTone;
  children: React.ReactNode;
}) {
  return <span className={`badge b-${tone}`}>{children}</span>;
}

export function ProgressBar({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="prog" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${clamped}%` }} />
    </div>
  );
}
