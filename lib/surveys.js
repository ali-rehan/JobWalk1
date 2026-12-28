import { getItem, queryByPkAndSkPrefix } from "./dynamodb";
import { parseData } from "./keys";

const PREFIX = "Data::Survey::";

const DEFAULT_OPTIONS = [
  { value: "Include", label: "Include" },
  { value: "Exclude", label: "Exclude" },
  { value: "N/A", label: "N/A" },
];

function surveyLine(item) {
  if (typeof item === "string") {
    const field1 = item.trim();
    if (!field1) return null;
    return {
      field1,
      Documents: [],
      PhotoService: [],
      VariableInput: "",
      PhotoNotes: "",
      Options: DEFAULT_OPTIONS,
      CheckValue: "",
    };
  }
  if (!item || typeof item !== "object") return null;
  const field1 = String(item.field1 || "").trim();
  if (!field1) return null;
  return {
    ...item,
    field1,
    Documents: Array.isArray(item.Documents) ? item.Documents : [],
    PhotoService: Array.isArray(item.PhotoService) ? item.PhotoService : [],
    VariableInput: String(item.VariableInput ?? ""),
    PhotoNotes: String(item.PhotoNotes ?? ""),
    Options: Array.isArray(item.Options) && item.Options.length ? item.Options : DEFAULT_OPTIONS,
    CheckValue: item.CheckValue == null ? "" : String(item.CheckValue),
  };
}

function linesFromForm(form) {
  if (typeof form?.Lines === "string" && form.Lines.trim()) {
    return form.Lines.split(/\r?\n/)
      .map((line) => surveyLine(line))
      .filter(Boolean);
  }
  const items = Array.isArray(form?.form)
    ? form.form
    : Array.isArray(form?.NewLines)
      ? form.NewLines
      : Array.isArray(form?.Lines)
        ? form.Lines
        : [];
  return items.map((item) => surveyLine(item)).filter(Boolean);
}

export function surveyLines(data) {
  const forms = data?.FormGroup?.FormSelected;
  if (!Array.isArray(forms)) return [];
  const lines = [];
  for (const form of forms) {
    lines.push(...linesFromForm(form));
  }
  return lines;
}

function surveyName(data, fallback) {
  return String(data.field1 || data.SurveyName || data.FormSelectedName || fallback || "Survey").trim();
}

export function surveyIdFromSk(sk1) {
  const value = String(sk1 || "");
  if (!value.startsWith(PREFIX)) return "";
  return value.slice(PREFIX.length);
}

export async function listSurveys(companyId) {
  const items = await queryByPkAndSkPrefix(companyId, PREFIX);
  console.log("Survey Data", items);
  return items
    .map((item) => {
      const data = parseData(item)?.data || {};
      const id = surveyIdFromSk(item.sk1);
      if (!id) return null;
      return { id, name: surveyName(data) };
    })
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getSurvey(companyId, id) {
  const surveyId = String(id || "").trim();
  if (!surveyId || surveyId.includes("/") || surveyId.includes("..")) {
    const error = new Error("Survey not found.");
    error.status = 404;
    throw error;
  }
  const sk1 = `${PREFIX}${surveyId}`;
  const item = await getItem({ pk1: companyId, sk1 });
  if (!item) {
    const error = new Error("Survey not found.");
    error.status = 404;
    throw error;
  }
  const data = parseData(item)?.data || {};
  return {
    id: surveyId,
    name: surveyName(data),
    lines: surveyLines(data),
  };
}
