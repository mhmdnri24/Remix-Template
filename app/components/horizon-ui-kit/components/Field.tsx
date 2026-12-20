import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Icon } from "./Icon";

export type ValueState = "none" | "ok" | "info" | "warn" | "err";

const STATE_CLASS: Record<ValueState, string> = {
  none: "",
  ok: "field-ok",
  info: "field-info",
  warn: "field-warn",
  err: "field-err",
};

export function Label({
  children,
  required,
  htmlFor,
}: {
  children: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
}) {
  return (
    <label htmlFor={htmlFor} className={`lbl ${required ? "req" : ""}`}>
      {children}
    </label>
  );
}

export function Input({
  state = "none",
  className = "",
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { state?: ValueState }) {
  return <input className={`field ${STATE_CLASS[state]} ${className}`} {...rest} />;
}

export function Textarea({
  state = "none",
  className = "",
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { state?: ValueState }) {
  return <textarea className={`field ${STATE_CLASS[state]} ${className}`} {...rest} />;
}

export function Select({
  state = "none",
  className = "",
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { state?: ValueState }) {
  return <select className={`field sel-native ${STATE_CLASS[state]} ${className}`} {...rest} />;
}

export function SearchField(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <input
        {...props}
        className={`field pr-9 ${props.className ?? ""}`}
        placeholder={props.placeholder ?? "Search..."}
      />
      <Icon name="search" className="absolute right-3 top-[10px] pointer-events-none" />
    </div>
  );
}
