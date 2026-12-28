import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { getSurveyDefinition } from "@/lib/surveyDefinition";

export async function GET(_request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { id } = await params;
    const survey = await getSurveyDefinition(companyId, id);
    return json({ survey });
  } catch (error) {
    return errorResponse(error);
  }
}
