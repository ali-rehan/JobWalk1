import { listProjectsForEmail, saveCheckEvent } from "@/lib/projects";
import { requireSession } from "@/lib/session";
import { errorResponse, json } from "@/lib/http";

export async function GET() {
  try {
    const session = await requireSession();
    const projects = await listProjectsForEmail(session.email);
    return json({ projects });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const session = await requireSession();
    const body = await request.json();
    const projectId = String(body.projectId || "").trim();
    if (!projectId) return json({ error: "Select a project." }, 400);
    const event = await saveCheckEvent({
      email: session.email,
      projectId,
      type: "CheckIn",
    });
    return json({ ok: true, event });
  } catch (error) {
    return errorResponse(error);
  }
}
