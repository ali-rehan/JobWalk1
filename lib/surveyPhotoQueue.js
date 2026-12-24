const DB_NAME = "jobwalk-survey-photos";
const STORE = "pending";

let flushing = null;

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function tryUploadSurveyPhoto({
  projectNumber,
  surveyId,
  lineIndex,
  blob,
}) {
  const number = String(projectNumber || "").trim();
  const id = String(surveyId || "").trim();
  if (!number || !id || !blob) {
    return { ok: false, network: false, error: "Missing survey photo details." };
  }
  try {
    const form = new FormData();
    form.append("image", blob, "photo.jpg");
    if (lineIndex != null && lineIndex !== "") {
      form.append("lineIndex", String(lineIndex));
    }
    const response = await fetch(
      `/api/job-walk-projects/${encodeURIComponent(number)}/surveys/${encodeURIComponent(id)}/photos`,
      { method: "POST", body: form },
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        network: false,
        error: data.error || "Could not upload this photo.",
      };
    }
    return { ok: true, imageUrl: data.imageUrl, s3Key: data.s3Key };
  } catch {
    return { ok: false, network: true, error: "Network error. Try again." };
  }
}

export async function enqueueSurveyPhoto({
  id,
  projectNumber,
  surveyId,
  lineIndex,
  blob,
}) {
  const db = await openDb();
  const record = {
    id: id || crypto.randomUUID(),
    projectNumber: String(projectNumber || "").trim(),
    surveyId: String(surveyId || "").trim(),
    lineIndex: Number.isFinite(lineIndex) ? lineIndex : Number(lineIndex) || 0,
    blob,
    createdAt: new Date().toISOString(),
  };
  await requestToPromise(db.transaction(STORE, "readwrite").objectStore(STORE).put(record));
  db.close();
  return record;
}

export async function listPendingSurveyPhotos({ projectNumber, surveyId } = {}) {
  const db = await openDb();
  const items = await requestToPromise(db.transaction(STORE).objectStore(STORE).getAll());
  db.close();
  const number = String(projectNumber || "").trim();
  const id = String(surveyId || "").trim();
  return (items || [])
    .filter((item) => {
      if (number && item.projectNumber !== number) return false;
      if (id && item.surveyId !== id) return false;
      return true;
    })
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

async function removePending(id) {
  const db = await openDb();
  await requestToPromise(db.transaction(STORE, "readwrite").objectStore(STORE).delete(id));
  db.close();
}

function notifyUploaded(uploaded) {
  if (!uploaded.length || typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("survey-photos-changed", {
      detail: { uploaded },
    }),
  );
}

async function flushInner() {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { uploaded: [] };
  }
  const db = await openDb();
  const items = await requestToPromise(db.transaction(STORE).objectStore(STORE).getAll());
  db.close();
  const uploaded = [];
  for (const item of items || []) {
    const result = await tryUploadSurveyPhoto(item);
    if (!result.ok) break;
    await removePending(item.id);
    uploaded.push({
      pendingPhotoId: item.id,
      projectNumber: item.projectNumber,
      surveyId: item.surveyId,
      lineIndex: item.lineIndex,
      imageUrl: result.imageUrl,
      s3Key: result.s3Key,
    });
  }
  notifyUploaded(uploaded);
  return { uploaded };
}

export function flushSurveyPhotoQueue() {
  if (!flushing) {
    flushing = flushInner().finally(() => {
      flushing = null;
    });
  }
  return flushing;
}

const PENDING_MSG =
  "Photo saved on this phone. It will upload when you're back online.";

export async function saveSurveyLinePhoto({
  projectNumber,
  surveyId,
  lineIndex,
  blob,
}) {
  const number = String(projectNumber || "").trim();
  const id = String(surveyId || "").trim();
  if (!number || !id) {
    throw new Error("Open this survey from a project before saving photos.");
  }
  if (!blob) {
    throw new Error("No photo to save.");
  }

  const pendingPhotoId = crypto.randomUUID();
  const online = typeof navigator === "undefined" || navigator.onLine;

  if (!online) {
    await enqueueSurveyPhoto({
      id: pendingPhotoId,
      projectNumber: number,
      surveyId: id,
      lineIndex,
      blob,
    });
    return {
      photo: {
        pendingPhotoId,
        pending: true,
        ImageFullPath: URL.createObjectURL(blob),
        MediaContentType: "image/jpeg",
        name: "Picture",
      },
      message: PENDING_MSG,
    };
  }

  const result = await tryUploadSurveyPhoto({
    projectNumber: number,
    surveyId: id,
    lineIndex,
    blob,
  });
  if (result.ok) {
    return {
      photo: {
        ImageFullPath: result.imageUrl,
        s3Key: result.s3Key,
        MediaContentType: "image/jpeg",
        name: "Picture",
      },
      message: null,
    };
  }
  if (result.network) {
    await enqueueSurveyPhoto({
      id: pendingPhotoId,
      projectNumber: number,
      surveyId: id,
      lineIndex,
      blob,
    });
    const flushed = await flushSurveyPhotoQueue();
    const done = (flushed.uploaded || []).find(
      (item) => item.pendingPhotoId === pendingPhotoId,
    );
    if (done) {
      return {
        photo: {
          ImageFullPath: done.imageUrl,
          s3Key: done.s3Key,
          MediaContentType: "image/jpeg",
          name: "Picture",
        },
        message: null,
      };
    }
    return {
      photo: {
        pendingPhotoId,
        pending: true,
        ImageFullPath: URL.createObjectURL(blob),
        MediaContentType: "image/jpeg",
        name: "Picture",
      },
      message: PENDING_MSG,
    };
  }
  throw new Error(result.error || "Could not upload this photo.");
}

export function applyUploadedSurveyPhotos(lines, uploaded) {
  if (!Array.isArray(lines) || !uploaded?.length) return lines;
  const byId = new Map(uploaded.map((item) => [item.pendingPhotoId, item]));
  return lines.map((line) => {
    const photos = Array.isArray(line.PhotoService) ? line.PhotoService : [];
    let changed = false;
    const nextPhotos = photos.map((photo) => {
      const hit = photo?.pendingPhotoId ? byId.get(photo.pendingPhotoId) : null;
      if (!hit) return photo;
      changed = true;
      const path = String(photo.ImageFullPath || "");
      if (path.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(path);
        } catch {
          /* ignore */
        }
      }
      return {
        ImageFullPath: hit.imageUrl,
        s3Key: hit.s3Key,
        MediaContentType: "image/jpeg",
        name: photo.name || "Picture",
      };
    });
    return changed ? { ...line, PhotoService: nextPhotos } : line;
  });
}

export function rehydratePendingSurveyPhotos(lines, pendingItems) {
  if (!Array.isArray(lines) || !pendingItems?.length) return lines;
  const byId = new Map(pendingItems.map((item) => [item.id, item]));
  return lines.map((line) => {
    const photos = Array.isArray(line.PhotoService) ? line.PhotoService : [];
    let changed = false;
    const nextPhotos = photos.map((photo) => {
      if (!photo?.pending || !photo.pendingPhotoId) return photo;
      const item = byId.get(photo.pendingPhotoId);
      if (!item?.blob) return photo;
      const path = String(photo.ImageFullPath || "");
      if (path.startsWith("blob:")) return photo;
      changed = true;
      return {
        ...photo,
        ImageFullPath: URL.createObjectURL(item.blob),
      };
    });
    return changed ? { ...line, PhotoService: nextPhotos } : line;
  });
}