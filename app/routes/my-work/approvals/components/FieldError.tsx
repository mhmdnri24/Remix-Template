export function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-[#aa0808]">{message}</p> : null;
}
