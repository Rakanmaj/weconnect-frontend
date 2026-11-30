import { companyProjectRoute } from "@/components/company/demo-route";
import { LiveProjectOverview } from "@/components/company/live-project";

export default function ProjectDetailPage({ params }) {
  return companyProjectRoute(params.id, <LiveProjectOverview id={params.id} />);
}