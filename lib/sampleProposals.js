import { getItem, putItem, queryByPkAndSkPrefix } from "@/lib/dynamodb";
import { extractTextFromProposalFile, truncateExcerpt } from "@/lib/extractProposalText";
import { parseData, personKeysFromEmail } from "@/lib/keys";
import { putProposalSampleObject, proposalSampleObjectKey } from "@/lib/s3";

const PREFIX = "Data::Proposals::";

function text(value) {
  return String(value || "").trim();
}

export function sampleProposalSk(proposalId) {
  return `${PREFIX}${text(proposalId)}`;
}

export function sampleProposalFromItem(item) {
  const data = parseData(item)?.data || {};
  const proposalId = text(data.proposalId) || text(item.sk1 || "").slice(PREFIX.length);
  return {
    id: item.sk1,
    proposalId,
    fileName: text(data.fileName),
    contentType: text(data.contentType),
    s3Key: text(data.s3Key),
    textLength: Number(data.textLength) || 0,
    createdAt: data.createdAt || "",
  };
}

export function personPkFromEmail(email) {
  return personKeysFromEmail(text(email)).pk1;
}

export async function listSampleProposals(personPk1) {
  const pk = text(personPk1);
  if (!pk) return [];
  const items = await queryByPkAndSkPrefix(pk, PREFIX);
  return items
    .map(sampleProposalFromItem)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function createSampleProposal({ email, fileName, contentType, buffer }) {
  const pk1 = personPkFromEmail(email);
  const proposalId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const safeName = text(fileName) || "proposal.txt";
  const fullText = await extractTextFromProposalFile({
    buffer,
    fileName: safeName,
    contentType,
  });
  if (!text(fullText)) {
    const error = new Error(
      "No readable text was found in this file. Try a different format or export as .txt.",
    );
    error.status = 400;
    throw error;
  }
  const textExcerpt = truncateExcerpt(fullText);
  const extMatch = safeName.toLowerCase().match(/\.([a-z0-9]+)$/);
  const extension = extMatch ? extMatch[1] : "bin";
  const s3Key = proposalSampleObjectKey({ email, proposalId, extension });

  await putProposalSampleObject({
    key: s3Key,
    body: buffer,
    contentType: text(contentType) || "application/octet-stream",
  });

  const data = {
    proposalId,
    fileName: safeName,
    contentType: text(contentType),
    s3Key,
    textExcerpt,
    textLength: fullText.length,
    createdAt,
    Category: "SampleProposal",
  };

  await putItem({
    pk1,
    sk1: sampleProposalSk(proposalId),
    dataJSON: data,
  });

  return sampleProposalFromItem({ sk1: sampleProposalSk(proposalId), dataJSON: data });
}

export async function getSampleProposalsByIds({ personPk1, proposalIds }) {
  const pk = text(personPk1);
  const ids = Array.isArray(proposalIds)
    ? [...new Set(proposalIds.map((id) => text(id)).filter(Boolean))]
    : [];
  if (!pk || ids.length === 0) return [];

  const rows = [];
  for (const proposalId of ids) {
    const item = await getItem({ pk1: pk, sk1: sampleProposalSk(proposalId) });
    if (!item) {
      const error = new Error("One or more sample proposals were not found.");
      error.status = 400;
      throw error;
    }
    const parsed = sampleProposalFromItem(item);
    const data = parseData(item)?.data || {};
    rows.push({ ...parsed, textExcerpt: text(data.textExcerpt) });
  }
  return rows;
}