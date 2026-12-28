import { getJobWalkProject } from "@/lib/jobWalkProjects";
import { getSubGroup } from "@/lib/jobWalkSubGroups";
import { groupDisplayName } from "@/lib/jobWalkSubGroupDisplay";
import { getProjectSurvey } from "@/lib/projectSurveys";
import { formatSurveyLineForShare } from "@/lib/surveyShare";

function text(value) {
  return String(value || "").trim();
}

export async function getGroupProposalContext({ companyId, projectNumber, subProjectId }) {
  const parent = text(projectNumber);
  const subId = text(subProjectId);
  if (!companyId || !parent || !subId) return null;

  const group = await getSubGroup({ companyId, subProjectId: subId });
  if (!group || group.parentProjectNumber !== parent) return null;

  const project = await getJobWalkProject({ companyId, projectNumber: parent });
  const surveys = [];

  for (const surveyId of group.surveyIds) {
    const survey = await getProjectSurvey({ companyId, projectNumber: parent, surveyId });
    if (!survey) continue;
    surveys.push({
      surveyId: survey.surveyId,
      surveyName: text(survey.surveyName) || surveyId,
    });
  }

  console.log("Bedrock.surveys", surveys);
  console.log("Bedrock.group", group);
  console.log("Bedrock.project", project);

  return {
    groupName: groupDisplayName(group, { surveyLabels: surveys.map((s) => s.surveyName).join(", ") }),
    subProjectId: subId,
    projectNumber: parent,
    surveys,
    project: project
      ? {
          name: project.name,
          customerName: project.customerName,
          address: project.address,
        }
      : null,
  };
}

export async function buildGroupSurveyContext({ companyId, projectNumber, subProjectId }) {
  const parent = text(projectNumber);
  const subId = text(subProjectId);
  if (!companyId || !parent || !subId) return null;

  const group = await getSubGroup({ companyId, subProjectId: subId });
  if (!group || group.parentProjectNumber !== parent) return null;

  const project = await getJobWalkProject({ companyId, projectNumber: parent });
  const surveys = [];

  for (const surveyId of group.surveyIds) {
    const survey = await getProjectSurvey({ companyId, projectNumber: parent, surveyId });
    if (!survey) continue;
    const lines = Array.isArray(survey.lines) ? survey.lines : [];
    const findings = lines.map(formatSurveyLineForShare).filter(Boolean).join("\n");
    surveys.push({
      surveyId: survey.surveyId,
      surveyName: text(survey.surveyName) || surveyId,
      equipmentTag: text(survey.equipmentTag),
      typicalFor: text(survey.typicalFor),
      findings,
    });
  }

  return {
    groupName: groupDisplayName(group, { surveyLabels: surveys.map((s) => s.surveyName).join(", ") }),
    subProjectId: subId,
    projectNumber: parent,
    surveys,
    project: project
      ? {
          name: project.name,
          customerName: project.customerName,
          address: project.address,
        }
      : null,
  };
}