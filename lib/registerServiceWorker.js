export async function registerAppServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((registration) => {
          const scriptUrl =
            registration.active?.scriptURL ||
            registration.waiting?.scriptURL ||
            registration.installing?.scriptURL ||
            "";
          return scriptUrl.includes("nameplate-ocr-sw.js");
        })
        .map((registration) => registration.unregister()),
    );
    await navigator.serviceWorker.register("/sw.js");
  } catch (error) {
    console.error("App service worker failed to register", error);
  }
}
