"use client";

import { useEffect } from "react";

function compactValue(key, value) {
  if (value == null) return value;
  if (key === "lines" && Array.isArray(value)) {
    return { length: value.length };
  }
  if (key === "draft" && value && typeof value === "object") {
    const { lines, ...rest } = value;
    return {
      ...rest,
      lines: Array.isArray(lines) ? { length: lines.length } : lines,
    };
  }
  if (Array.isArray(value)) {
    return value.length > 8
      ? { length: value.length, preview: value.slice(0, 3) }
      : value;
  }
  return value;
}

function compactRecord(record) {
  if (!record || typeof record !== "object") return record;
  const out = {};
  for (const [k, v] of Object.entries(record)) {
    out[k] = compactValue(k, v);
  }
  return out;
}

/** Logs route props and component state in development (DevTools console). */
export function usePageDebug(pageName, props, state, deps) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    console.log(
      `%c[Page:${pageName}] props & state`,
      "color:#2F6FED;font-weight:600",
      { props: compactRecord(props), state: compactRecord(state) },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller controls update frequency
  }, deps);
}