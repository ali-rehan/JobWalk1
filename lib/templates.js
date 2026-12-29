import { deleteItem, getItem, putItem, queryByPkAndSkPrefix } from "./dynamodb";
import { shortId } from "./ids";
import { parseData } from "./keys";

const PREFIX = "Data::JobWalkTemplate::";

function templateLines(lines) {
  if (!Array.isArray(lines)) return [];
  return lines
    .filter((line) => line && typeof line === "object")
    .map((line, index) => ({
      field1: String(line.field1 ?? "").trim(),
      Documents: Array.isArray(line.Documents) ? line.Documents : [],
      PhotoService: Array.isArray(line.PhotoService) ? line.PhotoService : [],
      VariableInput: String(line.VariableInput ?? ""),
      Options: Array.isArray(line.Options)
        ? line.Options.map((option) => ({
            value: String(option?.value ?? ""),
            label: String(option?.label ?? ""),
          }))
        : [],
      SearchWords: String(line.SearchWords ?? "-"),
      key: String(line.key || index),
    }));
}

export function templateFromItem(item) {
  const data = parseData(item)?.data || {};
  return {
    id: item.sk1,
    name: String(data.name || "").trim(),
    information: String(data.information || ""),
    Lines: templateLines(data.Lines),
    createdAt: data.createdAt || "",
    templateKind: String(data.templateKind || "").trim(),
  };
}

export async function listTemplates(companyId) {
  const items = await queryByPkAndSkPrefix(companyId, PREFIX);
  return items
    .map(templateFromItem)
    .filter((template) => template.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export { surveyDefinitionFromTemplate } from "./surveyTemplateShape";

export async function getTemplate(companyId, templateId) {
  const sk1 = templateSk1(templateId);
  if (!sk1.startsWith(PREFIX)) {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }
  const item = await getItem({ pk1: companyId, sk1 });
  if (!item) {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }
  const prior = parseData(item)?.data || {};
  if (prior.Category && prior.Category !== "JobWalkTemplate") {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }
  return templateFromItem(item);
}

export async function createTemplate({ companyId, name, information, Lines, templateKind }) {
  const templateName = String(name || "").trim();
  const details = String(information || "").trim();
  if (!templateName || !details) {
    const error = new Error("Template name and job walk information are required.");
    error.status = 400;
    throw error;
  }

  const createdAt = new Date().toISOString();
  const sk1 = `${PREFIX}${shortId("TPL_")}`;
  const kind = String(templateKind || "").trim() || "Job Walk for Estimate";
  const data = {
    name: templateName,
    information: details,
    Lines: templateLines(Lines),
    templateKind: kind,
    createdAt,
    Category: "JobWalkTemplate",
  };
  await putItem({
    pk1: companyId,
    sk1,
    dataJSON: data,
  });
  return templateFromItem({ sk1, dataJSON: data });
}

function templateSk1(templateId) {
  const id = String(templateId || "").trim();
  if (!id) return "";
  if (id.startsWith(PREFIX)) return id;
  return `${PREFIX}${id}`;
}

export async function updateTemplate({
  companyId,
  templateId,
  name,
  information,
  Lines,
  templateKind,
}) {
  const templateName = String(name || "").trim();
  const details = String(information || "").trim();
  if (!templateName || !details) {
    const error = new Error("Template name and job walk information are required.");
    error.status = 400;
    throw error;
  }

  const sk1 = templateSk1(templateId);
  if (!sk1.startsWith(PREFIX)) {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }

  const item = await getItem({ pk1: companyId, sk1 });
  if (!item) {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }

  const prior = parseData(item)?.data || {};
  if (prior.Category && prior.Category !== "JobWalkTemplate") {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }

  const kind =
    String(templateKind || "").trim() ||
    String(prior.templateKind || "").trim() ||
    "Job Walk for Estimate";
  const data = {
    name: templateName,
    information: details,
    Lines: templateLines(Lines),
    templateKind: kind,
    createdAt: prior.createdAt || new Date().toISOString(),
    Category: "JobWalkTemplate",
  };

  await putItem({
    ...item,
    dataJSON: data,
  });

  return templateFromItem({ ...item, sk1, dataJSON: data });
}

export async function deleteTemplate({ companyId, templateId }) {
  const sk1 = templateSk1(templateId);
  if (!sk1.startsWith(PREFIX)) {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }

  const item = await getItem({ pk1: companyId, sk1 });
  if (!item) {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }

  const prior = parseData(item)?.data || {};
  if (prior.Category && prior.Category !== "JobWalkTemplate") {
    const error = new Error("Template not found.");
    error.status = 404;
    throw error;
  }

  await deleteItem({ pk1: companyId, sk1 });
  return { id: sk1 };
}
