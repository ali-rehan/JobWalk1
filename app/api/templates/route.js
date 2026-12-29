import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { createTemplate, listTemplates } from "@/lib/templates";

export async function GET() {
  try {
    const { companyId } = await requireCompanyPerson();
    const templates = await listTemplates(companyId);
    return json({ templates });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const { companyId } = await requireCompanyPerson();
    const body = await request.json();
    const template = await createTemplate({
      companyId,
      name: body.name,
      information: body.information,
      Lines: body.Lines,
      templateKind: body.templateKind,
    });
    return json({ template });
  } catch (error) {
    return errorResponse(error);
  }
}
