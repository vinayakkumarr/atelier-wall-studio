import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { DesktopFileFilter } from '../types/global';

export interface NativeSaveOptions {
  filename: string;
  mimeType: string;
  dialogTitle?: string;
  filters?: DesktopFileFilter[];
  textContent?: string;
  blob?: Blob;
}

export interface NativeSaveResult {
  saved: boolean;
  cancelled: boolean;
  location?: string;
  method: 'electron' | 'android' | 'browser';
}

function sanitizeFilename(name: string): string {
  let cleaned = '';
  for (const ch of name) {
    const code = ch.charCodeAt(0);
    cleaned += code < 32 || '<>:"/\\|?*'.includes(ch) ? '-' : ch;
  }
  return cleaned.trim() || 'atelier-export';
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  return uint8ArrayToBase64(new Uint8Array(buffer));
}

function textToBase64(text: string): string {
  return uint8ArrayToBase64(new TextEncoder().encode(text));
}

function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function addUniqueSuffix(filename: string): string {
  const dot = filename.lastIndexOf('.');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(11, 19);
  if (dot <= 0) return `${filename}-${stamp}`;
  return `${filename.slice(0, dot)}-${stamp}${filename.slice(dot)}`;
}

async function writeAndroidDocumentCopy(filename: string, base64Data: string): Promise<string | null> {
  try {
    const perms = await Filesystem.checkPermissions();
    if (perms.publicStorage !== 'granted') {
      await Filesystem.requestPermissions().catch(() => null);
    }
  } catch {
    // Android 10+ scoped storage does not require legacy storage permission for app-owned Documents
  }

  const relativePath = `Atelier Wall/${filename}`;
  try {
    await Filesystem.writeFile({
      path: relativePath,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });
    return `Documents/${relativePath}`;
  } catch {
    const uniquePath = `Atelier Wall/${addUniqueSuffix(filename)}`;
    try {
      await Filesystem.writeFile({
        path: uniquePath,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });
      return `Documents/${uniquePath}`;
    } catch {
      return null;
    }
  }
}

export async function saveExportFile(options: NativeSaveOptions): Promise<NativeSaveResult> {
  const safeName = sanitizeFilename(options.filename);

  // 1. Electron (Windows / Desktop native save dialog)
  if (window.atelierDesktop?.isElectron) {
    let encoding: 'utf8' | 'base64' = 'utf8';
    let data = options.textContent ?? '';

    if (options.blob) {
      encoding = 'base64';
      data = await blobToBase64(options.blob);
    }

    const res = await window.atelierDesktop.saveFile({
      defaultFileName: safeName,
      title: options.dialogTitle || `Save ${safeName}`,
      mimeType: options.mimeType,
      encoding,
      data,
      filters: options.filters,
    });

    if (res.cancelled) {
      return { saved: false, cancelled: true, method: 'electron' };
    }
    if (!res.saved) {
      throw new Error(res.error || 'Native save failed');
    }

    return {
      saved: true,
      cancelled: false,
      location: res.filePath,
      method: 'electron',
    };
  }

  // 2. Capacitor Native (Android Documents + native Share/Save sheet)
  if (Capacitor.isNativePlatform()) {
    const base64Data = options.blob
      ? await blobToBase64(options.blob)
      : textToBase64(options.textContent ?? '');

    const cachePath = `exports/${safeName}`;
    await Filesystem.writeFile({
      path: cachePath,
      data: base64Data,
      directory: Directory.Cache,
      recursive: true,
    });

    const [docsLocation, uriResult] = await Promise.all([
      writeAndroidDocumentCopy(safeName, base64Data),
      Filesystem.getUri({
        path: cachePath,
        directory: Directory.Cache,
      }),
    ]);

    let shared = false;
    let shareCancelled = false;
    try {
      await Share.share({
        title: safeName,
        text: `Atelier Wall export: ${safeName}`,
        files: [uriResult.uri],
        dialogTitle: options.dialogTitle || `Save or Share ${safeName}`,
      });
      shared = true;
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('cancel') || msg.includes('dismiss')) {
        shareCancelled = true;
      } else if (!docsLocation) {
        throw err;
      }
    }

    if (docsLocation) {
      return {
        saved: true,
        cancelled: false,
        location: docsLocation,
        method: 'android',
      };
    }

    if (shared) {
      return {
        saved: true,
        cancelled: false,
        location: safeName,
        method: 'android',
      };
    }

    return {
      saved: false,
      cancelled: shareCancelled,
      method: 'android',
    };
  }

  // 3. Browser fallback
  const blob =
    options.blob ?? new Blob([options.textContent ?? ''], { type: options.mimeType });
  triggerBrowserDownload(blob, safeName);
  return {
    saved: true,
    cancelled: false,
    location: safeName,
    method: 'browser',
  };
}

export async function saveImageAsset(uri: string, baseTitle: string): Promise<NativeSaveResult> {
  const cleanTitle =
    baseTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'specimen';

  let mimeType = 'image/png';
  let ext = 'png';
  let blob: Blob;

  const dataMatch = uri.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (dataMatch) {
    mimeType = dataMatch[1].toLowerCase();
    ext = mimeType.includes('jpeg') || mimeType.includes('jpg')
      ? 'jpg'
      : mimeType.includes('webp')
      ? 'webp'
      : mimeType.includes('svg')
      ? 'svg'
      : 'png';

    const binary = atob(dataMatch[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    blob = new Blob([bytes], { type: mimeType });
  } else {
    const resp = await fetch(uri);
    if (!resp.ok) {
      throw new Error('Could not fetch image for export');
    }
    blob = await resp.blob();
    if (blob.type) {
      mimeType = blob.type;
      if (mimeType.includes('jpeg') || mimeType.includes('jpg')) ext = 'jpg';
      else if (mimeType.includes('webp')) ext = 'webp';
      else if (mimeType.includes('svg')) ext = 'svg';
    }
  }

  return saveExportFile({
    filename: `${cleanTitle}.${ext}`,
    mimeType,
    blob,
    dialogTitle: 'Save Specimen Image',
    filters: [{ name: 'Image Files', extensions: [ext, 'png', 'jpg', 'webp', 'svg'] }],
  });
}

export function formatSavedToastLabel(result: NativeSaveResult, defaultLabel: string): string {
  if (!result.location) return defaultLabel;
  if (result.method === 'electron') {
    const parts = result.location.split(/[\\/]/);
    const fileName = parts[parts.length - 1] || defaultLabel;
    return `${defaultLabel}: ${fileName}`;
  }
  if (result.method === 'android') {
    return `${defaultLabel} (${result.location})`;
  }
  return defaultLabel;
}
