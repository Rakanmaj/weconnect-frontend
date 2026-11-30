import { notFound } from "@/router";
import { isLiveProject } from "@/lib/demo-mode";

/** Company project sub-routes: live UUID projects only. */
export function companyProjectRoute(id, live) {
  if (!isLiveProject(id)) notFound();
  return live;
}

/** Developer assignment routes: live UUID assignments only. */
export function developerAssignmentRoute(id, live) {
  if (!isLiveProject(id)) notFound();
  return live;
}