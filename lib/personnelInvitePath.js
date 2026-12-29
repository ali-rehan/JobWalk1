export function normalizeInvitePosition(value) {
  const position = String(value || "").trim();
  if (position === "Admin" || position === "Field") return position;
  return "";
}

export function buildPersonnelInvitePath({
  companyId,
  companyName,
  position,
  origin = "",
}) {
  const params = new URLSearchParams();
  const id = String(companyId || "").trim();
  const name = String(companyName || "").trim();
  const role = normalizeInvitePosition(position);
  if (id) params.set("companyId", id);
  if (name) params.set("companyName", name);
  if (role) params.set("position", role);
  const path = `/personnel/invite?${params.toString()}`;
  if (origin) return `${String(origin).replace(/\/$/, "")}${path}`;
  return path;
}