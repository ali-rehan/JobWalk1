import { requireCompanyPerson } from "@/lib/companyContext";
import { getGroupProposalContext } from "@/lib/buildGroupSurveyContext";
import { getGeneratedProposal, listGeneratedProposalsForGroup } from "@/lib/generatedProposals";
import { errorResponse, json } from "@/lib/http";
import { personPkFromEmail } from "@/lib/sampleProposals";

export async function GET(request) {
  try {
    const { session, companyId } = await requireCompanyPerson();
    const url = new URL(request.url);
    const projectNumber = String(url.searchParams.get("project") || "").trim();
    const subProjectId = String(url.searchParams.get("group") || "").trim();
    const generatedId = String(url.searchParams.get("id") || "").trim();
    const personPk1 = personPkFromEmail(session.email);

    if (generatedId) {
      const proposal = await getGeneratedProposal({ personPk1, generatedId });
      if (!proposal) {
        return json({ error: "Proposal not found." }, 404);
      }
      return json({ proposal });
    }

    if (!projectNumber || !subProjectId) {
      return json({ error: "Project and group are required." }, 400);
    }

    const groupContext = await getGroupProposalContext({
      companyId,
      projectNumber,
      subProjectId,
    });
    if (!groupContext) {
      return json({ error: "This group was not found." }, 404);
    }

    const proposals = await listGeneratedProposalsForGroup({
      personPk1,
      projectNumber,
      subProjectId,
    });

    return json({
      group: {
        projectNumber,
        subProjectId,
        groupName: groupContext.groupName,
        surveyIds: groupContext.surveys.map((s) => s.surveyId),
        surveys: groupContext.surveys,
        project: groupContext.project,
      },
      proposals,
    });
  } catch (error) {
    return errorResponse(error);
  }
}