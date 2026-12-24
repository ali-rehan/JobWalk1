const MAX_WIDTH = 1600;
export const JPEG_QUALITY = 0.85;

export async function resizeToJpeg(file, maxWidth = MAX_WIDTH) {
  const bitmap = await createImageBitmap(file);
  try {
    const width = Math.max(1, Math.min(maxWidth, bitmap.width));
    const height = Math.max(1, Math.round(bitmap.height * (width / bitmap.width)));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not read that photo.");
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("Could not read that photo."));
        },
        "image/jpeg",
        JPEG_QUALITY,
      );
    });
    return blob;
  } finally {
    bitmap.close();
  }
}
