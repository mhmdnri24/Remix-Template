import { useId } from "react";

export function BrandLogo() {
  const gid = useId().replace(/:/g, "");
  return (
    <svg width="62" height="29" viewBox="0 0 62 29" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00b8f1" />
          <stop offset="1" stopColor="#0070f2" />
        </linearGradient>
      </defs>
      <polygon points="0,0 62,0 36,29 0,29" fill={`url(#${gid})`} />
      <text
        x="4"
        y="22"
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="21"
        fontWeight="900"
        fontStyle="italic"
        fill="#fff"
        letterSpacing="-.5"
      >
        ERHA
      </text>
    </svg>
  );
}