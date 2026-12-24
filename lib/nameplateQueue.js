const DB_NAME = "jobwalk-nameplates";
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

export async function uploadNameplate({ projectId, text, blob }) {
  try {
    const body = new FormData();
    body.set("projectId", projectId);
    body.set("text", text);
    body.set("image", blob, "nameplate.jpg");
    const response = await fetch("/api/nameplates", { method: "POST", body });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        network: false,
        error: data.error || "Could not save nameplate.",
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, network: true, error: "Network error. Try again." };
  }
}

export async function enqueueNameplate({ projectId, text, blob }) {
  const db = await openDb();
  const record = {
    id: crypto.randomUUID(),
    projectId,
    text,
    blob,
    createdAt: new Date().toISOString(),
  };
  await requestToPromise(db.transaction(STORE, "readwrite").objectStore(STORE).add(record));
  db.close();
  return record;
}

export async function listPendingNameplates(projectId) {
  const db = await openDb();
  const items = await requestToPromise(db.transaction(STORE).objectStore(STORE).getAll());
  db.close();
  return (items || [])
    .filter((item) => item.projectId === projectId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

async function removePending(id) {
  const db = await openDb();
  await requestToPromise(db.transaction(STORE, "readwrite").objectStore(STORE).delete(id));
  db.close();
}

async function flushInner() {
  if (typeof navigator !== "undefined" && !navigator.onLine) return { uploaded: 0 };
  const db = await openDb();
  const items = await requestToPromise(db.transaction(STORE).objectStore(STORE).getAll());
  db.close();
  let uploaded = 0;
  for (const item of items || []) {
    const result = await uploadNameplate(item);
    if (!result.ok) break;
    await removePending(item.id);
    uploaded += 1;
  }
  if (uploaded && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("nameplates-changed"));
  }
  return { uploaded };
}

export function flushNameplateQueue() {
  if (!flushing) {
    flushing = flushInner().finally(() => {
      flushing = null;
    });
  }
  return flushing;
}
