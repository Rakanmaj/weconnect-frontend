import { companyProjectRoute } from "@/components/company/demo-route";
import { LiveProjectEvaluation } from "@/components/company/live-evaluation";

export default function ProjectEvaluationPage({ params }) {
  return companyProjectRoute(params.id, <LiveProjectEvaluation key={params.id} id={params.id} />);
}