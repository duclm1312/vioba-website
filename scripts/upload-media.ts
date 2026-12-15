import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import sharp from 'sharp';
import { getAdminDb, getAdminStorage } from '../src/lib/firebase-admin';
import type { FocalPoint, MediaDoc } from '../src/types/cms';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= process.argv.length) return undefined;
  return process.argv[idx + 1];
}

function parsePercent(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

async function main(): Promise<void> {
  const filePath = getArg('--file');
  const destPath = getArg('--dest');
  const docId = getArg('--id');
  const altVi = getArg('--alt-vi') || '';
  const altEn = getArg('--alt-en') || '';
  const fxRaw = getArg('--fx');
  const fyRaw = getArg('--fy');

  if (!filePath || !destPath || !docId) {
    console.error(
      'Usage: tsx scripts/upload-media.ts --file <localPath> --dest <storagePath> --id <mediaDocId> [--alt-vi "..."] [--alt-en "..."] [--fx 50] [--fy 28]',
    );
    process.exit(1);
  }

  const resolvedFile = path.resolve(filePath);
  if (!fs.existsSync(resolvedFile)) {
    throw new Error(`Input file not found: ${resolvedFile}`);
  }

  const rawBuffer = fs.readFileSync(resolvedFile);
  const converted = await sharp(rawBuffer)
    .rotate()
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer({ resolveWithObject: true });

  const uploadBuffer = converted.data;
  const width = converted.info.width;
  const height = converted.info.height;

  const storage = getAdminStorage();
  const bucket = storage.bucket();
  const file = bucket.file(destPath);
  const token = crypto.randomUUID();

  await file.save(uploadBuffer, {
    resumable: false,
    metadata: {
      contentType: 'image/webp',
      cacheControl: 'public, max-age=31536000, immutable',
      metadata: {
        firebaseStorageDownloadTokens: token,
      },
    },
  });

  const encodedPath = encodeURIComponent(destPath);
  const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${token}`;

  const focalPoint: FocalPoint | undefined =
    fxRaw !== undefined || fyRaw !== undefined
      ? {
          x: parsePercent(fxRaw, 50),
          y: parsePercent(fyRaw, 25),
        }
      : undefined;

  const mediaDoc: MediaDoc = {
    id: docId,
    url: downloadUrl,
    path: destPath,
    filename: path.posix.basename(destPath),
    mimeType: 'image/webp',
    sizeBytes: uploadBuffer.length,
    width,
    height,
    ...(altVi ? { altVi } : {}),
    ...(altEn ? { altEn } : {}),
    ...(focalPoint ? { focalPoint } : {}),
    uploadedBy: 'admin-script',
    createdAt: new Date().toISOString(),
  };

  const db = getAdminDb();
  await db.collection('media').doc(docId).set(mediaDoc, { merge: true });

  console.log(
    JSON.stringify(
      {
        id: mediaDoc.id,
        url: mediaDoc.url,
        path: mediaDoc.path,
        width: mediaDoc.width,
        height: mediaDoc.height,
        sizeBytes: mediaDoc.sizeBytes,
        focalPoint: mediaDoc.focalPoint,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error('upload-media failed:', err);
  process.exit(1);
});
