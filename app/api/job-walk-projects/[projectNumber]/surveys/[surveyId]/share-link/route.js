import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { getProjectSurvey, saveProjectSurvey } from "@/lib/projectSurveys";
import { buildPublicShareSurveyPath } from "@/lib/surveyShare";

export async function POST(_request, { params }) {
  try {
    const { companyId, person } = await requireCompanyPerson();
    const { projectNumber, surveyId } = await params;
    const existing = await getProjectSurvey({ companyId, projectNumber, surveyId });
    if (!existing) {
      return json({ error: "Survey not found." }, 404);
    }
    const survey = await saveProjectSurvey({
      companyId,
      person,
      projectNumber,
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
    const token = String(survey.shareToken || "").trim();
    if (!token) {
      return json({ error: "Could not create share link." }, 500);
    }
    const path = buildPublicShareSurveyPath({
      projectNumber: existing.projectNumber || projectNumber,
      surveyId: existing.surveyId,
      token,
    });
    return json({ shareToken: token, path, url: path });
  } catch (error) {
    return errorResponse(error);
  }
}