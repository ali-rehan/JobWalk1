const SURVEY_DEFAULT_OPTIONS = [
  { value: "Include", label: "Include" },
  { value: "Exclude", label: "Exclude" },
  { value: "N/A", label: "N/A" },
];

function surveyLineFromTemplate(line) {
  if (!line || typeof line !== "object") return null;
  const field1 = String(line.field1 || "").trim();
  if (!field1) return null;
  return {
    ...line,
    field1,
    Documents: Array.isArray(line.Documents) ? line.Documents : [],
    PhotoService: Array.isArray(line.PhotoService) ? line.PhotoService : [],
    VariableInput: String(line.VariableInput ?? ""),
    PhotoNotes: String(line.PhotoNotes ?? ""),
    Options:
      Array.isArray(line.Options) && line.Options.length
        ? line.Options
        : SURVEY_DEFAULT_OPTIONS,
    CheckValue: line.CheckValue == null ? "" : String(line.CheckValue),
  };
}

/** Maps API template list/detail (`Lines`) to survey form shape (`lines`). Safe for client bundles. */
export function surveyDefinitionFromTemplate(template) {
  const raw = template && typeof template === "object" ? template : {};
  const sourceLines = Array.isArray(raw.Lines) ? raw.Lines : [];
  const lines = sourceLines.map(surveyLineFromTemplate).filter(Boolean);
  return {
    id: String(raw.id || "").trim(),
    name: String(raw.name || "").trim() || "Survey",
    lines,
    information: String(raw.information || ""),
  };
}