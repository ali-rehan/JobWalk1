import { getPublicSharedSubGroup } from "@/lib/publicSubGroupShare";
import { errorResponse, json } from "@/lib/http";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const projectNumber = String(url.searchParams.get("project") || "").trim();
    const subProjectId = String(url.searchParams.get("group") || "").trim();
    const token = String(url.searchParams.get("token") || "").trim();

    if (!projectNumber || !subProjectId || !token) {
      return json({ error: "This shared group link is incomplete." }, 400);
    }

    const payload = await getPublicSharedSubGroup({
      projectNumber,
      subProjectId,
      token,
    });
    if (!payload) {
      return json({ error: "This shared group link is not valid." }, 404);
    }

    return json(payload);
  } catch (error) {
    return errorResponse(error);
  }
}