import { errorResponse, json } from "@/lib/http";
import { getProjectSurvey } from "@/lib/projectSurveys";
import {
  resolvePublicSurveyShare,
  surveyPhotoS3KeysFromLines,
} from "@/lib/publicSurveyShare";
import {
  getNameplatePhoto,
  surveyPhotoProjectPrefix,
} from "@/lib/s3";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const projectNumber = String(url.searchParams.get("project") || "").trim();
    const surveyId = String(url.searchParams.get("surveyId") || "").trim();
    const token = String(url.searchParams.get("token") || "").trim();
    const key = String(url.searchParams.get("key") || "").trim();

    if (!projectNumber || !surveyId || !token || !key) {
      return json({ error: "This photo link is incomplete." }, 400);
    }

    const access = await resolvePublicSurveyShare({ projectNumber, surveyId, token });
    if (!access) {
      return json({ error: "This shared survey link is not valid." }, 404);
    }

    const projectPrefix = surveyPhotoProjectPrefix(
      access.companyId,
      access.projectNumber,
    );
    if (!key.startsWith(projectPrefix) || key.includes("..")) {
      return json({ error: "Photo not found." }, 404);
    }

    const survey = await getProjectSurvey({
      companyId: access.companyId,
      projectNumber: access.projectNumber,
      surveyId: access.surveyId,
    });
    const allowedKeys = surveyPhotoS3KeysFromLines(survey?.lines);
    if (!allowedKeys.has(key)) {
      return json({ error: "Photo not found." }, 404);
    }

    const object = await getNameplatePhoto(key);
    const body = await object.Body.transformToByteArray();
    return new Response(body, {
      headers: {
        "Content-Type": object.ContentType || "image/jpeg",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    const status = error?.$metadata?.httpStatusCode;
    if (error?.name === "NoSuchKey" || status === 404) {
      return json({ error: "Photo not found." }, 404);
    }
    return errorResponse(error);
  }
}