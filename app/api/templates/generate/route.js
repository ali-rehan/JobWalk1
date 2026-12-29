import { requireCompanyPerson } from "@/lib/companyContext";
import { generateTemplateWithBedrock } from "@/lib/generateTemplateWithBedrock";
import { errorResponse, json } from "@/lib/http";
import { listTemplates } from "@/lib/templates";

export async function POST(request) {
  try {
    const { companyId } = await requireCompanyPerson();
    const body = await request.json();
    const requirements = String(body.requirements || "").trim();
    const templateKind = String(body.templateKind || "Job_Walk").trim();
    const templates = await listTemplates(companyId);
    const draft = await generateTemplateWithBedrock({ requirements, templates, templateKind });
    return json({ draft });
  } catch (error) {
    return errorResponse(error);
  }
}