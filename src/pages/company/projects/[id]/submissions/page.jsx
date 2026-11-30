import { companyProjectRoute } from "@/components/company/demo-route";
import { LiveProjectSubmissions } from "@/components/company/live-evaluation";

export default function ProjectSubmissionsPage({ params }) {
  return companyProjectRoute(params.id, <LiveProjectSubmissions id={params.id} />);
}