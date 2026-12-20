import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Button } from "./Button";
import { Icon } from "./Icon";

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="text-sm flex items-center gap-1 text-[#556b82]" aria-label="Breadcrumb">
      {items.map((item, idx) => {
        const last = idx === items.length - 1;
        return (
          <span key={item.label} className="inline-flex items-center gap-1">
            {item.to && !last ? (
              <Link to={item.to} className="text-[#0064d9] hover:underline">
                {item.label}
              </Link>
            ) : (
              <span>{item.label}</span>
            )}
            {!last && <Icon name="chev-r" style={{ width: 12, height: 12 }} />}
          </span>
        );
      })}
    </nav>
  );
}

export function Tabs({
  tabs,
  activeId,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === activeId}
          className={`tab ${t.id === activeId ? "active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function MenuButton({
  label,
  items,
}: {
  label: string;
  items: { label: string; onClick: () => void; separated?: boolean }[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div className="relative inline-block" ref={ref}>
      <Button onClick={() => setOpen((v) => !v)}>
        {label}
        <Icon name="chev-d" style={{ width: 12, height: 12 }} />
      </Button>
      {open && (
        <div className="hz-menu" role="menu">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={`mi ${item.separated ? "sep" : ""}`}
              onClick={() => {
                item.onClick();
                setOpen(false);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
