import { NewPageId } from "@/lib/utils";

const DEFAULT_OPTIONS = [
  { value: "Include", label: "Include" },
  { value: "Exclude", label: "Exclude" },
  { value: "N/A", label: "N/A" },
];

export function informationToLines(details) {
  return String(details || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function buildTemplateFromInformation(name, details) {
  const templateName = String(name || "").trim();
  const information = String(details || "").trim();
  const Lines = informationToLines(information).map((field1, ind) => ({
    field1,
    Documents: [],
    PhotoService: [],
    VariableInput: "",
    Options: DEFAULT_OPTIONS.map((option) => ({ ...option })),
    SearchWords: "-",
    key: `Survey::${NewPageId("Survey")}::${ind}`,
  }));
  return { name: templateName, information, Lines };
}