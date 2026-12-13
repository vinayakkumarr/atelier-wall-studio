export interface DesktopFileFilter {
  name: string;
  extensions: string[];
}

export interface DesktopSaveFilePayload {
  defaultFileName: string;
  title?: string;
  mimeType?: string;
  encoding: 'utf8' | 'base64';
  data: string;
  filters?: DesktopFileFilter[];
}

export interface DesktopSaveFileResult {
  saved: boolean;
  cancelled: boolean;
  filePath?: string;
  error?: string;
}

export interface AtelierDesktopBridge {
  isElectron: boolean;
  platform: string;
  saveFile: (payload: DesktopSaveFilePayload) => Promise<DesktopSaveFileResult>;
}

declare global {
  interface Window {
    atelierDesktop?: AtelierDesktopBridge;
  }
}
