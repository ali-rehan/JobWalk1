import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { listProjectSurveys, saveProjectSurvey } from "@/lib/projectSurveys";

export async function GET(_request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber } = await params;
    const surveys = await listProjectSurveys({ companyId, projectNumber });
    return json({ surveys });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request, { params }) {
  try {
    const { companyId, person } = await requireCompanyPerson();
    const { projectNumber } = await params;
    const body = await request.json();
    const survey = await saveProjectSurvey({ companyId, person, projectNumber, body });
    return json({ survey });
  } catch (error) {
    return errorResponse(error);
  }
}
