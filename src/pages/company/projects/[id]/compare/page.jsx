import { companyProjectRoute } from "@/components/company/demo-route";
import { LiveProjectCompare } from "@/components/company/live-evaluation";

export default function ProjectComparePage({ params }) {
  return companyProjectRoute(params.id, <LiveProjectCompare key={params.id} id={params.id} />);
}