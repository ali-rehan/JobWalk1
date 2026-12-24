import { getPublicSharedSurvey } from "@/lib/publicSurveyShare";
import { errorResponse, json } from "@/lib/http";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const projectNumber = String(url.searchParams.get("project") || "").trim();
    const surveyId = String(url.searchParams.get("surveyId") || "").trim();
    const token = String(url.searchParams.get("token") || "").trim();

    if (!projectNumber || !surveyId || !token) {
      return json({ error: "This shared survey link is incomplete." }, 400);
    }

    const payload = await getPublicSharedSurvey({ projectNumber, surveyId, token });
    if (!payload) {
      return json({ error: "This shared survey link is not valid." }, 404);
    }

    return json(payload);
  } catch (error) {
    return errorResponse(error);
  }
}