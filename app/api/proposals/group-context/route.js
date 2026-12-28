import { requireCompanyPerson } from "@/lib/companyContext";
import { getGroupProposalContext } from "@/lib/buildGroupSurveyContext";
import { errorResponse, json } from "@/lib/http";

export async function GET(request) {
  try {
    const { companyId } = await requireCompanyPerson();
    const url = new URL(request.url);
    const projectNumber = String(url.searchParams.get("project") || "").trim();
    const subProjectId = String(url.searchParams.get("group") || "").trim();

    if (!projectNumber || !subProjectId) {
      return json({ error: "Project and group are required." }, 400);
    }

    const context = await getGroupProposalContext({
      companyId,
      projectNumber,
      subProjectId,
    });
    if (!context) {
      return json({ error: "This group was not found." }, 404);
    }
    if (!context.surveys.length) {
      return json({ error: "This group has no surveys to propose work for." }, 400);
    }

    return json({
      groupName: context.groupName,
      projectNumber: context.projectNumber,
      subProjectId: context.subProjectId,
      project: context.project,
      surveys: context.surveys,
    });
  } catch (error) {
    return errorResponse(error);
  }
}