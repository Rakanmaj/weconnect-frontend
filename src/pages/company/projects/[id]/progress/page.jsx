import { companyProjectRoute } from "@/components/company/demo-route";
import { LiveProjectProgress } from "@/components/company/live-evaluation";

export default function ProjectProgressPage({ params }) {
  return companyProjectRoute(params.id, <LiveProjectProgress id={params.id} />);
}