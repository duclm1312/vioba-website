'use client';

import { httpsCallable } from 'firebase/functions';
import { getFirebaseFunctions } from '@/lib/firebase-client';
import type { AdminRole, AdminUserDoc } from '@/types/cms';

export interface TriggerPublishResult {
  ok: boolean;
  status: string;
  triggeredBy: string;
  triggeredAt: string;
  runUrl: string;
}

export interface ManagedAdminUser extends AdminUserDoc {
  disabled: boolean;
  lastSignInTime: string | null;
}

export interface InviteAdminUserResult {
  ok: boolean;
  user: AdminUserDoc;
  resetLink: string | null;
  createdNewAuthUser: boolean;
}

export function formatCallableError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const record = err as { message?: unknown; code?: unknown };
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message.replace(/^FirebaseError:\s*/i, '').replace(/^internal$/i, fallback);
    }
  }
  return fallback;
}

export async function callTriggerPublish(options?: {
  force?: boolean;
}): Promise<TriggerPublishResult> {
  const fn = httpsCallable<{ force?: boolean }, TriggerPublishResult>(
    getFirebaseFunctions('asia-southeast1'),
    'triggerPublish',
  );
  const res = await fn(options ?? {});
  return res.data;
}

export async function callListAdminUsers(): Promise<ManagedAdminUser[]> {
  const fn = httpsCallable<Record<string, never>, { users: ManagedAdminUser[] }>(
    getFirebaseFunctions('asia-southeast1'),
    'listAdminUsers',
  );
  const res = await fn({});
  return Array.isArray(res.data?.users) ? res.data.users : [];
}

export async function callInviteAdminUser(input: {
  email: string;
  name: string;
  role: AdminRole;
}): Promise<InviteAdminUserResult> {
  const fn = httpsCallable<
    { email: string; name: string; role: AdminRole },
    InviteAdminUserResult
  >(getFirebaseFunctions('asia-southeast1'), 'inviteAdminUser');
  const res = await fn(input);
  return res.data;
}

export async function callUpdateAdminRole(input: {
  uid: string;
  role: AdminRole;
  name?: string;
}): Promise<{ ok: boolean; uid: string; role: AdminRole }> {
  const fn = httpsCallable<
    { uid: string; role: AdminRole; name?: string },
    { ok: boolean; uid: string; role: AdminRole }
  >(getFirebaseFunctions('asia-southeast1'), 'updateAdminRole');
  const res = await fn(input);
  return res.data;
}

export async function callRemoveAdminUser(input: {
  uid: string;
  disableAuth?: boolean;
}): Promise<{ ok: boolean; uid: string }> {
  const fn = httpsCallable<
    { uid: string; disableAuth?: boolean },
    { ok: boolean; uid: string }
  >(getFirebaseFunctions('asia-southeast1'), 'removeAdminUser');
  const res = await fn(input);
  return res.data;
}
