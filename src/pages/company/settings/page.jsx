import { Lock, Mail } from "lucide-react";
import { PageHeader, FormField, SectionHeader } from "@/components/ui/common";
import { DataCard } from "@/components/ui/data-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/filter-select";

export default function CompanySettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Account preferences and notification controls." />

      <div className="grid max-w-2xl gap-6">
        <DataCard>
          <SectionHeader
            title="Notifications"
            description="Choose which events send email to your team."
          />
          {[
            "New project submissions",
            "Interview responses",
            "Evaluation reminders",
            "Payment confirmations",
          ].map(item => (
            <label
              key={item}
              className="flex min-h-11 items-center justify-between border-b border-slate-100 py-3 last:border-0"
            >
              <span className="text-body-sm text-slate-900">{item}</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
            </label>
          ))}
        </DataCard>

        <DataCard>
          <div className="mb-4 flex items-center gap-2">
            <Lock className="h-5 w-5 text-slate-500" />
            <SectionHeader title="Security" className="mb-0" />
          </div>
          <FormField label="Current password">
            <Input type="password" className="border-slate-200 bg-white" autoComplete="current-password" />
          </FormField>
          <FormField label="New password">
            <Input type="password" className="border-slate-200 bg-white" autoComplete="new-password" />
          </FormField>
          <Button className="min-h-11">Update password</Button>
        </DataCard>

        <DataCard>
          <div className="mb-4 flex items-center gap-2">
            <Mail className="h-5 w-5 text-slate-500" />
            <SectionHeader title="Billing contact" className="mb-0" />
          </div>
          <FormField label="Email" helper="Invoices and receipts will copy this address.">
            <Input type="email" placeholder="billing@company.com" className="border-slate-200 bg-white" />
          </FormField>
          <Button variant="secondary" className="min-h-11">
            Save
          </Button>
        </DataCard>

        <DataCard>
          <SectionHeader title="Preferences" description="Regional and display defaults." />
          <FormField label="Time zone">
            <FilterSelect defaultValue="UTC" aria-label="Time zone" className="w-full max-w-md">
              <option value="UTC">UTC</option>
              <option value="America/New_York">Eastern (US)</option>
              <option value="Europe/London">London</option>
            </FilterSelect>
          </FormField>
        </DataCard>
      </div>
    </>
  );
}