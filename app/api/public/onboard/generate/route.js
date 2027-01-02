import { generateTemplateWithBedrock } from "@/lib/generateTemplateWithBedrock";
import { errorResponse, json } from "@/lib/http";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const requirements = String(body.requirements || "").trim();
    const templateKind = String(body.templateKind || "Job_Walk").trim() || "Job_Walk";
    const draft = await generateTemplateWithBedrock({
      requirements,
      templates: [],
      templateKind,
    });
    return json({ draft });
  } catch (error) {
    return errorResponse(error);
  }
}
