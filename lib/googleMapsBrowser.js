let mapsLoader;

export function readBundledGoogleMapsApiKey() {
  return String(
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KAY ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KAY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      "",
  ).trim();
}

function waitForImportLibrary(timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      if (typeof window.google?.maps?.importLibrary === "function") {
        resolve();
        return;
      }
      if (Date.now() - start > timeoutMs) {
        reject(new Error("Google Maps failed to load."));
        return;
      }
      window.setTimeout(tick, 40);
    };
    tick();
  });
}

export function loadGoogleMapsJavaScript(apiKey) {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps is only available in the browser."));
  }
  if (typeof window.google?.maps?.importLibrary === "function") {
    return Promise.resolve();
  }
  if (mapsLoader) return mapsLoader;
  mapsLoader = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-google-maps="jobwalk"]');
    if (existing) {
      waitForImportLibrary()
        .then(resolve)
        .catch(reject);
      return;
    }
    const script = document.createElement("script");
    script.dataset.googleMaps = "jobwalk";
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async`;
    script.onload = () => {
      waitForImportLibrary().then(resolve).catch(reject);
    };
    script.onerror = () => reject(new Error("Google Maps failed to load."));
    document.head.appendChild(script);
  });
  return mapsLoader;
}

/** @param {string} libraryName e.g. "places" | "maps" | "marker" */
export async function importGoogleMapsLibrary(apiKey, libraryName) {
  await loadGoogleMapsJavaScript(apiKey);
  return window.google.maps.importLibrary(libraryName);
}