import { useEffect } from "react";
import { Button, type ButtonVariant } from "./Button";

export type ModalSize = "sm" | "md" | "lg" | "xl";

const MODAL_MAX_WIDTH: Record<ModalSize, string> = {
  sm: "26rem",
  md: "36rem",
  lg: "52rem",
  xl: "68rem",
};

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  size = "md",
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
}: {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
}) {
  useEffect(() => {
    if (!open || !closeOnEscape) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, closeOnEscape, onClose]);

  if (!open) return null;

  return (
    <div
      className="dlg-backdrop"
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      <div
        className="dlg-box"
        style={{ width: `min(${MODAL_MAX_WIDTH[size]}, calc(100vw - 2rem))` }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {(title || showCloseButton) && (
          <div className="dlg-h flex items-center justify-between gap-3">
            <span>{title}</span>
            {showCloseButton && (
              <Button
                variant="ghost"
                small
                iconOnly
                aria-label="Tutup modal"
                onClick={onClose}
              >
                ×
              </Button>
            )}
          </div>
        )}
        <div className="dlg-b max-h-[75vh] overflow-y-auto">{children}</div>
        {footer !== undefined && <div className="dlg-f">{footer}</div>}
      </div>
    </div>
  );
}

export function Dialog({
  open,
  title,
  onClose,
  onConfirm,
  confirmLabel = "Simpan",
  confirmVariant = "emph",
  cancelLabel = "Batal",
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onConfirm?: () => void;
  confirmLabel?: string;
  confirmVariant?: ButtonVariant;
  cancelLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button onClick={onClose}>{cancelLabel}</Button>
          {onConfirm && (
            <Button variant={confirmVariant} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          )}
        </>
      }
    >
      {children}
    </Modal>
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