export function googleMapsApiKeyFromEnv() {
  return String(
    process.env.GOOGLE_MAPS_API_KAY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KAY ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
      "",
  ).trim();
}