import { decodeBase64Key } from "@/lib/checkinPath";
import { getProjectByKeys } from "@/lib/getProjectByKeys";
import { errorResponse, json } from "@/lib/http";

export async function POST(request) {
  try {
    const body = await request.json();
    const pk1 =
      body.pk1 ||
      (body.pkB64 ? decodeBase64Key(body.pkB64) : "");
    const sk1 =
      body.sk1 ||
      (body.skB64 ? decodeBase64Key(body.skB64) : "");

    if (!pk1 || !sk1) {
      return json({ error: "Project keys are required." }, 400);
    }

    const project = await getProjectByKeys(pk1, sk1);
    if (!project) {
      return json({ error: "Project not found." }, 404);
    }

    return json({ project, pk1, sk1 });
  } catch (error) {
    return errorResponse(error);
  }
}
