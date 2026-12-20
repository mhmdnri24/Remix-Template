import type { InputHTMLAttributes } from "react";

export function Checkbox({
  label,
  tone,
  className = "",
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  label: React.ReactNode;
  tone?: "warn" | "err" | "info";
}) {
  return (
    <label className={`chk ${tone ?? ""} ${rest.disabled ? "dis" : ""} ${className}`}>
      <input type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  );
}

export function Radio({
  label,
  className = "",
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: React.ReactNode }) {
  return (
    <label className={`rad ${rest.disabled ? "dis" : ""} ${className}`}>
      <input type="radio" {...rest} />
      <span>{label}</span>
    </label>
  );
}

export function Switch(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="sw">
      <input type="checkbox" {...props} />
      <span className="tr" />
    </label>
  );
}
