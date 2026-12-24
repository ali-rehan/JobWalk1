import { AsyncLocalStorage } from "async_hooks";

const debugStore = new AsyncLocalStorage();

export function runWithAwsDebug(fn) {
  return debugStore.run([], fn);
}

export function getAwsDebugLogs() {
  return debugStore.getStore() ?? [];
}

export function devAwsDebugPayload() {
  if (process.env.NODE_ENV === "production") return undefined;
  const logs = getAwsDebugLogs();
  return logs.length ? logs : undefined;
}

function pushDebug(entry) {
  debugStore.getStore()?.push(entry);
}

/** Dev-oriented logging for AWS SDK v3 responses and errors. */
export function logAwsResponse(label, result) {
  const entry = { kind: "response", label, result };
  console.log(`[AWS] ${label}`, result);
  pushDebug(entry);
}

export function logAwsError(label, error) {
  const entry = {
    kind: "error",
    label,
    name: error?.name,
    message: error?.message,
    code: error?.Code ?? error?.code,
    metadata: error?.$metadata,
  };
  console.error(`[AWS] ${label} failed`, entry);
  pushDebug(entry);
}
