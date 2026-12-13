import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appsDir = path.resolve(__dirname, '..');
const webDir = path.resolve(appsDir, '..', 'atelier-wall');
const sourceDist = path.join(webDir, 'dist');
const targetDist = path.join(appsDir, 'dist');

async function main() {
  try {
    await fs.access(path.join(webDir, 'package.json'));
  } catch {
    throw new Error(`Sibling web workspace not found at ${webDir}`);
  }

  const build = spawnSync('npm run build', {
    cwd: webDir,
    stdio: 'inherit',
    shell: true,
  });

  if (build.status !== 0) {
    process.exit(build.status ?? 1);
  }

  await fs.access(path.join(sourceDist, 'index.html'));
  await fs.rm(targetDist, { recursive: true, force: true });
  await fs.cp(sourceDist, targetDist, { recursive: true });
  console.log(`Synced web bundle from ${sourceDist} to ${targetDist}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
