type Props = {
  id?: string;
  errors?: string[];
};

export function FieldError({ id, errors }: Props) {
  if (!errors || errors.length === 0) return null;

  return (
    <p id={id} role="alert" className="mt-1 text-xs text-[#aa0808]">
      {errors[0]}
    </p>
  );
}
