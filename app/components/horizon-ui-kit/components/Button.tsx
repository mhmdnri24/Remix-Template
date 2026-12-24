import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant =
  | "default"
  | "emph"
  | "accept"
  | "reject"
  | "attn"
  | "neutral"
  | "ghost";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  small?: boolean;
  iconOnly?: boolean;
};

export const VARIANT_MAP: Record<ButtonVariant, string> = {
  default: "",
  emph: "btn-emph",
  accept: "btn-accept",
  reject: "btn-reject",
  attn: "btn-attn",
  neutral: "btn-neutral",
  ghost: "btn-ghost",
};

export function Button({
  variant = "default",
  small,
  iconOnly,
  className = "",
  type = "button",
  ...rest
}: Props) {
  const cls = [
    "btn",
    VARIANT_MAP[variant],
    small ? "btn-sm" : "",
    iconOnly ? "btn-icon" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <button type={type} className={cls} {...rest} />;
}
