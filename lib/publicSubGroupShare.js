import { getItem, putItem, queryGsi1 } from "@/lib/dynamodb";
import { getJobWalkProject } from "@/lib/jobWalkProjects";
import { getSubGroup, subGroupSk } from "@/lib/jobWalkSubGroups";
import { parseData } from "@/lib/keys";
import { getProjectSurvey, saveProjectSurvey } from "@/lib/projectSurveys";
import { createShareToken, mapSurveyLinesForPublicShare } from "@/lib/publicSurveyShare";

const SHARE_PREFIX = "Data::PublicSubGroupShare::";

function text(value) {
  return String(value || "").trim();
}


export function publicSubGroupGsiKey(projectNumber, subProjectId) {
  return `${SHARE_PREFIX}${text(projectNumber)}::${text(subProjectId)}`;
}

export async function ensureSubGroupPublicShareLink({
  companyId,
  person,
  projectNumber,
  subProjectId,
}) {
  const parent = text(projectNumber);
  const subId = text(subProjectId);
  const group = await getSubGroup({ companyId, subProjectId: subId });
  if (!group || group.parentProjectNumber !== parent) {
    const error = new Error("Group not found.");
    error.status = 404;
    throw error;
  }

  for (const surveyId of group.surveyIds) {
    const existing = await getProjectSurvey({ companyId, projectNumber: parent, surveyId });
    if (!existing) continue;
    await saveProjectSurvey({
      companyId,
      person,
      projectNumber: parent,
      body: {
        surveyId: existing.surveyId,
        surveyName: existing.surveyName,
        lines: existing.lines,
        equipmentTag: existing.equipmentTag,
        typicalFor: existing.typicalFor,
        complete: true,
        publicShare: true,
      },
    });
  }

  const item = await getItem({ pk1: companyId, sk1: subGroupSk(subId) });
  if (!item) {
    const error = new Error("Group not found.");
    error.status = 404;
    throw error;
  }
  const existingData = parseData(item)?.data || {};
  let shareToken = text(existingData.shareToken);
  if (!shareToken) shareToken = createShareToken();
  const data = {
    ...existingData,
    shareToken,
    Category: existingData.Category || "JobWalkSubProject",
  };
  await putItem({
    pk1: companyId,
    sk1: subGroupSk(subId),
    gsi1Pk2: publicSubGroupGsiKey(parent, subId),
    gsi1Sk2: shareToken,
    dataJSON: data,
  });
  return shareToken;
}

export async function resolvePublicSubGroupShare({ projectNumber, subProjectId, token }) {
  const parent = text(projectNumber);
  const subId = text(subProjectId);
  const provided = text(token);
  if (!parent || !subId || !provided) return null;

  const indexItem = await queryGsi1(publicSubGroupGsiKey(parent, subId));
  if (!indexItem) return null;
  const data = parseData(indexItem)?.data || {};
  if (text(data.shareToken) !== provided) return null;

  const companyId = text(indexItem.pk1);
  if (!companyId) return null;

  return { companyId, projectNumber: parent, subProjectId: subId, token: provided };
}

export async function getPublicSharedSubGroup({ projectNumber, subProjectId, token }) {
  const access = await resolvePublicSubGroupShare({ projectNumber, subProjectId, token });
  if (!access) return null;

  const { companyId, projectNumber: parent, subProjectId: subId } = access;
  const group = await getSubGroup({ companyId, subProjectId: subId });
  if (!group || group.parentProjectNumber !== parent) return null;

  const project = await getJobWalkProject({ companyId, projectNumber: parent });
  const surveys = [];

  for (const surveyId of group.surveyIds) {
    const survey = await getProjectSurvey({ companyId, projectNumber: parent, surveyId });
    if (!survey) continue;
    const surveyToken = text(survey.shareToken);
    surveys.push({
      surveyId: survey.surveyId,
      surveyName: survey.surveyName,
      lines: mapSurveyLinesForPublicShare(survey.lines, {
        projectNumber: parent,
        surveyId: survey.surveyId,
        token: surveyToken,
      }),
      equipmentTag: survey.equipmentTag,
      typicalFor: survey.typicalFor,
      updatedAt: survey.updatedAt,
    });
  }

  return {
    group: {
      subProjectId: subId,
      surveyIds: group.surveyIds,
      name: text(group.name),
    },
    surveys,
    project: project
      ? {
          name: project.name,
          customerName: project.customerName,
          address: project.address,
          projectNumber: project.projectNumber,
        }
      : { projectNumber: parent },
  };
}