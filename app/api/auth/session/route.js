import { findPersonByEmail } from "@/lib/people";
import { clearRememberLogin, clearSession, getSession } from "@/lib/session";
import { errorResponse, json } from "@/lib/http";

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.email) return json({ person: null });

    const record = await findPersonByEmail(session.email);
    const person = record?.data || {
      email: session.email,
      mobile: session.mobile,
      name: session.name,
    };

    return json({ person });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE() {
  try {
    await clearSession();
    await clearRememberLogin();
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
