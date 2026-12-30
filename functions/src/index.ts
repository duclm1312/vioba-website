import { initializeApp } from 'firebase-admin/app';
import { getAuth, type UserIdentifier } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';

initializeApp();
setGlobalOptions({ region: 'asia-southeast1', maxInstances: 10 });

const githubDeployToken = defineSecret('GITHUB_DEPLOY_TOKEN');

const GITHUB_OWNER = 'duclm1312';
const GITHUB_REPO = 'vioba-website';
const GITHUB_WORKFLOW = 'deploy.yml';
const GITHUB_REF = 'main';
const ADMIN_LOGIN_URL = 'https://vioba.org/quantri-login';
const WORKFLOW_RUNS_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${GITHUB_WORKFLOW}`;
const STALE_BUILD_MS = 10 * 60 * 1000;

type AdminRole = 'owner' | 'admin' | 'editor' | 'contributor';

const VALID_ROLES = new Set<AdminRole>(['owner', 'admin', 'editor', 'contributor']);
const ROLE_ORDER: Record<AdminRole, number> = {
  owner: 0,
  admin: 1,
  editor: 2,
  contributor: 3,
};

interface CallerProfile {
  uid: string;
  email: string;
  name: string;
  role: AdminRole;
}

function normalizeRole(value: unknown): AdminRole {
  if (typeof value === 'string' && VALID_ROLES.has(value as AdminRole)) {
    return value as AdminRole;
  }
  return 'admin';
}

async function requireCallerRole(
  request: CallableRequest<unknown>,
  allowedRoles: readonly AdminRole[],
): Promise<CallerProfile> {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'You must be signed in to perform this action.');
  }

  const db = getFirestore();
  const snap = await db.collection('admins').doc(uid).get();
  if (!snap.exists) {
    throw new HttpsError('permission-denied', 'Your account is not registered as a CMS user.');
  }

  const data = snap.data() ?? {};
  const role = normalizeRole(data.role);

  if (!allowedRoles.includes(role)) {
    throw new HttpsError(
      'permission-denied',
      `Your role ("${role}") does not have permission to perform this action.`,
    );
  }

  return {
    uid,
    email: typeof data.email === 'string' ? data.email : request.auth?.token.email ?? '',
    name: typeof data.name === 'string' ? data.name : '',
    role,
  };
}

function assertValidRole(value: unknown): AdminRole {
  if (typeof value !== 'string' || !VALID_ROLES.has(value as AdminRole)) {
    throw new HttpsError(
      'invalid-argument',
      'Invalid role. Must be one of: owner, admin, editor, contributor.',
    );
  }
  return value as AdminRole;
}

async function countOwners(): Promise<number> {
  const db = getFirestore();
  const snap = await db.collection('admins').where('role', '==', 'owner').get();
  return snap.size;
}

/**
 * Triggers the GitHub Actions static build & deploy workflow.
 * Allowed roles: owner, admin, editor (contributors are blocked).
 */
export const triggerPublish = onCall(
  { secrets: [githubDeployToken] },
  async (request) => {
    const caller = await requireCallerRole(request, ['owner', 'admin', 'editor']);
    const db = getFirestore();
    const deployRef = db.collection('system').doc('deploy');
    const data = (request.data ?? {}) as { force?: boolean };

    const existingSnap = await deployRef.get();
    if (existingSnap.exists && data.force !== true) {
      const existing = existingSnap.data() ?? {};
      const status = String(existing.status ?? '');
      const triggeredAtMs =
        typeof existing.triggeredAt === 'string' ? Date.parse(existing.triggeredAt) : NaN;
      const isRecent = !Number.isNaN(triggeredAtMs) && Date.now() - triggeredAtMs < STALE_BUILD_MS;

      if ((status === 'queued' || status === 'building') && isRecent) {
        throw new HttpsError(
          'failed-precondition',
          'A publish build is already in progress. Wait a few minutes or retry with force.',
        );
      }
    }

    const token = githubDeployToken.value().trim();
    if (!token) {
      throw new HttpsError('failed-precondition', 'GITHUB_DEPLOY_TOKEN secret is not configured.');
    }

    const triggeredBy = caller.email || caller.name || caller.uid;
    const triggeredAt = new Date().toISOString();
    const dispatchUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${GITHUB_WORKFLOW}/dispatches`;

    const response = await fetch(dispatchUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'vioba-cms-functions',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: GITHUB_REF }),
    });

    if (!response.ok) {
      const errorText = (await response.text().catch(() => '')).slice(0, 500);
      const message = `GitHub dispatch failed (HTTP ${response.status})${errorText ? `: ${errorText}` : ''}`;

      await deployRef.set(
        {
          status: 'failed',
          triggeredBy,
          triggeredAt,
          completedAt: new Date().toISOString(),
          runUrl: WORKFLOW_RUNS_URL,
          errorMessage: message,
        },
        { merge: true },
      );

      throw new HttpsError('internal', message);
    }

    await deployRef.set(
      {
        status: 'queued',
        triggeredBy,
        triggeredAt,
        runUrl: WORKFLOW_RUNS_URL,
        completedAt: FieldValue.delete(),
        errorMessage: FieldValue.delete(),
      },
      { merge: true },
    );

    return {
      ok: true,
      status: 'queued',
      triggeredBy,
      triggeredAt,
      runUrl: WORKFLOW_RUNS_URL,
    };
  },
);

/**
 * Lists all CMS users from `admins` enriched with Firebase Auth metadata.
 * Allowed roles: owner only.
 */
export const listAdminUsers = onCall(async (request) => {
  await requireCallerRole(request, ['owner']);

  const db = getFirestore();
  const snap = await db.collection('admins').get();
  const docs = snap.docs.map((docSnap) => {
    const d = docSnap.data() ?? {};
    return {
      uid: docSnap.id,
      email: typeof d.email === 'string' ? d.email : '',
      name: typeof d.name === 'string' ? d.name : '',
      role: normalizeRole(d.role),
      createdAt: typeof d.createdAt === 'string' ? d.createdAt : undefined,
      updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
    };
  });

  const authMetaByUid = new Map<string, { disabled: boolean; lastSignInTime: string | null }>();
  if (docs.length > 0) {
    const identifiers: UserIdentifier[] = docs.map((u) => ({ uid: u.uid }));
    for (let i = 0; i < identifiers.length; i += 100) {
      const batch = identifiers.slice(i, i + 100);
      const result = await getAuth().getUsers(batch);
      for (const userRecord of result.users) {
        authMetaByUid.set(userRecord.uid, {
          disabled: userRecord.disabled,
          lastSignInTime: userRecord.metadata.lastSignInTime || null,
        });
      }
    }
  }

  const users = docs
    .map((u) => {
      const meta = authMetaByUid.get(u.uid);
      return {
        ...u,
        disabled: meta?.disabled ?? false,
        lastSignInTime: meta?.lastSignInTime ?? null,
      };
    })
    .sort((a, b) => {
      const roleDiff = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
      if (roleDiff !== 0) return roleDiff;
      return a.email.localeCompare(b.email);
    });

  return { users };
});

/**
 * Invites or updates a CMS user in Firebase Auth + Firestore `admins/{uid}`.
 * Allowed roles: owner only.
 */
export const inviteAdminUser = onCall(async (request) => {
  await requireCallerRole(request, ['owner']);

  const payload = (request.data ?? {}) as {
    email?: unknown;
    name?: unknown;
    role?: unknown;
  };

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const role = assertValidRole(payload.role);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError('invalid-argument', 'A valid email address is required.');
  }
  if (!name) {
    throw new HttpsError('invalid-argument', 'Display name is required.');
  }

  const auth = getAuth();
  let createdNewAuthUser = false;
  let userRecord;

  try {
    userRecord = await auth.getUserByEmail(email);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code !== 'auth/user-not-found') {
      throw new HttpsError('internal', err instanceof Error ? err.message : 'Failed to look up user.');
    }
    userRecord = await auth.createUser({
      email,
      displayName: name,
      emailVerified: false,
    });
    createdNewAuthUser = true;
  }

  const db = getFirestore();
  const docRef = db.collection('admins').doc(userRecord.uid);
  const existingSnap = await docRef.get();
  const nowIso = new Date().toISOString();
  const existingCreatedAt =
    existingSnap.exists && typeof existingSnap.data()?.createdAt === 'string'
      ? (existingSnap.data()?.createdAt as string)
      : nowIso;

  const userDoc = {
    uid: userRecord.uid,
    email,
    name,
    role,
    createdAt: existingCreatedAt,
    updatedAt: nowIso,
  };

  await docRef.set(userDoc, { merge: true });

  let resetLink: string | null = null;
  try {
    resetLink = await auth.generatePasswordResetLink(email, { url: ADMIN_LOGIN_URL });
  } catch {
    resetLink = null;
  }

  return {
    ok: true,
    user: userDoc,
    resetLink,
    createdNewAuthUser,
  };
});

/**
 * Updates an existing CMS user's role (and optional display name).
 * Prevents demoting the last remaining owner.
 * Allowed roles: owner only.
 */
export const updateAdminRole = onCall(async (request) => {
  await requireCallerRole(request, ['owner']);

  const payload = (request.data ?? {}) as {
    uid?: unknown;
    role?: unknown;
    name?: unknown;
  };

  const uid = typeof payload.uid === 'string' ? payload.uid.trim() : '';
  if (!uid) {
    throw new HttpsError('invalid-argument', 'User UID is required.');
  }
  const role = assertValidRole(payload.role);
  const name = typeof payload.name === 'string' ? payload.name.trim() : undefined;

  const db = getFirestore();
  const docRef = db.collection('admins').doc(uid);
  const snap = await docRef.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'CMS user record not found.');
  }

  const currentRole = normalizeRole(snap.data()?.role);
  if (currentRole === 'owner' && role !== 'owner') {
    const owners = await countOwners();
    if (owners <= 1) {
      throw new HttpsError('failed-precondition', 'Cannot demote the last remaining owner.');
    }
  }

  const updateData: Record<string, unknown> = {
    role,
    updatedAt: new Date().toISOString(),
  };
  if (name) {
    updateData.name = name;
  }

  await docRef.set(updateData, { merge: true });
  return { ok: true, uid, role };
});

/**
 * Removes a user from `admins/{uid}` and optionally disables their Firebase Auth account.
 * Prevents self-removal and removing the last remaining owner.
 * Allowed roles: owner only.
 */
export const removeAdminUser = onCall(async (request) => {
  const caller = await requireCallerRole(request, ['owner']);

  const payload = (request.data ?? {}) as {
    uid?: unknown;
    disableAuth?: unknown;
  };

  const uid = typeof payload.uid === 'string' ? payload.uid.trim() : '';
  if (!uid) {
    throw new HttpsError('invalid-argument', 'User UID is required.');
  }
  if (uid === caller.uid) {
    throw new HttpsError('failed-precondition', 'You cannot remove your own account.');
  }

  const db = getFirestore();
  const docRef = db.collection('admins').doc(uid);
  const snap = await docRef.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'CMS user record not found.');
  }

  const currentRole = normalizeRole(snap.data()?.role);
  if (currentRole === 'owner') {
    const owners = await countOwners();
    if (owners <= 1) {
      throw new HttpsError('failed-precondition', 'Cannot remove the last remaining owner.');
    }
  }

  await docRef.delete();

  if (payload.disableAuth === true) {
    await getAuth().updateUser(uid, { disabled: true });
  }

  return { ok: true, uid };
});
