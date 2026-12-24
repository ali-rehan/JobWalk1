"use client";

import { useEffect } from "react";
import {
  applyUploadedSurveyPhotos,
  flushSurveyPhotoQueue,
  listPendingSurveyPhotos,
  rehydratePendingSurveyPhotos,
} from "@/lib/surveyPhotoQueue";

/** Flush queued survey photos, rehydrate previews, and patch lines after upload. */
export function useSurveyPhotoSync({
  projectNumber,
  surveyId,
  lines,
  setLines,
  loading,
}) {
  const number = String(projectNumber || "").trim();
  const id = String(surveyId || "").trim();

  useEffect(() => {
    if (loading || !number || !id) return undefined;
    let cancelled = false;

    async function refreshFromQueue() {
      const pending = await listPendingSurveyPhotos({
        projectNumber: number,
        surveyId: id,
      });
      if (cancelled || !pending.length) return;
      setLines((current) => rehydratePendingSurveyPhotos(current, pending));
    }

    refreshFromQueue();
    return () => {
      cancelled = true;
    };
  }, [loading, number, id, setLines]);

  useEffect(() => {
    if (!number || !id) return undefined;

    function onChanged(event) {
      const uploaded = event.detail?.uploaded || [];
      const relevant = uploaded.filter(
        (item) => item.projectNumber === number && item.surveyId === id,
      );
      if (!relevant.length) return;
      setLines((current) => applyUploadedSurveyPhotos(current, relevant));
    }

    window.addEventListener("survey-photos-changed", onChanged);
    return () => window.removeEventListener("survey-photos-changed", onChanged);
  }, [number, id, setLines]);

  useEffect(() => {
    if (loading || !number || !id) return undefined;
    if (typeof navigator !== "undefined" && !navigator.onLine) return undefined;
    flushSurveyPhotoQueue().then((result) => {
      const uploaded = result.uploaded || [];
      const relevant = uploaded.filter(
        (item) => item.projectNumber === number && item.surveyId === id,
      );
      if (relevant.length) {
        setLines((current) => applyUploadedSurveyPhotos(current, relevant));
      }
    });
    return undefined;
  }, [loading, number, id, setLines]);
}