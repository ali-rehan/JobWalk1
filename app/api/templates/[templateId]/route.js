import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { updateTemplate } from "@/lib/templates";

export async function PATCH(request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { templateId } = await params;
    const body = await request.json();
    const template = await updateTemplate({
      companyId,
      templateId,
      name: body.name,
      information: body.information,
      Lines: body.Lines,
    });
    return json({ template });
  } catch (error) {
    return errorResponse(error);
  }
}