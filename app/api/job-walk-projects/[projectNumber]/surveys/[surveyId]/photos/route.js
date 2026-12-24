import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { shortId } from "@/lib/ids";
import { getJobWalkProject } from "@/lib/jobWalkProjects";
import {
  getNameplatePhoto,
  putNameplatePhoto,
  surveyPhotoKeyPrefix,
  surveyPhotoObjectKey,
} from "@/lib/s3";

const MAX_BYTES = 8 * 1024 * 1024;

export async function GET(request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber, surveyId } = await params;
    const number = String(projectNumber || "").trim();
    const id = String(surveyId || "").trim();
    const url = new URL(request.url);
    const key = String(url.searchParams.get("key") || "").trim();
    const prefix = surveyPhotoKeyPrefix(companyId, number, id);
    if (!key || !key.startsWith(prefix) || key.includes("..")) {
      return json({ error: "Photo not found." }, 404);
    }
    const project = await getJobWalkProject({ companyId, projectNumber: number });
    if (!project) {
      return json({ error: "Photo not found." }, 404);
    }
    const object = await getNameplatePhoto(key);
    const body = await object.Body.transformToByteArray();
    return new Response(body, {
      headers: {
        "Content-Type": "image/jpeg",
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

export async function POST(request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber, surveyId } = await params;
    const number = String(projectNumber || "").trim();
    const id = String(surveyId || "").trim();
    const project = await getJobWalkProject({ companyId, projectNumber: number });
    if (!project) {
      return json({ error: "Project not found." }, 404);
    }

    const form = await request.formData();
    const image = form.get("image");
    const lineIndex = String(form.get("lineIndex") ?? "").trim();
    if (!image || typeof image.arrayBuffer !== "function") {
      return json({ error: "Add a photo before saving." }, 400);
    }
    const type = String(image.type || "");
    if (type && type !== "image/jpeg") {
      return json({ error: "Save the photo as a JPEG." }, 400);
    }
    const bytes = Buffer.from(await image.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_BYTES) {
      return json({ error: "That photo is too large to save." }, 400);
    }

    const photoId = lineIndex
      ? `line-${lineIndex}-${shortId("")}`
      : shortId("photo_");
    const s3Key = surveyPhotoObjectKey({
      companyId,
      projectNumber: number,
      surveyId: id,
      photoId,
    });
    await putNameplatePhoto({ key: s3Key, body: bytes });

    const imageUrl = `/api/job-walk-projects/${encodeURIComponent(number)}/surveys/${encodeURIComponent(id)}/photos?key=${encodeURIComponent(s3Key)}`;
    return json({ ok: true, s3Key, imageUrl });
  } catch (error) {
    return errorResponse(error);
  }
}