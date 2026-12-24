import type { BigNumber } from "bignumber.js";
import { Select } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { compact, Field, money } from "~/components/PrUi";
import type { PurchaseOrderSourceType } from "../purchase-order.server";
import type { BindField, PoHead, PoOptions } from "./po-form.types";

export function PoOrderInfoFields({
  orderNumber,
  head,
  options,
  isSourced,
  bind,
}: {
  orderNumber?: string;
  head: PoHead;
  options: PoOptions;
  isSourced: boolean;
  bind: BindField;
}) {
  return (
    <>
      <Field label="Order Nbr.">
        <Input className={compact} readOnly value={orderNumber ?? "<NEW>"} />
      </Field>
      <Field label="Order Date *">
        <Input className={compact} type="date" {...bind("orderDate")} />
      </Field>
      <Field label="Expected Date">
        <Input className={compact} type="date" min={head.orderDate} {...bind("expectedDate")} />
      </Field>
      <Field label="Vendor *">
        <Select className={compact} disabled={isSourced} {...bind("vendorId")}>
          <option value="">Select vendor</option>
          {options.vendors.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Buyer">
        <Select className={compact} {...bind("buyerId")}>
          <option value="">Select buyer</option>
          {options.buyers.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}

export function PoSourceCurrencyFields({
  sourceType,
  options,
  bind,
  onSourceChange,
}: {
  sourceType: PurchaseOrderSourceType;
  options: PoOptions;
  bind: BindField;
  onSourceChange: (nextType: PurchaseOrderSourceType) => void;
}) {
  return (
    <>
      <Field label="Source Type *">
        <Select
          className={compact}
          value={sourceType}
          onChange={(e: { target: { value: string } }) =>
            onSourceChange(e.target.value as PurchaseOrderSourceType)
          }
        >
          <option value="STANDALONE">Standalone (Tanpa Sumber)</option>
          <option value="AWARD">PRQ Award</option>
          <option value="DIRECT_PURCHASE">Direct Purchase</option>
        </Select>
      </Field>
      <Field label="Currency *">
        <Select className={compact} {...bind("currencyId")}>
          {options.currencies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Exchange Rate">
        <Input className={compact} {...bind("exchangeRate")} />
      </Field>
      <Field label="Cost Center">
        <Select className={compact} {...bind("costCenterId")}>
          <option value="">Select cost center</option>
          {options.costCenters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Vendor Ref.">
        <Input className={compact} {...bind("vendorReferenceNumber")} />
      </Field>
      <Field label="Description">
        <Input className={compact} {...bind("description")} />
      </Field>
    </>
  );
}

export function PoTotalsFields({
  currencyCode,
  subtotal,
  discountTotal,
  taxTotal,
  grandTotal,
  bind,
}: {
  currencyCode?: string;
  subtotal: BigNumber;
  discountTotal: BigNumber;
  taxTotal: BigNumber;
  grandTotal: BigNumber;
  bind: BindField;
}) {
  return (
    <>
      <Field label="Currency">
        <Input className={compact} readOnly value={currencyCode ?? "—"} />
      </Field>
      <Field label="Subtotal">
        <Input className={`${compact} text-right`} readOnly value={money(subtotal.toNumber())} />
      </Field>
      <Field label="Discount">
        <Input
          className={`${compact} text-right`}
          readOnly
          value={money(discountTotal.toNumber())}
        />
      </Field>
      <Field label="Tax">
        <Input className={`${compact} text-right`} readOnly value={money(taxTotal.toNumber())} />
      </Field>
      <Field label="Freight">
        <Input className={`${compact} text-right`} {...bind("freightAmount")} />
      </Field>
      <Field label="Grand Total">
        <Input
          className={`${compact} text-right font-bold`}
          readOnly
          value={money(grandTotal.toNumber())}
        />
      </Field>
    </>
  );
}
