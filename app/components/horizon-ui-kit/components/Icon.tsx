import type { SVGProps } from "react";

export type IconName =
  | "chev-d"
  | "chev-r"
  | "search"
  | "refresh"
  | "close"
  | "add"
  | "edit"
  | "delete"
  | "download"
  | "info"
  | "ok"
  | "warn"
  | "err";

const PATHS: Record<IconName, React.ReactNode> = {
  "chev-d": <path d="M4 8.5l8 8 8-8" strokeWidth={3} />,
  "chev-r": <path d="M9 4l8 8-8 8" strokeWidth={2.6} />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <path d="M20.5 3.5v5h-5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  add: <path d="M12 5v14M5 12h14" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4z" />,
  delete: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.01" />
    </>
  ),
  ok: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l3 3 5-6" />
    </>
  ),
  warn: (
    <>
      <path d="M12 3l10 18H2L12 3z" />
      <path d="M12 10v5M12 18v.01" />
    </>
  ),
  err: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </>
  ),
};

export function Icon({
  name,
  className = "",
  ...rest
}: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" className={`hz-i ${className}`} aria-hidden="true" {...rest}>
      {PATHS[name]}
    </svg>
  );
}
