"use client";

import { useEffect, useState } from "react";
import { readBundledGoogleMapsApiKey } from "@/lib/googleMapsBrowser";

export function useResolvedGoogleMapsApiKey() {
  const [apiKey, setApiKey] = useState(() => readBundledGoogleMapsApiKey());
  const [resolved, setResolved] = useState(() => Boolean(readBundledGoogleMapsApiKey()));

  useEffect(() => {
    if (apiKey) {
      setResolved(true);
      return undefined;
    }
    let cancelled = false;
    fetch("/api/config/google-maps-key")
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        setApiKey(String(data?.apiKey || "").trim());
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setResolved(true);
      });
    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  return { apiKey, resolved };
}