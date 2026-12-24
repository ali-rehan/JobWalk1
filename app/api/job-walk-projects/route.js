import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { createJobWalkProject, listJobWalkProjects } from "@/lib/jobWalkProjects";

export async function GET() {
  try {
    const { companyId } = await requireCompanyPerson();
    const projects = await listJobWalkProjects(companyId);
    return json({ projects });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const { companyId, person } = await requireCompanyPerson();
    const body = await request.json();
    const project = await createJobWalkProject({ companyId, person, body });
    return json({ project });
  } catch (error) {
    return errorResponse(error);
  }
}
