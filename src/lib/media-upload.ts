'use client';

import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { deleteDocById, saveDoc } from '@/lib/admin-firestore';
import { getFirebaseStorage } from '@/lib/firebase-client';
import { slugifyVietnamese } from '@/lib/slug';
import type { FocalPoint, MediaDoc, MediaRef } from '@/types/cms';

export const MAX_IMAGE_WIDTH = 1920;
export const WEBP_QUALITY = 0.82;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const RASTER_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

function randomHex(length = 8): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, length);
}

function getBaseStem(filename: string): string {
  const dotIdx = filename.lastIndexOf('.');
  const raw = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
  return slugifyVietnamese(raw).slice(0, 64) || 'media';
}

/**
 * Decodes an image file in the browser, caps width at 1920px without upscaling,
 * and encodes it as WebP (~82% quality).
 */
export async function convertImageToWebP(file: File): Promise<{
  blob: Blob;
  width: number;
  height: number;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Unable to read image "${file.name}".`));
      img.src = objectUrl;
    });

    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;
    if (!naturalWidth || !naturalHeight) {
      throw new Error(`Invalid image dimensions for "${file.name}".`);
    }

    let targetWidth = naturalWidth;
    let targetHeight = naturalHeight;
    if (naturalWidth > MAX_IMAGE_WIDTH) {
      const ratio = MAX_IMAGE_WIDTH / naturalWidth;
      targetWidth = MAX_IMAGE_WIDTH;
      targetHeight = Math.max(1, Math.round(naturalHeight * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas context is unavailable for WebP conversion.');
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error(`Failed to convert "${file.name}" to WebP.`));
          }
        },
        'image/webp',
        WEBP_QUALITY,
      );
    });

    return { blob, width: targetWidth, height: targetHeight };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface UploadMediaParams {
  file: File;
  altVi?: string;
  altEn?: string;
  uploadedBy: string;
  folder?: string;
  onProgress?: (percent: number) => void;
}

/**
 * Converts raster images to WebP (or passes through SVG / small PDFs <= 10 MB),
 * uploads to Firebase Cloud Storage under `uploads/YYYY/MM/...`, and records
 * the asset in Firestore `media/{id}`.
 */
export async function uploadMediaAsset(params: UploadMediaParams): Promise<MediaDoc> {
  const { file, altVi = '', altEn = '', uploadedBy, folder, onProgress } = params;

  if (!file) {
    throw new Error('No file selected.');
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`"${file.name}" exceeds the 25 MB upload limit.`);
  }

  const mime = (file.type || '').toLowerCase();
  const isPdf = mime === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isSvg = mime === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
  const isRasterImage = RASTER_IMAGE_TYPES.has(mime);

  let uploadBlob: Blob;
  let contentType: string;
  let extension: string;
  let width: number | undefined;
  let height: number | undefined;
  let focalPoint: FocalPoint | undefined;

  if (isRasterImage) {
    const converted = await convertImageToWebP(file);
    uploadBlob = converted.blob;
    contentType = 'image/webp';
    extension = 'webp';
    width = converted.width;
    height = converted.height;
    focalPoint = { x: 50, y: 25 };
  } else if (isSvg) {
    uploadBlob = file;
    contentType = 'image/svg+xml';
    extension = 'svg';
    focalPoint = { x: 50, y: 50 };
  } else if (isPdf) {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(
        `"${file.name}" is larger than 10 MB. Upload large PDFs to Box.com and paste the share link in the Library editor instead.`,
      );
    }
    uploadBlob = file;
    contentType = 'application/pdf';
    extension = 'pdf';
  } else {
    throw new Error(
      `Unsupported file type for "${file.name}". Upload JPEG, PNG, WebP, GIF, AVIF, SVG, or PDF (max 10 MB).`,
    );
  }

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const slugStem = getBaseStem(file.name);
  const shortHex = randomHex(8);
  const docId = `${slugStem}-${shortHex}`;
  const filename = `${docId}.${extension}`;

  const cleanFolder = folder ? folder.replace(/^\/+|\/+$/g, '') : `${year}/${month}`;
  const storagePath = `uploads/${cleanFolder}/${filename}`;

  const storage = getFirebaseStorage();
  const storageRef = ref(storage, storagePath);

  const task = uploadBytesResumable(storageRef, uploadBlob, {
    contentType,
    cacheControl: 'public, max-age=31536000, immutable',
  });

  await new Promise<void>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      () => resolve(),
    );
  });

  const downloadUrl = await getDownloadURL(task.snapshot.ref);
  const mediaDoc: MediaDoc = {
    id: docId,
    url: downloadUrl,
    path: storagePath,
    filename,
    mimeType: contentType,
    sizeBytes: uploadBlob.size,
    width,
    height,
    altVi: altVi.trim() || undefined,
    altEn: altEn.trim() || undefined,
    focalPoint,
    uploadedBy: uploadedBy || 'admin',
    createdAt: now.toISOString(),
  };

  await saveDoc('media', docId, mediaDoc as unknown as Record<string, unknown>);
  return mediaDoc;
}

/**
 * Deletes the Firestore metadata doc and attempts to delete the underlying Storage object.
 */
export async function deleteMediaAsset(item: MediaDoc): Promise<{ storageDeleted: boolean }> {
  await deleteDocById('media', item.id);

  if (!item.path) {
    return { storageDeleted: false };
  }

  try {
    const storage = getFirebaseStorage();
    await deleteObject(ref(storage, item.path));
    return { storageDeleted: true };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'storage/object-not-found' || code === 'storage/unauthorized') {
      return { storageDeleted: false };
    }
    throw err;
  }
}

/**
 * Converts a MediaDoc record into an embeddable MediaRef for content documents.
 */
export function mediaDocToRef(item: MediaDoc): MediaRef {
  return {
    url: item.url,
    altVi: item.altVi || item.filename,
    altEn: item.altEn,
    width: item.width,
    height: item.height,
    focalPoint: item.focalPoint,
  };
}
