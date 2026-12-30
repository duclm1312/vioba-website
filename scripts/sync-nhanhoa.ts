import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable, Writable } from 'node:stream';
import { Client, enterPassiveModeIPv4 } from 'basic-ftp';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const BACKUPS_ONLY = process.argv.includes('--backups-only');
const OUT_DIR = path.resolve(process.cwd(), 'out');
const BACKUP_DIR = path.resolve(process.cwd(), 'out-backups');
const REMOTE_WWW_DIR = '/www';
const REMOTE_BACKUPS_DIR = '/backups';
const REMOTE_MANIFEST_PATH = `${REMOTE_BACKUPS_DIR}/.sync-manifest.json`;
const MAX_BACKUPS = 20;
const BACKUP_PATTERN = /^firestore-snapshot-\d{8}-\d{6}\.json\.gz$/;
const SOCKET_TIMEOUT_MS = 25_000;

type SyncManifest = Record<string, string>;

function walkFiles(dir: string, baseDir: string = dir): string[] {
  const results: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, fullPath).split(path.sep).join('/');
      results.push(rel);
    }
  }
  return results;
}

function sha256File(filePath: string): string {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function buildLocalManifest(): SyncManifest {
  const manifest: SyncManifest = {};
  const files = walkFiles(OUT_DIR).sort();
  for (const relPath of files) {
    manifest[relPath] = sha256File(path.join(OUT_DIR, relPath));
  }
  return manifest;
}

async function downloadRemoteManifest(client: Client): Promise<SyncManifest> {
  const chunks: Buffer[] = [];
  const sink = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      callback();
    },
  });

  try {
    await client.downloadTo(sink, REMOTE_MANIFEST_PATH);
    const raw = Buffer.concat(chunks).toString('utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as SyncManifest;
    }
    return {};
  } catch {
    console.log('No previous remote manifest found; performing initial full sync.');
    return {};
  }
}

async function uploadRemoteManifest(client: Client, manifest: SyncManifest): Promise<void> {
  const data = Buffer.from(JSON.stringify(manifest), 'utf8');
  await client.cd('/');
  await client.ensureDir(REMOTE_BACKUPS_DIR);
  await client.uploadFrom(Readable.from([data]), '.sync-manifest.json');
}

function getLatestLocalBackup(): string | null {
  if (!fs.existsSync(BACKUP_DIR)) return null;
  const backups = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => BACKUP_PATTERN.test(f))
    .sort()
    .reverse();
  return backups.length > 0 ? path.join(BACKUP_DIR, backups[0]) : null;
}

async function uploadAndRotateBackups(client: Client): Promise<void> {
  const latestBackup = getLatestLocalBackup();
  if (!latestBackup) {
    console.log('No local backup snapshot found in ./out-backups; skipping backup upload.');
    return;
  }

  const backupName = path.basename(latestBackup);
  console.log(`Uploading Firestore backup ${backupName} to ${REMOTE_BACKUPS_DIR}...`);
  await client.cd('/');
  await client.ensureDir(REMOTE_BACKUPS_DIR);
  await client.uploadFrom(latestBackup, backupName);

  const remoteList = await client.list(REMOTE_BACKUPS_DIR);
  const remoteBackups = remoteList
    .map((entry) => entry.name)
    .filter((name) => BACKUP_PATTERN.test(name))
    .sort()
    .reverse();

  const oldBackups = remoteBackups.slice(MAX_BACKUPS);
  if (oldBackups.length > 0) {
    console.log(`Pruning ${oldBackups.length} old backup(s)...`);
    for (const oldName of oldBackups) {
      try {
        await client.remove(`${REMOTE_BACKUPS_DIR}/${oldName}`);
      } catch {
        // Ignore remove failures
      }
    }
  }
}

async function main(): Promise<void> {
  const host = (process.env.NHANHOA_FTP_SERVER || '').trim();
  const user = (process.env.NHANHOA_FTP_USERNAME || '').trim();
  const password = process.env.NHANHOA_FTP_PASSWORD || '';

  if (!host || !user || !password) {
    console.log('NHANHOA_FTP_* credentials not configured; skipping NhanHoa FTPS sync.');
    return;
  }

  let localManifest: SyncManifest = {};
  let allLocalPaths: string[] = [];

  if (!BACKUPS_ONLY) {
    if (!fs.existsSync(OUT_DIR)) {
      throw new Error(`Static export directory "${OUT_DIR}" does not exist. Run "npm run build:full" first.`);
    }
    console.log('Computing SHA-256 manifest for ./out...');
    localManifest = buildLocalManifest();
    allLocalPaths = Object.keys(localManifest);
  }

  const client = new Client(SOCKET_TIMEOUT_MS);
  client.ftp.verbose = false;
  client.prepareTransfer = enterPassiveModeIPv4;

  try {
    console.log(
      `Connecting via FTPS (IPv4 PASV) to ${host} (${BACKUPS_ONLY ? 'backups-only' : 'full mirror + backups'})...`,
    );
    await client.access({
      host,
      user,
      password,
      secure: true,
      secureOptions: { rejectUnauthorized: false },
    });

    const pwd = await client.pwd();
    console.log(`Connected. Remote root: ${pwd}`);

    if (BACKUPS_ONLY) {
      await uploadAndRotateBackups(client);
      console.log('Backups-only sync complete!');
      return;
    }

    const remoteManifest = await downloadRemoteManifest(client);
    const toUpload = allLocalPaths.filter((rel) => localManifest[rel] !== remoteManifest[rel]);
    const toDelete = Object.keys(remoteManifest).filter((rel) => !(rel in localManifest));
    const skipped = allLocalPaths.length - toUpload.length;

    console.log(
      `Diff summary: ${allLocalPaths.length} total, ${toUpload.length} to upload, ${toDelete.length} to delete (skipping ${skipped} unchanged).`,
    );

    // Group uploads by POSIX directory to avoid redundant CWD/MKD round-trips
    const byDir = new Map<string, string[]>();
    for (const rel of toUpload) {
      const dir = path.posix.dirname(rel);
      const list = byDir.get(dir) ?? [];
      list.push(rel);
      byDir.set(dir, list);
    }

    const ensuredDirs = new Set<string>();
    let uploadedCount = 0;

    for (const [dir, relFiles] of byDir.entries()) {
      const remoteDir = dir === '.' ? REMOTE_WWW_DIR : `${REMOTE_WWW_DIR}/${dir}`;
      if (!ensuredDirs.has(remoteDir)) {
        await client.cd('/');
        await client.ensureDir(remoteDir);
        ensuredDirs.add(remoteDir);
      } else {
        await client.cd(remoteDir);
      }

      for (const rel of relFiles) {
        const localFile = path.join(OUT_DIR, rel);
        const filename = path.posix.basename(rel);
        await client.uploadFrom(localFile, filename);
        uploadedCount++;
        if (uploadedCount % 25 === 0 || uploadedCount === toUpload.length) {
          console.log(`Uploaded ${uploadedCount}/${toUpload.length} files...`);
        }
      }
    }

    if (toDelete.length > 0) {
      console.log(`Deleting ${toDelete.length} obsolete remote files...`);
      for (const rel of toDelete) {
        try {
          await client.remove(`${REMOTE_WWW_DIR}/${rel}`);
        } catch {
          // Ignore missing files on remote
        }
      }
    }

    await uploadAndRotateBackups(client);

    // Commit manifest only after all uploads succeed so failed runs self-heal on retry
    await uploadRemoteManifest(client, localManifest);
    console.log(`Saved remote sync manifest (${allLocalPaths.length} entries). Done!`);
  } finally {
    client.close();
  }
}

main().catch((err) => {
  console.error('NhanHoa FTPS sync failed:', err);
  process.exit(1);
});
