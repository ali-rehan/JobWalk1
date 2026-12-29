import { NewPageId } from "@/lib/utils";

const INSPECTION_OPTIONS = [
  { value: "Pass", label: "Pass" },
  { value: "Fail", label: "Fail" },
  { value: "N/A", label: "N/A" },
];

const JOB_WALK_OPTIONS = [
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

export function buildTemplateFromInformation(name, details, templateKind) {
  const templateName = String(name || "").trim();
  const information = String(details || "").trim();
  const kind = String(templateKind || "").trim() || "Job_Walk";
  const options = kind === "Inspection" ? INSPECTION_OPTIONS : JOB_WALK_OPTIONS;
  const Lines = informationToLines(information).map((field1, ind) => ({
    field1,
    Documents: [],
    PhotoService: [],
    VariableInput: "",
    Options: options.map((option) => ({ ...option })),
    SearchWords: "-",
    key: `Survey::${NewPageId("Survey")}::${ind}`,
  }));
  return { name: templateName, information, templateKind: kind, Lines };
}