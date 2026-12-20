import { Button } from "./Button";

export function Dialog({
  open,
  title,
  onClose,
  onConfirm,
  confirmLabel = "Simpan",
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onConfirm?: () => void;
  confirmLabel?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="dlg-backdrop" onClick={onClose}>
      <div className="dlg-box" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="dlg-h">{title}</div>
        <div className="dlg-b">{children}</div>
        <div className="dlg-f">
          <Button onClick={onClose}>Batal</Button>
          {onConfirm && (
            <Button variant="emph" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ToastContainer({ messages }: { messages: { id: number; text: string }[] }) {
  if (messages.length === 0) return null;
  return (
    <div className="toasts-wrap" aria-live="polite">
      {messages.map((m) => (
        <div key={m.id} className="toast">
          {m.text}
        </div>
      ))}
    </div>
  );
}
