import Link from "@/router";
import { BarChart3, CreditCard, DollarSign, Receipt } from "lucide-react";
import { EmptyState, PageHeader, SectionHeader } from "@/components/ui/common";
import { StatCard } from "@/components/ui/stat-card";
import { ResponsiveDataView } from "@/components/ui/responsive-data-view";
import { StatusBadge } from "@/components/ui/status-badges";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useResource } from "@/lib/api";
import { LoadingProfile } from "@/components/account/profile-tools";

export default function CompanyPaymentsPage() {
  const hires = useResource("/company/projects/hires");

  const payments = (hires.data?.items ?? []).map(hire => ({
    id: hire.id,
    invoice: `HIRE-${String(hire.id).slice(0, 8)}`,
    project: hire.title || "Project hire",
    amount: Number(hire.fee_amount) || 0,
    status: "Paid",
    date: hire.created_at?.slice(0, 10) || "—",
  }));

  const totalPaid = payments.filter(p => p.status === "Paid").reduce((s, p) => s + p.amount, 0);
  const pending = payments.filter(p => p.status === "Pending").reduce((s, p) => s + p.amount, 0);

  if (!hires.data && !hires.error) return <LoadingProfile error={hires.error} />;

  const columns = [
    { key: "invoice", header: "Invoice", cell: row => <span className="font-medium">{row.invoice}</span> },
    { key: "project", header: "Project", cell: row => row.project },
    {
      key: "amount",
      header: "Amount",
      cell: row => <span className="tabular-nums font-medium">${row.amount.toLocaleString()}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: row => <StatusBadge status={row.status} />,
    },
    { key: "date", header: "Date", cell: row => row.date },
  ];

  return (
    <>
      <PageHeader title="Payments" description="WeConnect fees from recorded hires on your projects." />

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <StatCard label="Total paid" value={`$${totalPaid.toLocaleString()}`} icon={DollarSign} accent="success" />
        <StatCard label="Outstanding" value={`$${pending.toLocaleString()}`} icon={Receipt} accent="teal" change={pending ? "Action required" : "All clear"} />
        <StatCard label="Transactions" value={payments.length} icon={CreditCard} accent="primary" />
      </div>

      <Card className="mb-8 border-slate-200 bg-white">
        <CardContent className="pt-6">
          <SectionHeader title="Monthly spend" description="Invoice charting will appear when billing integrations are enabled." />
          <EmptyState
            icon={BarChart3}
            title="No spend chart yet"
            description="Hire fees are listed below. Full billing history will chart here later."
            className="border-0 bg-slate-50/50 py-10 shadow-none"
          />
        </CardContent>
      </Card>

      <ResponsiveDataView
        data={payments}
        columns={columns}
        searchKeys={["invoice", "project", "status"]}
        searchPlaceholder="Search payments..."
        getRowId={row => row.id}
        emptyState={{
          icon: Receipt,
          title: "No payment history",
          description: "WeConnect fees appear when you record hires on paid projects.",
          action: (
            <Button asChild size="sm">
              <Link href="/company/projects">View projects</Link>
            </Button>
          ),
        }}
      />
    </>
  );
}