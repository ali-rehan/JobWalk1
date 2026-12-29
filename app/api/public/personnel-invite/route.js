import { acceptPersonnelInvite, normalizeInvitePosition } from "@/lib/personnel";
import { errorResponse, json } from "@/lib/http";

function inviteParams(url) {
  const params = url.searchParams;
  return {
    inviterCompanyId: String(params.get("companyId") || "").trim(),
    inviterCompanyName: String(params.get("companyName") || "").trim(),
    position: normalizeInvitePosition(params.get("position")),
  };
}

export async function GET(request) {
  try {
    const { inviterCompanyId, inviterCompanyName, position } = inviteParams(
      new URL(request.url),
    );
    if (!inviterCompanyId || !position) {
      return json({ error: "This invite link is incomplete." }, 400);
    }
    return json({
      companyId: inviterCompanyId,
      companyName: inviterCompanyName,
      position,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const url = new URL(request.url);
    const fromQuery = inviteParams(url);
    const body = await request.json().catch(() => ({}));
    const inviterCompanyId =
      fromQuery.inviterCompanyId || String(body.companyId || "").trim();
    const inviterCompanyName =
      fromQuery.inviterCompanyName || String(body.companyName || "").trim();
    const position =
      fromQuery.position || normalizeInvitePosition(body.position);

    const result = await acceptPersonnelInvite({
      inviterCompanyId,
      inviterCompanyName,
      position,
      fields: {
        name: body.name,
        companyName: body.personCompanyName ?? body.companyName,
        email: body.email,
        mobile: body.mobile,
        zipCode: body.zipCode,
      },
    });

    return json({ ok: true, person: result.person, position: result.position });
  } catch (error) {
    return errorResponse(error);
  }
}