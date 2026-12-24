import { tryUploadSurveyPhoto } from "@/lib/surveyPhotoQueue";

/** Upload a survey line photo; throws on failure (no offline queue). */
export async function uploadSurveyPhoto({
  projectNumber,
  surveyId,
  lineIndex,
  blob,
}) {
  const result = await tryUploadSurveyPhoto({
    projectNumber,
    surveyId,
    lineIndex,
    blob,
  });
  if (!result.ok) {
    throw new Error(result.error || "Could not upload this photo.");
  }
  return { imageUrl: result.imageUrl, s3Key: result.s3Key, ok: true };
}