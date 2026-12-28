import { getItem, putItem, queryByPkAndSkPrefix } from "@/lib/dynamodb";
import { parseData } from "@/lib/keys";

const PREFIX = "Data::GeneratedProposal::";

function text(value) {
  return String(value || "").trim();
}

export function generatedProposalSk(generatedId) {
  return `${PREFIX}${text(generatedId)}`;
}

export function generatedProposalFromItem(item) {
  const data = parseData(item)?.data || {};
  const generatedId =
    text(data.generatedId) || text(item.sk1 || "").slice(PREFIX.length);
  return {
    id: item.sk1,
    generatedId,
    projectNumber: text(data.projectNumber),
    subProjectId: text(data.subProjectId),
    groupName: text(data.groupName),
    strategy: text(data.strategy),
    surveyProposals: Array.isArray(data.surveyProposals) ? data.surveyProposals : [],
    sampleProposalIds: Array.isArray(data.sampleProposalIds) ? data.sampleProposalIds : [],
    body: String(data.body || ""),
    createdAt: data.createdAt || "",
  };
}

export async function listGeneratedProposalsForGroup({
  personPk1,
  projectNumber,
  subProjectId,
}) {
  const pk = text(personPk1);
  const parent = text(projectNumber);
  const subId = text(subProjectId);
  if (!pk) return [];
  const items = await queryByPkAndSkPrefix(pk, PREFIX);
  return items
    .map(generatedProposalFromItem)
    .filter((row) => row.projectNumber === parent && row.subProjectId === subId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function getGeneratedProposal({ personPk1, generatedId }) {
  const pk = text(personPk1);
  const id = text(generatedId);
  if (!pk || !id) return null;
  const item = await getItem({ pk1: pk, sk1: generatedProposalSk(id) });
  return item ? generatedProposalFromItem(item) : null;
}

export async function saveGeneratedProposal({
  personPk1,
  projectNumber,
  subProjectId,
  groupName,
  strategy,
  surveyProposals,
  sampleProposalIds,
  body,
}) {
  const pk1 = text(personPk1);
  if (!pk1) {
    const error = new Error("Could not save this proposal.");
    error.status = 500;
    throw error;
  }
  const generatedId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const data = {
    generatedId,
    projectNumber: text(projectNumber),
    subProjectId: text(subProjectId),
    groupName: text(groupName),
    strategy: text(strategy),
    surveyProposals: Array.isArray(surveyProposals) ? surveyProposals : [],
    sampleProposalIds: Array.isArray(sampleProposalIds) ? sampleProposalIds : [],
    body: String(body || ""),
    createdAt,
    Category: "GeneratedProposal",
  };

  await putItem({
    pk1,
    sk1: generatedProposalSk(generatedId),
    dataJSON: data,
  });

  return { generatedId, createdAt, ...data };
}