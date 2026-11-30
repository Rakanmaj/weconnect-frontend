/** Explicit demo vs production data — never treat failed API responses as demo. */
export function isUuid(id) {
  return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id || "");
}

export function isLiveProject(id) {
  return isUuid(id);
}

export function isAssignmentId(id) {
  return isUuid(id);
}