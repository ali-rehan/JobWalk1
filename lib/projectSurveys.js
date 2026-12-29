import { getItem, putItem, queryByPkAndSkPrefix } from "./dynamodb";
import { getJobWalkProject } from "./jobWalkProjects";
import {
  createShareToken,
  upsertPublicSurveyShareRecord,
} from "./publicSurveyShare";
import { getSurveyDefinition } from "./surveyDefinition";
import { parseData } from "./keys";

const PREFIX = "Data::ProjectSurvey::";

function text(value) {
  return String(value || "").trim();
}

function surveySk(projectNumber, surveyId) {
  return `${PREFIX}${text(projectNumber)}::${text(surveyId)}`;
}


function sanitizeSurveyLines(lines) {
  if (!Array.isArray(lines)) return [];
  return lines.map((line) => {
    if (!line || typeof line !== "object") return line;
    const photos = Array.isArray(line.PhotoService) ? line.PhotoService : [];
    return {
      ...line,
      PhotoService: photos
        .filter((photo) => !String(photo?.ImageFullPath || "").startsWith("blob:"))
        .map((photo) => {
          if (!photo?.pendingPhotoId) return photo;
          return {
            pendingPhotoId: photo.pendingPhotoId,
            pending: true,
            MediaContentType: photo.MediaContentType || "image/jpeg",
            name: photo.name || "Picture",
          };
        }),
    };
  });
}

function lineHasAnswer(line) {
  if (!line || typeof line !== "object") return false;
  return Boolean(
    text(line.CheckValue) ||
      text(line.Notes) ||
      text(line.VariableInput) ||
      text(line.PhotoNotes) ||
      (Array.isArray(line.PhotoService) && line.PhotoService.length) ||
      (Array.isArray(line.Documents) && line.Documents.length),
  );
}

export function projectSurveyFromItem(item) {
  const data = parseData(item)?.data || {};
  const lines = Array.isArray(data.lines) ? data.lines : [];
  const answered = lines.filter(lineHasAnswer).length;
  return {
    id: item.sk1,
    projectNumber: text(data.projectNumber),
    surveyId: text(data.surveyId),
    surveyName: text(data.surveyName || data.name),
    status: text(data.status) || (answered ? "In progress" : "Open"),
    answered,
    lineCount: lines.length,
    lines,
    equipmentTag: text(data.equipmentTag),
    typicalFor: text(data.typicalFor),
    updatedAt: data.updatedAt || "",
    conductedBy: text(data.conductedBy),
    shareToken: text(data.shareToken),
    templateId: text(data.templateId),
  };
}

export async function listProjectSurveys({ companyId, projectNumber }) {
  const number = text(projectNumber);
  if (!number) return [];
  const items = await queryByPkAndSkPrefix(companyId, `${PREFIX}${number}::`);
  return items
    .map(projectSurveyFromItem)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

export async function getProjectSurvey({ companyId, projectNumber, surveyId }) {
  const number = text(projectNumber);
  const id = text(surveyId);
  if (!number || !id) return null;
  const item = await getItem({
    pk1: companyId,
    sk1: surveySk(number, id),
  });
  return item ? projectSurveyFromItem(item) : null;
}

export async function saveProjectSurvey({ companyId, person, projectNumber, body }) {
  const number = text(projectNumber || body.projectNumber);
  const surveyId = text(body.surveyId);
  if (!number || !surveyId) {
    const error = new Error("Project number and survey are required.");
    error.status = 400;
    throw error;
  }
  const project = await getJobWalkProject({ companyId, projectNumber: number });
  if (!project) {
    const error = new Error("Project not found.");
    error.status = 404;
    throw error;
  }

  let surveyName = text(body.surveyName);
  const templateId = text(body.templateId);
  if (!surveyName) {
    const lookupId =
      templateId || (/^run_/.test(surveyId) ? "" : surveyId);
    if (lookupId) {
      const definition = await getSurveyDefinition(companyId, lookupId);
      surveyName = definition.name;
    }
    if (!surveyName) {
      surveyName = "Survey";
    }
  }

  const lines = sanitizeSurveyLines(Array.isArray(body.lines) ? body.lines : []);
  const answered = lines.filter(lineHasAnswer).length;
  const existing = await getProjectSurvey({
    companyId,
    projectNumber: project.projectNumber,
    surveyId,
  });
  const status =
    body.status === "Saved" || body.complete
      ? "Saved"
      : existing?.status === "Saved"
        ? "Saved"
        : answered
          ? "In progress"
          : "Open";
  const updatedAt = new Date().toISOString();
  const equipmentTag =
    body.equipmentTag === undefined ? text(existing?.equipmentTag) : text(body.equipmentTag);
  const typicalFor = body.typicalFor === undefined ? text(existing?.typicalFor) : text(body.typicalFor);
  let shareToken = text(existing?.shareToken);
  if (body.publicShare) {
    shareToken = shareToken || text(body.shareToken) || createShareToken();
    await upsertPublicSurveyShareRecord({
      companyId,
      projectNumber: project.projectNumber,
      surveyId,
      shareToken,
    });
  }
  const data = {
    projectNumber: project.projectNumber,
    surveyId,
    surveyName,
    name: surveyName,
    lines,
    equipmentTag,
    typicalFor,
    status,
    answered,
    conductedBy: text(person.field1 || person.Activefield1 || person.name),
    conductedByEmail: text(person.email),
    updatedAt,
    Category: "ProjectSurvey",
    CompanyId: companyId,
    ...(shareToken ? { shareToken } : {}),
    ...(text(body.sourceSurveyId)
      ? { sourceSurveyId: text(body.sourceSurveyId), shareMode: text(body.shareMode) || "selected" }
      : {}),
    ...(text(body.shareMode) && !text(body.sourceSurveyId)
      ? { shareMode: text(body.shareMode) }
      : {}),
    ...(text(body.templateId) ? { templateId: text(body.templateId) } : {}),
  };
  const item = {
    pk1: companyId,
    sk1: surveySk(project.projectNumber, surveyId),
    gsi2Pk2: `Data::ProjectSurvey::${companyId}`,
    gsi2Sk2: `${project.projectNumber}::${updatedAt}`,
    dataJSON: data,
  };
  console.log("Each_update_3:", item);
  await putItem(item);
  const saved = projectSurveyFromItem(item);
  return { ...saved, shareToken: shareToken || saved.shareToken || "" };
}
