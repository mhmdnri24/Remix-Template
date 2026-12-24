import { Select } from "~/components/horizon-ui-kit";
import { compact, Field } from "~/components/PrUi";
import type { PurchaseOrderSourceType } from "../purchase-order.server";
import type { PoOptions } from "./po-form.types";

export function PoSourceTab({
  sourceType,
  awardId,
  directPurchaseId,
  options,
  onSelectAward,
  onSelectDirectPurchase,
}: {
  sourceType: PurchaseOrderSourceType;
  awardId: string;
  directPurchaseId: string;
  options: PoOptions;
  onSelectAward: (awardId: string) => void;
  onSelectDirectPurchase: (dpId: string) => void;
}) {
  return (
    <div className="grid max-w-2xl gap-2">
      {sourceType === "AWARD" && (
        <Field label="Award *">
          <Select
            className={compact}
            value={awardId}
            onChange={(e: { target: { value: string } }) => onSelectAward(e.target.value)}
          >
            <option value="">Select approved award</option>
            {options.awards.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {sourceType === "DIRECT_PURCHASE" && (
        <Field label="Direct PO *">
          <Select
            className={compact}
            value={directPurchaseId}
            onChange={(e: { target: { value: string } }) => onSelectDirectPurchase(e.target.value)}
          >
            <option value="">Select confirmed direct purchase</option>
            {options.directPurchases.map((dp) => (
              <option key={dp.id} value={dp.id}>
                {dp.label}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {sourceType === "STANDALONE" && (
        <p className="text-sm text-[#556b82]">
          PO Standalone tidak terikat ke Award maupun Direct Purchase. Pilih Vendor dan isi baris PO
          langsung pada tab PO Lines.
        </p>
      )}
    </div>
  );
}
