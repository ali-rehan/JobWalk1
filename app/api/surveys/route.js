import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { listSurveys } from "@/lib/surveys";

export async function GET() {
  try {
    const { companyId } = await requireCompanyPerson();
    const surveys = await listSurveys(companyId);
    return json({ surveys });
  } catch (error) {
    return errorResponse(error);
  }
}
