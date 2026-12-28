export function buildPublicShareSubGroupPath({ projectNumber, subProjectId, token }) {
  const params = new URLSearchParams();
  const project = String(projectNumber || "").trim();
  const group = String(subProjectId || "").trim();
  const shareToken = String(token || "").trim();
  if (project) params.set("project", project);
  if (group) params.set("group", group);
  if (shareToken) params.set("token", shareToken);
  return `/job-walk/ShareSubGroup?${params.toString()}`;
}