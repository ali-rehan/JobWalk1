import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { getSurvey } from "@/lib/surveys";

export async function GET(_request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { id } = await params;
    const survey = await getSurvey(companyId, id);
    return json({ survey });
  } catch (error) {
    return errorResponse(error);
  }
}
