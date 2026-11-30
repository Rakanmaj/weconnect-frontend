import Link from "@/router";
import { Building2 } from "lucide-react";
import { PageHeader, FormField, SectionHeader } from "@/components/ui/common";
import { DataCard } from "@/components/ui/data-card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/filter-select";
import { StatusBadge } from "@/components/ui/status-badges";
import { AuthError } from "@/lib/auth";
import { verificationLabel } from "@/lib/api";
import { EmailNotice, FileUpload, LoadingProfile, Notice, useEditableProfile } from "@/components/account/profile-tools";

export default function CompanyProfilePage() {
  const editor = useEditableProfile();
  if (!editor.data || !editor.draft) return <LoadingProfile error={editor.error} />;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Company profile"
        description="Save company details and business registration information."
        action={
          <Button variant="secondary" asChild className="min-h-11">
            <Link href="/company/verification">View verification</Link>
          </Button>
        }
      />
      <EmailNotice />
      <AuthError message={editor.error} />
      <Notice message={editor.message} />

      <DataCard className="mb-6">
        <SectionHeader title="Profile information" description="Shown to developers and used in contracts." />
        <StatusBadge status={verificationLabel(editor.data.verification.status)} className="mb-4" />
        <form
          onSubmit={event => {
            event.preventDefault();
            editor.save();
          }}
        >
          {Object.entries({
            name: "Company name",
            industry: "Industry",
            location: "Location",
            website: "Website",
            contactName: "Contact name",
            contactTitle: "Contact title",
            registrationNumber: "Registration number",
            registrationCountry: "Registration country",
          }).map(([key, label]) => (
            <FormField key={key} label={label} required={!key.startsWith("registration")}>
              <Input
                {...editor.field(key)}
                required={!key.startsWith("registration")}
                type={key === "website" ? "url" : "text"}
                className="border-slate-200 bg-white"
              />
            </FormField>
          ))}
          <FormField label="Company size">
            <FilterSelect {...editor.field("size")} aria-label="Company size" className="w-full">
              {["1-10", "11-50", "50-200", "200-500", "500+"].map(size => (
                <option key={size}>{size}</option>
              ))}
            </FilterSelect>
          </FormField>
          <FormField label="About">
            <Textarea {...editor.field("about")} rows={4} className="border-slate-200 bg-white" />
          </FormField>
          <p className="mb-4 text-body-sm text-slate-500">Changes to reviewed details require a new verification review.</p>
          <Button type="submit" loading={editor.busy} className="min-h-11">
            Save changes
          </Button>
        </form>
      </DataCard>

      <DataCard>
        <div className="mb-4 flex items-center gap-2">
          <Building2 className="h-5 w-5 text-slate-500" />
          <SectionHeader title="Registration documents" className="mb-0" />
        </div>
        <FileUpload kind="registration" title="Business registration document" files={editor.data.files} onChange={editor.reload} />
      </DataCard>
    </div>
  );
}