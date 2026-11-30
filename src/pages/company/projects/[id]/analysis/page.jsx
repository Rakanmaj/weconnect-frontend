import { companyProjectRoute } from "@/components/company/demo-route";
import { LiveProjectAnalysis } from "@/components/company/live-project";

export default function ProjectAnalysisPage({ params }) {
  return companyProjectRoute(params.id, <LiveProjectAnalysis id={params.id} />);
}