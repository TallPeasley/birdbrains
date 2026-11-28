import { loadImage } from './imageQuality';

/** Per-photo limit the API accepts (same as the upload sheet's photo modes). */
export const MAX_PHOTO_BYTES = 12 * 1024 * 1024;

/** The only image formats the API reads. */
const SERVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Longest side of a re-encoded photo. Keeps a page sharp (the 1080px check still passes) and stays
 *  under iPhone Safari's canvas size limit (about 16.7 megapixels). */
const MAX_LONG_EDGE = 4096;

const isHeic = (file: File) => /hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

/**
 * Makes a phone photo uploadable, only when it needs it:
 * - HEIC/HEIF (some Android galleries, iPhone files shared from other apps) becomes JPEG;
 * - photos over the size limit (50-200 MP camera modes) are shrunk to a 4096px JPEG.
 * The result is upright (the browser applies the camera's rotation) and carries no EXIF/GPS.
 * JPEG, PNG and WebP under the limit, which is what the camera button normally gives, come back untouched.
 * Throws an Error with a student-readable message when the browser can't open the file.
 */
export async function preparePhoto(file: File, maxBytes = MAX_PHOTO_BYTES): Promise<File> {
  const heic = isHeic(file);
  if (!heic && !file.type.startsWith('image/')) return file; // not a photo: the caller's type check reports it
  if (SERVER_TYPES.includes(file.type) && file.size <= maxBytes) return file;

  let img: HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch {
    throw new Error(
      heic
        ? 'This photo is in HEIC format, which this browser can’t open. Use Take photo instead, or set the camera to save JPEG (iPhone: Settings > Camera > Formats > Most Compatible).'
        : `Could not read ${file.name} as an image. Use a JPEG, PNG, or WebP photo.`,
    );
  }

  const scale = Math.min(1, MAX_LONG_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  for (const quality of [0.9, 0.8, 0.7, 0.6]) {
    const blob = await toBlob(canvas, quality);
    if (blob && blob.size <= maxBytes) {
      const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
      // Keep lastModified so duplicate detection still recognises the same photo added twice.
      return new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified });
    }
  }
  return file; // still too big: the caller's size check explains it
}
