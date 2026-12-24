/** Client-safe survey labels (no server/AWS imports). */
export function surveyDisplayTitle(survey) {
  const equipmentTag = String(survey?.equipmentTag || "").trim();
  if (equipmentTag) return equipmentTag;
  const name = String(survey?.surveyName || survey?.name || "").trim();
  return name || "Survey";
}

export function surveyCardSubtitle(survey) {
  const raw = String(survey?.typicalFor ?? "").trim();
  const qty = /^\d+(\.\d+)?$/.test(raw) ? raw : "1";
  return `Qty: ${qty}`;
}