import { companyProjectRoute } from "@/components/company/demo-route";
import { LiveProjectDecision } from "@/components/company/live-project";

export default function ProjectDecisionPage({ params }) {
  return companyProjectRoute(params.id, <LiveProjectDecision id={params.id} />);
}