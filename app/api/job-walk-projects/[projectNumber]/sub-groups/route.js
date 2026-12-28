import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { createSubGroup, listSubGroupsForProject } from "@/lib/jobWalkSubGroups";

export async function GET(_request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber } = await params;
    const groups = await listSubGroupsForProject({ companyId, projectNumber });
    return json({ groups });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber } = await params;
    const body = await request.json();
    const group = await createSubGroup({
      companyId,
      projectNumber,
      surveyIds: body.surveyIds,
    });
    return json({ group });
  } catch (error) {
    return errorResponse(error);
  }
}