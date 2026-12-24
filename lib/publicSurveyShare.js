import { putItem, queryGsi1 } from "@/lib/dynamodb";
import { shortId } from "@/lib/ids";
import { getJobWalkProject } from "@/lib/jobWalkProjects";
import { getProjectSurvey } from "@/lib/projectSurveys";
import { parseData } from "@/lib/keys";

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

export async function getPublicSharedSurvey({ projectNumber, surveyId, token }) {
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

  const survey = await getProjectSurvey({ companyId, projectNumber: number, surveyId: id });
  if (!survey) return null;

  const project = await getJobWalkProject({ companyId, projectNumber: number });
  return {
    survey: {
      surveyId: survey.surveyId,
      surveyName: survey.surveyName,
      lines: survey.lines,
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