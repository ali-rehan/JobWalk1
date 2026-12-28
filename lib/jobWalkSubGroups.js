import { getItem, putItem, queryByPkAndSkPrefix } from "./dynamodb";
import { shortId } from "./ids";
import { getJobWalkProject } from "./jobWalkProjects";
import { parseData } from "./keys";
import { getProjectSurvey } from "./projectSurveys";

const PREFIX = "Data::Sub::";
const MAX_NAME_LENGTH = 120;

function text(value) {
  return String(value || "").trim();
}

export function subGroupSk(subProjectId) {
  return `${PREFIX}${text(subProjectId)}`;
}

export function subGroupFromItem(item) {
  const data = parseData(item)?.data || {};
  const subProjectId = text(item.sk1 || "").startsWith(PREFIX)
    ? text(item.sk1).slice(PREFIX.length)
    : text(data.subProjectId);
  return {
    id: item.sk1,
    subProjectId,
    parentProjectNumber: text(data.parentProjectNumber),
    surveyIds: Array.isArray(data.surveyIds)
      ? data.surveyIds.map((id) => text(id)).filter(Boolean)
      : [],
    createdAt: data.createdAt || "",
    shareToken: text(data.shareToken),
    name: text(data.name),
  };
}

async function defaultSubGroupName({ companyId, projectNumber, surveyIds }) {
  const labels = [];
  for (const surveyId of surveyIds) {
    const survey = await getProjectSurvey({ companyId, projectNumber, surveyId });
    labels.push(text(survey?.surveyName) || surveyId);
  }
  return labels.filter(Boolean).join(", ");
}

function validateGroupName(name) {
  const trimmed = text(name);
  if (!trimmed) {
    const error = new Error("Group name is required.");
    error.status = 400;
    throw error;
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    const error = new Error(`Group name must be ${MAX_NAME_LENGTH} characters or fewer.`);
    error.status = 400;
    throw error;
  }
  return trimmed;
}

export async function getSubGroup({ companyId, subProjectId }) {
  const id = text(subProjectId);
  if (!companyId || !id) return null;
  const item = await getItem({ pk1: companyId, sk1: subGroupSk(id) });
  if (!item) return null;
  return subGroupFromItem(item);
}

export async function listSubGroupsForProject({ companyId, projectNumber }) {
  const parent = text(projectNumber);
  if (!parent) return [];
  const items = await queryByPkAndSkPrefix(companyId, PREFIX);
  return items
    .map(subGroupFromItem)
    .filter((group) => group.parentProjectNumber === parent)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function createSubGroup({ companyId, projectNumber, surveyIds }) {
  const parent = text(projectNumber);
  if (!parent) {
    const error = new Error("Project not found.");
    error.status = 400;
    throw error;
  }
  const project = await getJobWalkProject({ companyId, projectNumber: parent });
  if (!project) {
    const error = new Error("Project not found.");
    error.status = 404;
    throw error;
  }

  const ids = Array.isArray(surveyIds)
    ? [...new Set(surveyIds.map((id) => text(id)).filter(Boolean))]
    : [];
  if (ids.length === 0) {
    const error = new Error("Select at least one survey for this group.");
    error.status = 400;
    throw error;
  }

  const subProjectId = shortId("sub_");
  const createdAt = new Date().toISOString();
  const sk1 = subGroupSk(subProjectId);
  const name = await defaultSubGroupName({ companyId, projectNumber: parent, surveyIds: ids });
  const data = {
    subProjectId,
    parentProjectNumber: parent,
    surveyIds: ids,
    createdAt,
    name,
    Category: "JobWalkSubProject",
  };

  await putItem({
    pk1: companyId,
    sk1,
    dataJSON: data,
  });

  return subGroupFromItem({ sk1, dataJSON: data });
}

export async function updateSubGroupName({ companyId, projectNumber, subProjectId, name }) {
  const parent = text(projectNumber);
  const subId = text(subProjectId);
  const trimmed = validateGroupName(name);
  const item = await getItem({ pk1: companyId, sk1: subGroupSk(subId) });
  if (!item) {
    const error = new Error("Group not found.");
    error.status = 404;
    throw error;
  }
  const existingData = parseData(item)?.data || {};
  if (text(existingData.parentProjectNumber) !== parent) {
    const error = new Error("Group not found.");
    error.status = 404;
    throw error;
  }
  const data = { ...existingData, name: trimmed };
  await putItem({
    ...item,
    dataJSON: data,
  });
  return subGroupFromItem({ ...item, dataJSON: data });
}