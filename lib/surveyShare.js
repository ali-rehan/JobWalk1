/** Lines the user marked with ShareBox on the Show Survey screen. */
export function linesWithShareBoxEnabled(lines) {
  return (Array.isArray(lines) ? lines : [])
    .filter((line) => line?.ShareBox)
    .map((line) => ({ ...line }));
}

export function formatSurveyLineForShare(line) {
  const title = String(line?.field1 || "").trim();
  if (!title) return "";
  const parts = [title];
  const optionIndex = line?.CheckValue;
  if (optionIndex !== "" && optionIndex != null) {
    const label = line?.Options?.[Number(optionIndex)]?.label;
    if (label) parts.push(`  ${label}`);
  }
  const notes = String(line?.VariableInput || "").trim();
  if (notes) parts.push(`  Notes: ${notes}`);
  return parts.join("\n");
}

export function buildPublicShareSurveyPath({ projectNumber, surveyId, token }) {
  const params = new URLSearchParams();
  const id = String(surveyId || "").trim();
  const project = String(projectNumber || "").trim();
  const shareToken = String(token || "").trim();
  if (id) params.set("surveyId", id);
  if (project) params.set("project", project);
  if (shareToken) params.set("token", shareToken);
  return `/job-walk/ShareSurvey?${params.toString()}`;
}

export function buildShowSurveyShareText({
  mode,
  draft,
  surveyName,
  equipmentTag,
  typicalFor,
  lines,
  shareUrl,
}) {
  const included =
    mode === "all" ? lines : (lines || []).filter((line) => line?.ShareBox);
  const sharedBlocks = included.map(formatSurveyLineForShare).filter(Boolean);
  const heading = mode === "all" ? "Full survey" : "Selected survey information";
  return [
    draft?.name ? `Job walk: ${draft.name}` : "",
    draft?.projectNumber ? `Project: ${draft.projectNumber}` : "",
    draft?.customerName ? `Customer: ${draft.customerName}` : "",
    draft?.address ? `Address: ${draft.address}` : "",
    surveyName ? `Survey: ${surveyName}` : "",
    equipmentTag ? `Equipment tag: ${equipmentTag}` : "",
    typicalFor ? `Quantity (typical): ${typicalFor}` : "",
    "",
    heading,
    ...sharedBlocks,
    "",
    shareUrl ? `View survey: ${shareUrl}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}