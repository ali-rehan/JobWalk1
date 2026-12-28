/**
 * Amplify Hosting rejects many AWS_* env var names, so this app uses RAWS_* in production.
 * Local .env may use either RAWS_* or AWS_*; RAWS_* wins when both are set.
 */
function readEnv(primaryName, alternateName) {
  return String(process.env[primaryName] || process.env[alternateName] || "").trim();
}

/** @returns {string} */
export function awsRegion() {
  return readEnv("RAWS_REGION", "AWS_REGION");
}

/** @returns {{ accessKeyId: string, secretAccessKey: string } | undefined} */
export function awsCredentials() {
  const accessKeyId = readEnv("RAWS_ACCESS_KEY_ID", "AWS_ACCESS_KEY_ID");
  const secretAccessKey = readEnv("RAWS_SECRET_ACCESS_KEY", "AWS_SECRET_ACCESS_KEY");
  if (!accessKeyId || !secretAccessKey) return undefined;
  return { accessKeyId, secretAccessKey };
}

/** Shared config for AWS SDK v3 clients (DynamoDB, S3, SES, SNS, Bedrock). */
export function awsClientConfig() {
  const region = awsRegion();
  const credentials = awsCredentials();
  if (!region && !credentials) return {};
  if (credentials) return { region: region || undefined, credentials };
  return { region };
}

export function requireAwsRegion() {
  const region = awsRegion();
  if (!region) throw new Error("RAWS_REGION (or AWS_REGION) is not set");
  return region;
}