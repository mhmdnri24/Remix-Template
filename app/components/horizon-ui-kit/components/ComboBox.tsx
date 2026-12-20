import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

type Props = {
  items: string[];
  value?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  errorMessage?: string;
};

export function ComboBox({
  items,
  value = "",
  onChange,
  placeholder = "Pilih item...",
  errorMessage,
}: Props) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const filtered = items.filter((item) =>
    item.toLowerCase().includes(text.trim().toLowerCase())
  );

  return (
    <div ref={wrapRef} className={`cbx ${errorMessage ? "err" : ""}`}>
      <input
        className={`field ${errorMessage ? "field-err" : ""}`}
        value={text}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          onChange?.(e.target.value);
        }}
      />
      <button
        type="button"
        className="cbx-btn"
        aria-label="Buka pilihan"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="chev-d" />
      </button>

      {open && (
        <div className="popup">
          {errorMessage && (
            <div className="opt-err">
              <Icon name="err" />
              <span>{errorMessage}</span>
            </div>
          )}
          {filtered.length === 0 ? (
            <div className="opt text-[#556b82]">Tidak ada hasil</div>
          ) : (
            filtered.map((item) => (
              <div
                key={item}
                className={`opt ${item === text ? "sel" : ""}`}
                onClick={() => {
                  setText(item);
                  onChange?.(item);
                  setOpen(false);
                }}
              >
                {item}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
