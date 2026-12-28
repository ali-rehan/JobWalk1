import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { updateSubGroupName } from "@/lib/jobWalkSubGroups";

export async function PATCH(request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber, subProjectId } = await params;
    const body = await request.json();
    const group = await updateSubGroupName({
      companyId,
      projectNumber,
      subProjectId,
      name: body.name,
    });
    return json({ group });
  } catch (error) {
    return errorResponse(error);
  }
}