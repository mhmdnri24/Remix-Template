
import { Form } from "react-router";

import { Button } from "~/components/horizon-ui-kit/components/Button";
import {
  Input,
  Label,
  Select,
} from "~/components/horizon-ui-kit/components/Field";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Badge } from "~/components/horizon-ui-kit/components/Feedback";
import { Save } from "lucide-react";

export type CompanyFormData = {
  companyCode: string;
  companyName: string;
  legalName: string;
  taxNumber: string;
  baseCurrencyId: string;
  isActive: boolean;
};

type CurrencyOption = {
  id: string;
  currencyCode: string;
  currencyName: string;
};

type Props = {
  company: CompanyFormData;
  currencies: CurrencyOption[];
  isSubmitting?: boolean;
};

export default function CompanyPage({
  company,
  currencies,
  isSubmitting = false,
}: Props) {
  return (
    <Form method="post" className="space-y-5">
      <Panel>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-semibold text-base">
              General Information
            </h2>
            <p className="text-sm text-[#64788b] mt-1">
              Basic legal and identification information.
            </p>
          </div>

          <Badge tone="info">Company Profile</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label required>Company Code</Label>
            <Input
              name="companyCode"
              defaultValue={company.companyCode}
              placeholder="e.g. DEMO"
              required
              maxLength={30}
            />
          </div>

          <div>
            <Label required>Company Name</Label>
            <Input
              name="companyName"
              defaultValue={company.companyName}
              placeholder="Company name"
              required
              maxLength={150}
            />
          </div>

          <div>
            <Label>Legal Name</Label>
            <Input
              name="legalName"
              defaultValue={company.legalName}
              placeholder="Registered legal name"
              maxLength={200}
            />
          </div>

          <div>
            <Label>Tax Number (NPWP)</Label>
            <Input
              name="taxNumber"
              defaultValue={company.taxNumber}
              placeholder="Tax identification number"
              maxLength={50}
            />
          </div>
        </div>
      </Panel>

      <Panel>
        <div className="mb-5">
          <h2 className="font-semibold text-base">
            Financial Settings
          </h2>
          <p className="text-sm text-[#64788b] mt-1">
            Default financial configuration for this company.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label required>Base Currency</Label>
            <Select
              name="baseCurrencyId"
              defaultValue={company.baseCurrencyId}
              required
            >
              <option value="">Select currency</option>
              {currencies.map((currency) => (
                <option key={currency.id} value={currency.id}>
                  {currency.currencyCode} - {currency.currencyName}
                </option>
              ))}
            </Select>
            <p className="text-xs text-[#64788b] mt-1">
              Used as the company's functional accounting currency.
            </p>
          </div>

          <div>
            <Label>Company Status</Label>
            <Select
              name="isActive"
              defaultValue={String(company.isActive)}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          </div>
        </div>
      </Panel>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="emph"
          disabled={isSubmitting}
        >
          <Save size={16} />
          {isSubmitting ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </Form>
  );
}
