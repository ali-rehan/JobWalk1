import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { addPersonnel, listPersonnel } from "@/lib/personnel";

export async function GET() {
  try {
    const { companyId } = await requireCompanyPerson();
    const personnel = await listPersonnel(companyId);
    return json({ personnel });
  } catch (error) {
    return errorResponse(error);
  }
}


export async function POST(request) {
  try {
    const { companyId, person } = await requireCompanyPerson();
    const body = await request.json();
    const created = await addPersonnel({ companyId, actor: person, fields: body });
    return json({ person: created });
  } catch (error) {
    return errorResponse(error);
  }
}
