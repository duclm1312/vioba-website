import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CACHE_DIR = path.resolve(process.cwd(), '.content-cache');
const BACKUP_DIR = path.resolve(process.cwd(), 'out-backups');

function formatStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
  );
}

function main(): void {
  if (!fs.existsSync(CACHE_DIR)) {
    throw new Error(`Missing ${CACHE_DIR}. Run "npm run fetch-content" first.`);
  }

  const files = fs.readdirSync(CACHE_DIR).filter((f) => f.endsWith('.json'));
  const bundle: Record<string, unknown> = {
    packedAt: new Date().toISOString(),
    files: {},
  };

  for (const file of files) {
    const content = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, file), 'utf8'));
    (bundle.files as Record<string, unknown>)[file] = content;
  }

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const filename = `firestore-snapshot-${formatStamp(new Date())}.json.gz`;
  const outPath = path.join(BACKUP_DIR, filename);
  const gzipped = zlib.gzipSync(Buffer.from(JSON.stringify(bundle), 'utf8'), { level: 9 });
  fs.writeFileSync(outPath, gzipped);

  console.log(
    `Packed ${files.length} Firestore cache files into ${outPath} (${(gzipped.length / 1024).toFixed(1)} KB).`
  );
}

main();
