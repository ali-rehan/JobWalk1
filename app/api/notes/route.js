import { saveProjectNote } from "@/lib/projects";
import { requireSession } from "@/lib/session";
import { errorResponse, json } from "@/lib/http";

export async function POST(request) {
  try {
    const session = await requireSession();
    const body = await request.json();
    const projectId = String(body.projectId || "").trim();
    const note = String(body.note || "").trim();
    if (!projectId || !note) {
      return json({ error: "Write a note before saving." }, 400);
    }
    const saved = await saveProjectNote({
      email: session.email,
      projectId,
      note,
    });
    return json({ ok: true, saved });
  } catch (error) {
    return errorResponse(error);
  }
}
