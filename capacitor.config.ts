import { existsSync, readFileSync } from "node:fs";
import type { CapacitorConfig } from "@capacitor/cli";

function serverUrl() {
  const fromProcess = process.env.CAPACITOR_SERVER_URL?.trim();
  if (fromProcess) return fromProcess;
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    const match = readFileSync(file, "utf8").match(/^CAPACITOR_SERVER_URL=(.*)$/m);
    if (!match) continue;
    const value = match[1].trim().replace(/^["']|["']$/g, "");
    if (value) return value;
  }
  return "";
}

const url = serverUrl();

const config: CapacitorConfig = {
  appId: "com.servicenotification.jobwalk",
  appName: "Job Walk",
  webDir: "mobile/www",
  server: url
    ? {
        url,
        cleartext: url.startsWith("http://"),
        androidScheme: "https",
      }
    : undefined,
};

export default config;
