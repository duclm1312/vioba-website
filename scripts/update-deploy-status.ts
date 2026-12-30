import path from 'node:path';
import dotenv from 'dotenv';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '../src/lib/firebase-admin';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

type CiDeployStatus = 'building' | 'success' | 'failed';

const RECENT_QUEUE_WINDOW_MS = 15 * 60 * 1000;

function getRunUrl(): string | undefined {
  const serverUrl = (process.env.GITHUB_SERVER_URL || 'https://github.com').replace(/\/+$/, '');
  const repo = process.env.GITHUB_REPOSITORY;
  const runId = process.env.GITHUB_RUN_ID;
  if (repo && runId) {
    return `${serverUrl}/${repo}/actions/runs/${runId}`;
  }
  return undefined;
}

async function main(): Promise<void> {
  const status = process.argv[2] as CiDeployStatus | undefined;
  const errorArg = process.argv.slice(3).join(' ').trim();

  if (!status || !['building', 'success', 'failed'].includes(status)) {
    throw new Error('Usage: tsx scripts/update-deploy-status.ts <building|success|failed> [error message]');
  }

  const db = getAdminDb();
  const deployRef = db.doc('system/deploy');
  const nowIso = new Date().toISOString();
  const runUrl = getRunUrl();

  if (status === 'building') {
    const existingSnap = await deployRef.get();
    const existing = existingSnap.exists ? (existingSnap.data() ?? {}) : {};
    const existingTriggeredAt =
      typeof existing.triggeredAt === 'string' ? existing.triggeredAt : '';
    const existingMs = existingTriggeredAt ? Date.parse(existingTriggeredAt) : NaN;
    const isRecentQueued =
      existing.status === 'queued' &&
      !Number.isNaN(existingMs) &&
      Date.now() - existingMs < RECENT_QUEUE_WINDOW_MS;

    const triggeredBy =
      isRecentQueued && typeof existing.triggeredBy === 'string' && existing.triggeredBy
        ? existing.triggeredBy
        : process.env.GITHUB_ACTOR || 'github-actions';
    const triggeredAt = isRecentQueued ? existingTriggeredAt : nowIso;

    const payload: Record<string, unknown> = {
      status: 'building',
      triggeredBy,
      triggeredAt,
      completedAt: FieldValue.delete(),
      errorMessage: FieldValue.delete(),
    };
    if (runUrl) {
      payload.runUrl = runUrl;
    }

    await deployRef.set(payload, { merge: true });
    console.log(`Updated system/deploy -> building (triggeredBy=${triggeredBy})`);
    return;
  }

  if (status === 'success') {
    const payload: Record<string, unknown> = {
      status: 'success',
      completedAt: nowIso,
      errorMessage: FieldValue.delete(),
    };
    if (runUrl) {
      payload.runUrl = runUrl;
    }

    await deployRef.set(payload, { merge: true });
    console.log(`Updated system/deploy -> success (${nowIso})`);
    return;
  }

  const payload: Record<string, unknown> = {
    status: 'failed',
    completedAt: nowIso,
    errorMessage:
      errorArg || 'GitHub Actions build or deploy failed. Open the build log for details.',
  };
  if (runUrl) {
    payload.runUrl = runUrl;
  }

  await deployRef.set(payload, { merge: true });
  console.log(`Updated system/deploy -> failed (${nowIso})`);
}

main().catch((err) => {
  console.error('update-deploy-status failed:', err);
  process.exit(1);
});
