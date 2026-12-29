import { surveyDefinitionFromTemplate } from "./surveyTemplateShape";
import { getTemplate } from "./templates";
import { getSurvey } from "./surveys";

function isProjectSurveyInstanceId(key) {
  return /^run_/.test(String(key || ""));
}

export async function getSurveyDefinition(companyId, id) {
  const key = String(id || "").trim();
  if (!key) {
    const error = new Error("Survey not found.");
    error.status = 404;
    throw error;
  }

  if (isProjectSurveyInstanceId(key)) {
    const error = new Error("Survey not found.");
    error.status = 404;
    throw error;
  }

  if (key.includes("JobWalkTemplate")) {
    const template = await getTemplate(companyId, key);
    return surveyDefinitionFromTemplate(template);
  }

  try {
    return await getSurvey(companyId, key);
  } catch (error) {
    if (error.status !== 404) throw error;
    if (isProjectSurveyInstanceId(key)) throw error;
    const template = await getTemplate(companyId, key);
    return surveyDefinitionFromTemplate(template);
  }
}