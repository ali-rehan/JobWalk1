import { registerAppServiceWorker } from "@/lib/registerServiceWorker";

const CACHE_NAME = "nameplate-ocr-v1";

const OCR_ASSETS = [
  "/ocr/worker.min.js",
  "/ocr/tesseract-core-lstm.wasm.js",
  "/ocr/tesseract-core-simd-lstm.wasm.js",
  "/ocr/tesseract-core-relaxedsimd-lstm.wasm.js",
  "/ocr/eng.traineddata",
];

let workerPromise = null;

export async function warmOcrAssets() {
  if (typeof window === "undefined") return;
  await registerAppServiceWorker();
  if (!("caches" in window) || !navigator.onLine) return;
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(
    OCR_ASSETS.map(async (path) => {
      const hit = await cache.match(path);
      if (hit) return;
      const response = await fetch(path);
      if (!response.ok) {
        throw new Error("Could not download the text reader.");
      }
      await cache.put(path, response);
    }),
  );
}

async function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker, OEM } = await import("tesseract.js");
      return createWorker("eng", OEM.LSTM_ONLY, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr",
        langPath: "/ocr",
        gzip: false,
        workerBlobURL: false,
        cacheMethod: "write",
      });
    })().catch((error) => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

function normalizeText(value) {
  return String(value || "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function recognizeNameplate(image) {
  let worker;
  try {
    worker = await getWorker();
  } catch (error) {
    console.error("Nameplate reader failed to start", error);
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      throw new Error(
        "Open Nameplate once while online so this phone can read words without a connection.",
      );
    }
    throw new Error("Could not start the text reader. Try again.");
  }
  const result = await worker.recognize(image);
  return normalizeText(result?.data?.text);
}
