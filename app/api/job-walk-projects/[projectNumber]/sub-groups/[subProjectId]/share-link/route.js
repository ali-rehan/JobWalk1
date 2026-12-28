import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { ensureSubGroupPublicShareLink } from "@/lib/publicSubGroupShare";
import { buildPublicShareSubGroupPath } from "@/lib/subGroupShare";

export async function POST(_request, { params }) {
  try {
    const { companyId, person } = await requireCompanyPerson();
    const { projectNumber, subProjectId } = await params;
    const shareToken = await ensureSubGroupPublicShareLink({
      companyId,
      person,
      projectNumber,
      subProjectId,
    });
    if (!shareToken) {
      return json({ error: "Could not create share link." }, 500);
    }
    const path = buildPublicShareSubGroupPath({
      projectNumber,
      subProjectId,
      token: shareToken,
    });
    return json({ shareToken, path, url: path });
  } catch (error) {
    return errorResponse(error);
  }
}