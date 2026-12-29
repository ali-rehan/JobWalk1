import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { getProjectSurvey } from "@/lib/projectSurveys";

export async function GET(_request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber, surveyId } = await params;
    const survey = await getProjectSurvey({
      companyId,
      projectNumber: String(projectNumber || "").trim(),
      surveyId: decodeURIComponent(String(surveyId || "").trim()),
    });
    if (!survey) return json({ error: "Survey not found." }, 404);
    return json({ survey });
  } catch (error) {
    return errorResponse(error);
  }
}
