function padBase64(value) {
  const normalized = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4;
  if (padding === 0) return normalized;
  return normalized + "=".repeat(4 - padding);
}

export function decodeBase64Key(b64) {
  if (!b64) return "";
  try {
    const padded = padBase64(b64);
    if (typeof atob === "function") {
      return atob(padded);
    }
    if (typeof Buffer !== "undefined") {
      return Buffer.from(padded, "base64").toString("utf8");
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Parse /checkin URL path segments (pk, sk, optional dir).
 * Base64 sk values may contain "/" and therefore span multiple path segments.
 */
export function parseCheckinSegments(parts) {
  const segments = (Array.isArray(parts) ? parts : [])
    .map((part) => decodeURIComponent(String(part || "")))
    .filter(Boolean);

  if (segments.length === 0) return null;

  const pkB64 = segments[0];
  let skB64 = null;
  let dirB64 = null;

  if (segments.length === 1) {
    skB64 = null;
  } else if (segments.length === 2) {
    skB64 = segments[1];
  } else if (segments.length === 3) {
    const joined = `${segments[1]}/${segments[2]}`;
    const joinedDecoded = decodeBase64Key(joined);
    const singleDecoded = decodeBase64Key(segments[1]);
    if (
      joinedDecoded.includes("::") &&
      joinedDecoded.length > singleDecoded.length
    ) {
      skB64 = joined;
    } else {
      skB64 = segments[1];
      dirB64 = segments[2];
    }
  } else {
    dirB64 = segments[segments.length - 1];
    skB64 = segments.slice(1, -1).join("/");
  }

  const pk = decodeBase64Key(pkB64);
  const sk = skB64 ? decodeBase64Key(skB64) : "";
  const dir = dirB64 ? decodeBase64Key(dirB64) : "";

  return { pkB64, skB64, dirB64, pk, sk, dir };
}
