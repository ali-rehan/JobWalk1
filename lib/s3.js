import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { logAwsError, logAwsResponse } from "./awsLog";

const client = new S3Client({ region: process.env.AWS_REGION });

export function bucketName() {
  const name = process.env.S3_BUCKET;
  if (!name) {
    const error = new Error("Photo storage is not configured.");
    error.status = 503;
    throw error;
  }
  return name;
}

function safePathPart(value) {
  return String(value).replace(/[^\w.@+-]/g, "_");
}

export function nameplateKeyPrefix(email) {
  return `nameplates/${safePathPart(email)}/`;
}

export function nameplateObjectKey({ email, projectId, createdAt }) {
  return `${nameplateKeyPrefix(email)}${safePathPart(projectId)}/${createdAt}.jpg`;
}

export function surveyPhotoKeyPrefix(companyId, projectNumber, surveyId) {
  return `survey-photos/${safePathPart(companyId)}/${safePathPart(projectNumber)}/${safePathPart(surveyId)}/`;
}

export function surveyPhotoObjectKey({ companyId, projectNumber, surveyId, photoId }) {
  return `${surveyPhotoKeyPrefix(companyId, projectNumber, surveyId)}${safePathPart(photoId)}.jpg`;
}

export async function putNameplatePhoto({ key, body }) {
  const bucket = bucketName();
  try {
    const result = await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: "image/jpeg",
      }),
    );
    logAwsResponse("S3 PutObject", {
      bucket,
      key,
      metadata: result.$metadata,
    });
  } catch (error) {
    logAwsError("S3 PutObject", error);
    throw error;
  }
}

export async function getNameplatePhoto(key) {
  const bucket = bucketName();
  try {
    const result = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
    logAwsResponse("S3 GetObject", {
      bucket,
      key,
      metadata: result.$metadata,
    });
    return result;
  } catch (error) {
    logAwsError("S3 GetObject", error);
    throw error;
  }
}
