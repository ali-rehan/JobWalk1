import { putItem, queryGsi1 } from "@/lib/dynamodb";
import { shortId } from "@/lib/ids";
import { getJobWalkProject } from "@/lib/jobWalkProjects";
import { getProjectSurvey } from "@/lib/projectSurveys";
import { parseData } from "@/lib/keys";
import { surveyPhotoKeyPrefix } from "@/lib/s3";

const SHARE_PREFIX = "Data::PublicSurveyShare::";

function text(value) {
  return String(value || "").trim();
}

export function publicShareGsiKey(projectNumber, surveyId) {
  return `${SHARE_PREFIX}${text(projectNumber)}::${text(surveyId)}`;
}

export function publicShareSk(projectNumber, surveyId) {
  return publicShareGsiKey(projectNumber, surveyId);
}

export function createShareToken() {
  return shortId("pub_");
}

export async function upsertPublicSurveyShareRecord({
  companyId,
  projectNumber,
  surveyId,
  shareToken,
}) {
  const token = text(shareToken);
  if (!companyId || !text(projectNumber) || !text(surveyId) || !token) {
    throw new Error("Share link could not be created.");
  }
  const gsiKey = publicShareGsiKey(projectNumber, surveyId);
  const data = {
    companyId,
    projectNumber: text(projectNumber),
    surveyId: text(surveyId),
    shareToken: token,
    Category: "PublicSurveyShare",
  };
  await putItem({
    pk1: companyId,
    sk1: publicShareSk(projectNumber, surveyId),
    gsi1Pk2: gsiKey,
    gsi1Sk2: token,
    dataJSON: data,
  });
  return token;
}

export function s3KeyFromSurveyPhotoReference(imagePath, s3Key) {
  const direct = text(s3Key);
  if (direct) return direct;
  const path = String(imagePath || "").trim();
  if (!path || path.startsWith("blob:")) return "";
  try {
    const url = path.includes("://") ? new URL(path) : new URL(path, "http://local");
    return text(url.searchParams.get("key"));
  } catch {
    return "";
  }
}

export function publicShareSurveyPhotoUrl({ projectNumber, surveyId, token, s3Key }) {
  const key = text(s3Key);
  if (!key) return "";
  const params = new URLSearchParams({
    project: text(projectNumber),
    surveyId: text(surveyId),
    token: text(token),
    key,
  });
  return `/api/public/share-survey/photos?${params.toString()}`;
}

function mapPhotoForPublicShare(photo, share) {
  if (!photo || typeof photo !== "object") return photo;
  const s3Key = s3KeyFromSurveyPhotoReference(photo.ImageFullPath, photo.s3Key);
  if (!s3Key) return photo;
  const ImageFullPath = publicShareSurveyPhotoUrl({ ...share, s3Key });
  return { ...photo, ImageFullPath, s3Key };
}

function mapLineForPublicShare(line, share) {
  if (!line || typeof line !== "object") return line;
  const photos = Array.isArray(line.PhotoService)
    ? line.PhotoService.map((photo) => mapPhotoForPublicShare(photo, share))
    : line.PhotoService;
  const documents = Array.isArray(line.Documents)
    ? line.Documents.map((doc) => mapPhotoForPublicShare(doc, share))
    : line.Documents;
  return { ...line, PhotoService: photos, Documents: documents };
}

export function mapSurveyLinesForPublicShare(lines, { projectNumber, surveyId, token }) {
  if (!Array.isArray(lines)) return [];
  const share = { projectNumber: text(projectNumber), surveyId: text(surveyId), token: text(token) };
  return lines.map((line) => mapLineForPublicShare(line, share));
}

export function surveyPhotoS3KeysFromLines(lines) {
  const keys = new Set();
  if (!Array.isArray(lines)) return keys;
  for (const line of lines) {
    if (!line || typeof line !== "object") continue;
    for (const photo of [
      ...(Array.isArray(line.PhotoService) ? line.PhotoService : []),
      ...(Array.isArray(line.Documents) ? line.Documents : []),
    ]) {
      const s3Key = s3KeyFromSurveyPhotoReference(photo?.ImageFullPath, photo?.s3Key);
      if (s3Key) keys.add(s3Key);
    }
  }
  return keys;
}

export async function resolvePublicSurveyShare({ projectNumber, surveyId, token }) {
  const number = text(projectNumber);
  const id = text(surveyId);
  const provided = text(token);
  if (!number || !id || !provided) return null;

  const indexItem = await queryGsi1(publicShareGsiKey(number, id));
  if (!indexItem) return null;
  const meta = parseData(indexItem)?.data || {};
  if (!meta.shareToken || meta.shareToken !== provided) return null;

  const companyId = text(meta.companyId);
  if (!companyId) return null;

  return { companyId, projectNumber: number, surveyId: id, token: provided };
}

export async function getPublicSharedSurvey({ projectNumber, surveyId, token }) {
  const access = await resolvePublicSurveyShare({ projectNumber, surveyId, token });
  if (!access) return null;

  const { companyId, projectNumber: number, surveyId: id } = access;

  const survey = await getProjectSurvey({ companyId, projectNumber: number, surveyId: id });
  if (!survey) return null;

  const project = await getJobWalkProject({ companyId, projectNumber: number });
  return {
    survey: {
      surveyId: survey.surveyId,
      surveyName: survey.surveyName,
      lines: mapSurveyLinesForPublicShare(survey.lines, access),
      equipmentTag: survey.equipmentTag,
      typicalFor: survey.typicalFor,
      updatedAt: survey.updatedAt,
    },
    project: project
      ? {
          name: project.name,
          customerName: project.customerName,
          address: project.address,
          projectNumber: project.projectNumber,
        }
      : { projectNumber: number },
  };
}