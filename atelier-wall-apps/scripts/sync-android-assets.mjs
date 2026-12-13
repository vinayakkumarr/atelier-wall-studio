import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const androidDir = path.join(rootDir, 'android');
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
const sourceIconsDir = path.join(rootDir, 'build', 'android-icons');
const sourceSplashDir = path.join(rootDir, 'build', 'android-splash');

async function exists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function copyAssetFolders(srcRoot) {
  if (!(await exists(srcRoot))) return;
  const folders = await fs.readdir(srcRoot);
  for (const folder of folders) {
    const srcFolder = path.join(srcRoot, folder);
    const dstFolder = path.join(resDir, folder);
    await fs.mkdir(dstFolder, { recursive: true });
    const files = await fs.readdir(srcFolder);
    for (const file of files) {
      await fs.copyFile(path.join(srcFolder, file), path.join(dstFolder, file));
    }
  }
}

async function syncAdaptiveBackgroundColor() {
  const bgPath = path.join(resDir, 'values', 'ic_launcher_background.xml');
  await fs.mkdir(path.dirname(bgPath), { recursive: true });
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0B0C0F</color>
</resources>
`;
  await fs.writeFile(bgPath, xml, 'utf8');
}

async function syncFileProviderPaths() {
  const filePathsXml = path.join(resDir, 'xml', 'file_paths.xml');
  await fs.mkdir(path.dirname(filePathsXml), { recursive: true });
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <external-path name="my_images" path="." />
    <external-files-path name="my_external_files" path="." />
    <files-path name="my_files" path="." />
    <cache-path name="my_cache_images" path="." />
</paths>
`;
  await fs.writeFile(filePathsXml, xml, 'utf8');
}

async function ensureLegacyStoragePermissions() {
  const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
  if (!(await exists(manifestPath))) return;

  let manifest = await fs.readFile(manifestPath, 'utf8');
  const legacyWritePerm =
    '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />';
  const legacyReadPerm =
    '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />';

  if (!manifest.includes('android.permission.WRITE_EXTERNAL_STORAGE')) {
    manifest = manifest.replace(
      '    <uses-permission android:name="android.permission.INTERNET" />',
      `    <uses-permission android:name="android.permission.INTERNET" />\n    ${legacyReadPerm}\n    ${legacyWritePerm}`
    );
    await fs.writeFile(manifestPath, manifest, 'utf8');
  }
}

async function main() {
  if (!(await exists(androidDir))) {
    console.log('No android/ directory found yet. Run "npx cap add android" first.');
    return;
  }

  await copyAssetFolders(sourceIconsDir);
  await copyAssetFolders(sourceSplashDir);
  await syncAdaptiveBackgroundColor();
  await syncFileProviderPaths();
  await ensureLegacyStoragePermissions();
  console.log('Synced Atelier Wall Android icons, splash screens, FileProvider paths, and permissions.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
