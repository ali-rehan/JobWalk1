import { getItem } from "@/lib/dynamodb";
import { parseData, personKeysFromEmail } from "@/lib/keys";
import { listProjectNameplates, saveProjectNameplate } from "@/lib/projects";
import {
  getNameplatePhoto,
  nameplateKeyPrefix,
  nameplateObjectKey,
  putNameplatePhoto,
} from "@/lib/s3";
import { requireSession } from "@/lib/session";
import { errorResponse, json } from "@/lib/http";

const MAX_BYTES = 8 * 1024 * 1024;
const NAMEPLATE_PREFIX = "Nameplate::ContractorCheckIn::";

export async function GET(request) {
  try {
    const session = await requireSession();
    const url = new URL(request.url);
    const photo = url.searchParams.get("photo");
    if (photo) return readPhoto(session.email, photo);
    const projectId = String(url.searchParams.get("projectId") || "").trim();
    if (!projectId) return json({ error: "Choose a project." }, 400);
    const captures = await listProjectNameplates({
      email: session.email,
      projectId,
    });
    return json({ captures });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const session = await requireSession();
    const form = await request.formData();
    const projectId = String(form.get("projectId") || "").trim();
    const text = String(form.get("text") || "").trim();
    const image = form.get("image");
    if (!projectId || !text) {
      return json({ error: "Add the words from the nameplate before saving." }, 400);
    }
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
    const createdAt = new Date().toISOString();
    const s3Key = nameplateObjectKey({
      email: session.email,
      projectId,
      createdAt,
    });
    await putNameplatePhoto({ key: s3Key, body: bytes });
    const saved = await saveProjectNameplate({
      email: session.email,
      projectId,
      text,
      s3Key,
      createdAt,
    });
    return json({ ok: true, saved });
  } catch (error) {
    return errorResponse(error);
  }
}

async function readPhoto(email, sk1) {
  if (!sk1.startsWith(NAMEPLATE_PREFIX) || sk1.includes("..")) {
    return json({ error: "Photo not found." }, 404);
  }
  try {
    const person = personKeysFromEmail(email);
    const item = await getItem({ pk1: person.pk1, sk1 });
    const data = parseData(item)?.data;
    const prefix = nameplateKeyPrefix(email);
    if (!data?.s3Key || !data.s3Key.startsWith(prefix)) {
      return json({ error: "Photo not found." }, 404);
    }
    const object = await getNameplatePhoto(data.s3Key);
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
