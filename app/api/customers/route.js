import { ensureCustomer, listCustomers } from "@/lib/customers";
import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";

export async function GET() {
  try {
    const { companyId } = await requireCompanyPerson();
    const customers = await listCustomers(companyId);
    return json({ customers });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const { companyId } = await requireCompanyPerson();
    const body = await request.json();
    const result = await ensureCustomer({ companyId, name: body.name });
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
