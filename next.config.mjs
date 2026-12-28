/** @type {import('next').NextConfig} */
const nextConfig = {
 // output: "export",
  serverExternalPackages: ["pdf-parse", "mammoth", "pdfjs-dist"],
  reactStrictMode: true,
  agentRules: false,
  devIndicators: false,
  env: {
    NEXT_PUBLIC_GOOGLE_MAPS_API_KAY:
      process.env.GOOGLE_MAPS_API_KAY || process.env.GOOGLE_MAPS_API_KEY,
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:
      process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KAY,
  },
};

export default nextConfig;
