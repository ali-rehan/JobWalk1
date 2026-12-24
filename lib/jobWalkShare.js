export function buildJobWalkShareText(walk) {
  const lines = Array.isArray(walk?.sharedLines) ? walk.sharedLines : [];
  const heading = walk?.shareMode === "full" ? "Full survey" : "Selected survey information";
  return [
    `Job walk: ${walk?.name || ""}`,
    walk?.projectNumber ? `Project: ${walk.projectNumber}` : "",
    `Customer: ${walk?.customerName || ""}`,
    walk?.address ? `Address: ${walk.address}` : "",
    `Conducted by: ${walk?.conductedBy || ""}`,
    walk?.surveyName ? `Survey: ${walk.surveyName}` : "",
    "",
    heading,
    ...lines,
  ]
    .filter((line) => line !== "")
    .join("\n");
}
