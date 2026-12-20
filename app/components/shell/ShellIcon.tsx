const PATHS = {
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  chevron: <path d="M4 8.5l8 8 8-8" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </>
  ),
  gem: (
    <>
      <path d="M12 21L3 11l4-6h10l4 6z" />
      <path
        d="M12 9.5c-1.2-1.4-3.2-.4-2.6 1.1.4 1 2.6 2.3 2.6 2.3s2.2-1.3 2.6-2.3c.6-1.5-1.4-2.5-2.6-1.1z"
        strokeWidth={1.5}
      />
    </>
  ),
  bell: <path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4l2-2zM10 21h4" />,
  headset: (
    <>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="13" width="4" height="6" rx="2" />
      <rect x="17" y="13" width="4" height="6" rx="2" />
      <path d="M19 19c0 2-2 3-5 3" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17v.01" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </>
  ),
};

export type ShellIconName = keyof typeof PATHS;

type Props = {
  name: ShellIconName;
  size?: number;
  strokeWidth?: number;
};

export function ShellIcon({ name, size = 20, strokeWidth = 1.8 }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {PATHS[name]}
    </svg>
  );
}