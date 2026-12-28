import { requireCompanyPerson } from "@/lib/companyContext";
import { buildGroupSurveyContext } from "@/lib/buildGroupSurveyContext";
import { generateProposalWithBedrock } from "@/lib/generateProposalWithBedrock";
import { saveGeneratedProposal } from "@/lib/generatedProposals";
import { errorResponse, json } from "@/lib/http";
import {
  getSampleProposalsByIds,
  personPkFromEmail,
} from "@/lib/sampleProposals";

function text(value) {
  return String(value || "").trim();
}

function normalizeSurveyProposals(body, context) {
  const allowed = new Set((context?.surveys || []).map((s) => s.surveyId));
  const nameById = new Map((context?.surveys || []).map((s) => [s.surveyId, s.surveyName]));
  const raw = Array.isArray(body.surveyProposals) ? body.surveyProposals : [];
  const out = [];
  for (const id of allowed) {
    const match = raw.find((row) => text(row?.surveyId) === id);
    const proposedWork = text(match?.proposedWork);
    if (!proposedWork) {
      const error = new Error("Proposed work is required for every survey in this group.");
      error.status = 400;
      throw error;
    }
    if (proposedWork.length > 2000) {
      const error = new Error("Proposed work for one or more surveys is too long.");
      error.status = 400;
      throw error;
    }
    out.push({
      surveyId: id,
      surveyName: nameById.get(id) || id,
      proposedWork,
    });
  }
  return out;
}

export async function POST(request) {
  try {
    const { session, companyId } = await requireCompanyPerson();
    const body = await request.json();
    const projectNumber = text(body.projectNumber);
    const subProjectId = text(body.subProjectId);
    const strategy = text(body.strategy);
    const sampleProposalIds = Array.isArray(body.sampleProposalIds)
      ? body.sampleProposalIds.map((id) => text(id)).filter(Boolean)
      : [];

    if (!projectNumber || !subProjectId) {
      return json({ error: "Project and group are required." }, 400);
    }
    if (sampleProposalIds.length === 0) {
      return json({ error: "Select at least one sample proposal." }, 400);
    }

    const personPk1 = personPkFromEmail(session.email);
    const groupContext = await buildGroupSurveyContext({
      companyId,
      projectNumber,
      subProjectId,
    });
    if (!groupContext) {
      return json({ error: "This group was not found." }, 404);
    }

    const surveyProposals = normalizeSurveyProposals(body, groupContext);
    const sampleProposals = await getSampleProposalsByIds({
      personPk1,
      proposalIds: sampleProposalIds,
    });

    const proposalBody = await generateProposalWithBedrock({
      strategy,
      surveyProposals,
      groupContext,
      sampleProposals,
    });

    const saved = await saveGeneratedProposal({
      personPk1,
      projectNumber,
      subProjectId,
      groupName: groupContext.groupName,
      strategy,
      surveyProposals,
      sampleProposalIds,
      body: proposalBody,
    });

    return json({
      body: proposalBody,
      generatedProposalId: saved.generatedId,
      saved,
    });
  } catch (error) {
    return errorResponse(error);
  }
}