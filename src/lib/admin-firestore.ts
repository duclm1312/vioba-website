'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseDb } from '@/lib/firebase-client';
import type {
  AdminUserDoc,
  CourseDoc,
  DeployStatusDoc,
  PageDoc,
  PostDoc,
  ResourceDoc,
  SiteSettingsDoc,
} from '@/types/cms';

export type EditableCollectionId = 'posts' | 'courses' | 'resources' | 'pages';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively strips `undefined` keys from plain objects so Firestore writes
 * never throw `Unsupported field value: undefined`.
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }

  if (isPlainObject(value)) {
    const cleaned: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) {
        cleaned[key] = stripUndefined(entry);
      }
    }
    return cleaned as T;
  }

  return value;
}

export async function getAdminProfile(uid: string): Promise<AdminUserDoc | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'admins', uid));
  if (!snap.exists()) return null;
  const data = snap.data() as Partial<AdminUserDoc>;
  return {
    uid,
    email: data.email || '',
    name: data.name || data.email || 'Admin',
    role: data.role || 'admin',
  };
}

export async function listCollectionDocs<T extends { id: string }>(
  collectionName: string,
): Promise<T[]> {
  const db = getFirebaseDb();
  const snap = await getDocs(collection(db, collectionName));
  return snap.docs.map((docSnap) => ({
    ...(docSnap.data() as T),
    id: docSnap.id,
  }));
}

export async function getDocById<T>(
  collectionName: string,
  id: string,
): Promise<(T & { id: string }) | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, collectionName, id));
  if (!snap.exists()) return null;
  return {
    ...(snap.data() as T),
    id: snap.id,
  };
}

export async function saveDoc(
  collectionName: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  const db = getFirebaseDb();
  await setDoc(doc(db, collectionName, id), stripUndefined(data), { merge: true });
}

export async function deleteDocById(
  collectionName: string,
  id: string,
): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, collectionName, id));
}

export async function createNewContentDoc(
  collectionName: EditableCollectionId,
  params: { titleVi: string; slug: string; createdBy?: string },
): Promise<string> {
  const slug = params.slug.trim();
  const titleVi = params.titleVi.trim();
  const db = getFirebaseDb();
  const docRef = doc(db, collectionName, slug);
  const existing = await getDoc(docRef);

  if (existing.exists()) {
    throw new Error(
      `A document with slug "${slug}" already exists in "${collectionName}". Choose a different slug.`,
    );
  }

  const now = new Date().toISOString();
  const base = {
    id: slug,
    slug,
    status: 'draft' as const,
    publishedAt: now,
    updatedAt: now,
    createdBy: params.createdBy,
    vi: {
      enabled: true,
      title: titleVi,
      excerpt: '',
      blocks: [],
      html: '',
    },
    en: {
      enabled: false,
      title: '',
      excerpt: '',
      blocks: [],
      html: '',
    },
  };

  let payload: PostDoc | CourseDoc | ResourceDoc | PageDoc;
  if (collectionName === 'posts') {
    payload = {
      ...base,
      postKind: 'article',
      categoryId: 'bai-viet',
      tags: [],
      authorName: 'VIOBA',
    };
  } else if (collectionName === 'courses') {
    payload = {
      ...base,
      isComingSoon: false,
      registrationEnabled: true,
    };
  } else if (collectionName === 'resources') {
    payload = {
      ...base,
      resourceType: 'publication',
      typeSlug: 'an-pham-truyen-thong',
      topicSlugs: [],
      tags: [],
      attachments: [],
    };
  } else {
    payload = {
      ...base,
      template: 'standard',
    };
  }

  await setDoc(docRef, stripUndefined(payload as unknown as Record<string, unknown>));
  return slug;
}

export async function getSiteSettingsDoc(): Promise<SiteSettingsDoc | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'settings', 'site'));
  if (!snap.exists()) return null;
  return snap.data() as SiteSettingsDoc;
}

export async function saveSiteSettingsDoc(data: SiteSettingsDoc): Promise<void> {
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'settings', 'site'),
    stripUndefined(data as unknown as Record<string, unknown>),
    { merge: true },
  );
}

export function subscribeDeployStatus(
  onData: (status: DeployStatusDoc | null) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const db = getFirebaseDb();
  return onSnapshot(
    doc(db, 'system', 'deploy'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as DeployStatusDoc);
    },
    (err) => {
      if (onError) onError(err);
    },
  );
}
