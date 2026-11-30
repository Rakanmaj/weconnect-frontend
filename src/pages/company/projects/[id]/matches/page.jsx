import { companyProjectRoute } from "@/components/company/demo-route";
import { ProjectMatches } from "@/components/company/live-project";

export default function ProjectMatchesPage({ params }) {
  return companyProjectRoute(params.id, <ProjectMatches key={params.id} id={params.id} />);
}