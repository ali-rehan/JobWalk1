import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import {
  deleteTemplate,
  getTemplate,
  surveyDefinitionFromTemplate,
  updateTemplate,
} from "@/lib/templates";

export async function GET(_request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { templateId } = await params;
    const template = await getTemplate(companyId, templateId);
    return json({
      template,
      survey: surveyDefinitionFromTemplate(template),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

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
      templateKind: body.templateKind,
    });
    return json({ template });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { templateId } = await params;
    const result = await deleteTemplate({ companyId, templateId });
    return json({ ok: true, templateId: result.id });
  } catch (error) {
    return errorResponse(error);
  }
}