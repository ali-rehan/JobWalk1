import { googleMapsApiKeyFromEnv } from "@/lib/googleMapsEnv";
import { json } from "@/lib/http";

export async function GET() {
  return json({ apiKey: googleMapsApiKeyFromEnv() });
}