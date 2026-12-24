import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "app", "images", "All_Logo.png");
const iconsDir = path.join(root, "public", "icons");
const iconBackground = "#000000";

async function renderIcon(size, outputPath, { maskable = false } = {}) {
  const inset = maskable ? Math.round(size * 0.12) : Math.round(size * 0.06);
  const inner = size - inset * 2;
  const resized = await sharp(source)
    .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: iconBackground,
    },
  })
    .composite([{ input: resized, gravity: "center" }])
    .png()
    .toFile(outputPath);
}

await mkdir(iconsDir, { recursive: true });
await copyFile(source, path.join(root, "public", "logo.png"));
await copyFile(source, path.join(iconsDir, "logo-all.png"));

await renderIcon(32, path.join(iconsDir, "favicon-32.png"));
await renderIcon(180, path.join(iconsDir, "apple-touch-icon.png"));
await renderIcon(192, path.join(iconsDir, "icon-192.png"));
await renderIcon(512, path.join(iconsDir, "icon-512.png"));
await renderIcon(512, path.join(iconsDir, "icon-512-maskable.png"), { maskable: true });
await renderIcon(512, path.join(root, "app", "icon.png"));

const androidSizes = [
  { folder: "mipmap-mdpi", size: 48 },
  { folder: "mipmap-hdpi", size: 72 },
  { folder: "mipmap-xhdpi", size: 96 },
  { folder: "mipmap-xxhdpi", size: 144 },
  { folder: "mipmap-xxxhdpi", size: 192 },
];

for (const { folder, size } of androidSizes) {
  const dir = path.join(root, "android", "app", "src", "main", "res", folder);
  await mkdir(dir, { recursive: true });
  await renderIcon(size, path.join(dir, "ic_launcher.png"));
  await renderIcon(size, path.join(dir, "ic_launcher_round.png"));
  await renderIcon(size, path.join(dir, "ic_launcher_foreground.png"));
}

console.log("PWA and Android launcher icons generated.");