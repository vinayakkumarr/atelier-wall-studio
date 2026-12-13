import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const devUrl = process.env.ATELIER_DEV_URL || 'http://localhost:5173';

function waitForServer(url, timeoutMs = 30000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - startedAt > timeoutMs) {
          reject(new Error(`Timed out waiting for Vite dev server at ${url}`));
          return;
        }
        setTimeout(check, 250);
      });
    };
    check();
  });
}

function spawnBin(bin, args, options) {
  return process.platform === 'win32'
    ? spawn('cmd.exe', ['/d', '/c', bin, ...args], options)
    : spawn(bin, args, options);
}

async function main() {
  const webDir = path.resolve(rootDir, '..', 'atelier-wall');
  const viteBin = path.join(webDir, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');
  const electronBin = path.join(
    rootDir,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'electron.cmd' : 'electron'
  );

  const viteProc = spawnBin(viteBin, ['--port', '5173', '--strictPort'], {
    cwd: webDir,
    stdio: 'inherit',
  });

  const cleanup = () => {
    if (!viteProc.killed) {
      viteProc.kill();
    }
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  try {
    await waitForServer(devUrl);
    const electronProc = spawnBin(electronBin, ['.'], {
      cwd: rootDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        ATELIER_DEV_URL: devUrl,
      },
    });

    electronProc.on('exit', (code) => {
      cleanup();
      process.exit(code ?? 0);
    });
  } catch (err) {
    console.error(err);
    cleanup();
    process.exit(1);
  }
}

main();
