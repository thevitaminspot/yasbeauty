import "server-only";
import { createHash } from "node:crypto";

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function detectImageMimeFromMagicBytes(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  // AVIF / ISO BMFF: ....ftypavif or ....ftypavis
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70 &&
    bytes[8] === 0x61 &&
    bytes[9] === 0x76 &&
    bytes[10] === 0x69 &&
    (bytes[11] === 0x66 || bytes[11] === 0x73)
  ) {
    return "image/avif";
  }
  return null;
}

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

function sanitizeUploadFilename(name: string | undefined, mime: string): string {
  const ext = MIME_EXTENSIONS[mime] ?? "jpg";
  const base = (name ?? "image")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${base || "image"}.${ext}`;
}

function cloudinaryConfig() {
  const raw = process.env.CLOUDINARY_URL?.trim();
  if (!raw) return null;
  const match = raw.match(/^cloudinary:\/\/([^:]+):([^@]+)@([a-zA-Z0-9_-]+)$/);
  if (!match) return null;
  return {
    apiKey: decodeURIComponent(match[1]),
    apiSecret: decodeURIComponent(match[2]),
    cloudName: match[3],
  };
}

export async function uploadImage(file: File, folder = "yasbeauty") {
  const config = cloudinaryConfig();
  if (!config) {
    return {
      error: "Image uploads aren't available right now. Try again later.",
    };
  }
  const declaredMime = file.type.toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(declaredMime)) {
    return { error: "Only JPEG, PNG, WebP, or AVIF images are allowed." };
  }
  if (file.size <= 0 || file.size > 8_000_000) {
    return { error: "Image must be under 8MB." };
  }

  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const detectedMime = detectImageMimeFromMagicBytes(head);
  if (!detectedMime || detectedMime !== declaredMime) {
    return { error: "That file does not appear to be a valid image." };
  }

  const safeFolder = /^[a-zA-Z0-9/_-]+$/.test(folder) ? folder : "yasbeauty";
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1")
    .update(`folder=${safeFolder}&timestamp=${timestamp}${config.apiSecret}`)
    .digest("hex");

  const body = new FormData();
  body.append("file", file, sanitizeUploadFilename(file.name, detectedMime));
  body.append("api_key", config.apiKey);
  body.append("timestamp", String(timestamp));
  body.append("signature", signature);
  body.append("folder", safeFolder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
    {
      method: "POST",
      body,
      signal: AbortSignal.timeout(20_000),
    },
  );

  const payload = (await response.json()) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (
    !response.ok ||
    !payload.secure_url ||
    !payload.secure_url.startsWith("https://res.cloudinary.com/")
  ) {
    console.error("[cloudinary] upload failed:", payload.error?.message);
    return {
      error: "Couldn't upload that image. Try another file.",
    };
  }

  return { url: payload.secure_url };
}
