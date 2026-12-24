import { findPersonByEmail } from "./people";
import { requireSession } from "./session";

export async function requireCompanyPerson() {
  const session = await requireSession();
  const record = await findPersonByEmail(session.email);
  const person = record?.data;
  const companyId = String(person?.CompanyId || person?.companyId || "").trim();
  if (!person || !companyId) {
    const error = new Error("This account is not linked to a company.");
    error.status = 400;
    throw error;
  }
  return { session, person, companyId };
}
