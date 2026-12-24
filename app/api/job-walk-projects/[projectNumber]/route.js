import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { getJobWalkProject, updateJobWalkProject } from "@/lib/jobWalkProjects";
import { listJobWalksForProject } from "@/lib/jobWalks";
import { listProjectSurveys } from "@/lib/projectSurveys";


export async function GET(_request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber } = await params;
    const project = await getJobWalkProject({ companyId, projectNumber });
    if (!project) return json({ error: "Project not found." }, 404);
    const jobWalks = await listJobWalksForProject({ companyId, projectNumber: project.projectNumber });
    const surveys = await listProjectSurveys({ companyId, projectNumber: project.projectNumber });
    return json({ project, jobWalks, surveys });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const { companyId } = await requireCompanyPerson();
    const { projectNumber } = await params;
    const body = await request.json();
    const project = await updateJobWalkProject({ companyId, projectNumber, body });
    return json({ project });
  } catch (error) {
    return errorResponse(error);
  }
}
