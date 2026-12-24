import { Select } from "~/components/horizon-ui-kit";
import { compact, Field } from "~/components/PrUi";
import type { BindField, PoOptions } from "./po-form.types";

export function PoTermsTab({
  options,
  bind,
}: {
  options: PoOptions;
  bind: BindField;
}) {
  return (
    <div className="grid max-w-2xl gap-2">
      <Field label="Payment Term">
        <Select className={compact} {...bind("paymentTermId")}>
          <option value="">Select payment term</option>
          {options.paymentTerms.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Shipping">
        <Select className={compact} {...bind("shippingMethodId")}>
          <option value="">Select shipping method</option>
          {options.shippingMethods.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
