const imageTypes = new Set(["image/webp", "image/png", "image/jpeg"]);
const uploadLimit = 8 * 1024 * 1024;

export async function prepareImage(file, maxSize = 2400) {
  if (!file || !imageTypes.has(file.type)) throw new Error("Choose a JPEG, PNG or WebP image.");
  if (file.size > 35 * 1024 * 1024) throw new Error("Choose an image smaller than 35 MB.");
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const ratio = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
    if (ratio === 1 && file.size <= uploadLimit) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare this image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const encode = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
    let result = await encode("image/webp");
    if (!result || result.type !== "image/webp") result = await encode(file.type);
    if (ratio === 1 && file.size <= uploadLimit && (!result || file.size < result.size)) return file;
    if (!result || result.size > uploadLimit) throw new Error("Choose an image smaller than 8 MB.");
    return result;
  } finally {
    URL.revokeObjectURL(source);
  }
}

export async function uploadImage(file) {
  const response = await fetch("/api/cms/media/", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": file.type },
    body: file,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.url) throw new Error(result.error || "Image upload failed.");
  return result.url;
}
