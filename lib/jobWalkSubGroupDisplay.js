function text(value) {
  return String(value || "").trim();
}

export function surveyLabelsForGroup(group, projectSurveys) {
  const surveys = Array.isArray(projectSurveys) ? projectSurveys : [];
  return (group?.surveyIds || [])
    .map((id) => {
      const match = surveys.find((survey) => survey.surveyId === id);
      return text(match?.surveyName || match?.name) || text(id);
    })
    .filter(Boolean)
    .join(", ");
}

export function groupDisplayName(group, { projectSurveys, surveyLabels } = {}) {
  const custom = text(group?.name);
  if (custom) return custom;
  const labels = text(surveyLabels) || surveyLabelsForGroup(group, projectSurveys);
  if (labels) return labels;
  return text(group?.subProjectId) || "Group";
}

export function shareTitleForGroup(group, { projectSurveys, surveyLabels } = {}) {
  return groupDisplayName(group, { projectSurveys, surveyLabels });
}