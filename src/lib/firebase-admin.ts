import fs from 'node:fs';
import path from 'node:path';
import { App, ServiceAccount, cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { Firestore, getFirestore } from 'firebase-admin/firestore';
import { Storage, getStorage } from 'firebase-admin/storage';

function loadServiceAccount(): ServiceAccount {
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson && inlineJson.trim().length > 0) {
    return JSON.parse(inlineJson) as ServiceAccount;
  }

  const configuredPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';
  const resolvedPath = path.resolve(process.cwd(), configuredPath);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(
      `Firebase Admin service account not found at "${resolvedPath}". ` +
        'Download it from Firebase Console -> Project settings -> Service accounts -> Generate new private key, ' +
        'or set FIREBASE_SERVICE_ACCOUNT_JSON.'
    );
  }

  return JSON.parse(fs.readFileSync(resolvedPath, 'utf8')) as ServiceAccount;
}

/**
 * Returns the build-time / migration Firebase Admin SDK app singleton.
 */
export function getAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }
  const serviceAccount = loadServiceAccount();
  return initializeApp({
    credential: cert(serviceAccount),
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'vioba-org.firebasestorage.app',
  });
}

let cachedDb: Firestore | undefined;

export function getAdminDb(): Firestore {
  if (!cachedDb) {
    cachedDb = getFirestore(getAdminApp());
    cachedDb.settings({ ignoreUndefinedProperties: true });
  }
  return cachedDb;
}

export function getAdminStorage(): Storage {
  return getStorage(getAdminApp());
}
