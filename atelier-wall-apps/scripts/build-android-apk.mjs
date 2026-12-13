import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const androidDir = path.join(rootDir, 'android');

async function findExistingDir(candidates) {
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const stat = await fs.stat(candidate);
      if (stat.isDirectory()) return candidate;
    } catch {
      // Ignore missing candidates
    }
  }
  return null;
}

async function detectJavaHome() {
  if (process.env.JAVA_HOME) return process.env.JAVA_HOME;
  const programFilesJava = 'C:\\Program Files\\Java';
  try {
    const entries = await fs.readdir(programFilesJava, { withFileTypes: true });
    const jdk = entries
      .filter((e) => e.isDirectory() && e.name.toLowerCase().startsWith('jdk-'))
      .map((e) => path.join(programFilesJava, e.name))
      .sort()
      .reverse()[0];
    if (jdk) return jdk;
  } catch {
    // Ignore
  }
  return null;
}

async function detectAndroidSdk() {
  return findExistingDir([
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk'),
    path.join(process.env.USERPROFILE || '', 'Android', 'Sdk'),
    'C:\\Android\\Sdk',
  ]);
}

async function main() {
  const javaHome = await detectJavaHome();
  const androidSdk = await detectAndroidSdk();

  console.log(`Detected JAVA_HOME: ${javaHome || 'NOT FOUND'}`);
  console.log(`Detected ANDROID_HOME: ${androidSdk || 'NOT FOUND'}`);

  if (!javaHome) {
    console.error('\nMissing JDK 21+. Install JDK 21 and set JAVA_HOME before building the Android APK.');
    process.exit(1);
  }

  if (!androidSdk) {
    console.error(
      '\nAndroid SDK not found on this machine.\n' +
        'The Capacitor Android project at ./android is synced and ready.\n' +
        'To finish building the .apk:\n' +
        '  1. Install Android Studio (or Android SDK Command-line Tools + Platform 37 & Build-Tools).\n' +
        '  2. Set ANDROID_HOME (usually %LOCALAPPDATA%\\Android\\Sdk).\n' +
        '  3. Run: npm run android:apk   (or open ./android in Android Studio and choose Build > Build APK(s)).'
    );
    process.exit(1);
  }

  const localPropsPath = path.join(androidDir, 'local.properties');
  const escapedSdk = androidSdk.replace(/\\/g, '\\\\');
  await fs.writeFile(localPropsPath, `sdk.dir=${escapedSdk}\n`, 'utf8');

  const pkgRaw = await fs.readFile(path.join(rootDir, 'package.json'), 'utf8');
  const pkgVersion = JSON.parse(pkgRaw).version || '1.0.0';

  const gradlew = path.join(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  if (process.platform !== 'win32') {
    await fs.chmod(gradlew, 0o755);
  }
  const result =
    process.platform === 'win32'
      ? spawnSync('cmd.exe', ['/d', '/c', gradlew, 'assembleDebug'], {
          cwd: androidDir,
          stdio: 'inherit',
          env: {
            ...process.env,
            JAVA_HOME: javaHome,
            ANDROID_HOME: androidSdk,
            ANDROID_SDK_ROOT: androidSdk,
          },
        })
      : spawnSync(gradlew, ['assembleDebug'], {
          cwd: androidDir,
          stdio: 'inherit',
          env: {
            ...process.env,
            JAVA_HOME: javaHome,
            ANDROID_HOME: androidSdk,
            ANDROID_SDK_ROOT: androidSdk,
          },
        });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }

  const builtApk = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  const releaseDir = path.join(rootDir, 'release');
  await fs.mkdir(releaseDir, { recursive: true });
  const targetApk = path.join(releaseDir, `Atelier-Wall-${pkgVersion}-debug.apk`);
  await fs.copyFile(builtApk, targetApk);
  console.log(`\nAndroid APK built successfully: ${targetApk}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
