# Atelier · Wall — Desktop & Android Wrappers

Native packaging shells for Windows Desktop (Electron) and Android (Capacitor), built from the sibling [`../atelier-wall/`](../atelier-wall/) web workspace without duplicating application source code.

## Structure

```text
atelier-wall-apps/
├── android/                # Capacitor Android Gradle project (com.atelierwall.studio)
├── build/                  # App icon source SVGs (icon.svg, icon-foreground.svg)
├── electron/               # Context-isolated Electron main.cjs & preload.cjs
├── scripts/                # Web dist sync, icon generator, Electron dev runner, APK builder
├── capacitor.config.ts
└── electron-builder.yml
```

## Prerequisites

- **Web & Windows Installers:** Node.js `20+`, `npm`, and installed dependencies in both `../atelier-wall` and this directory.
- **Android `.apk` Builds:** Java JDK `21+` (`JAVA_HOME`) and Android Studio / Android SDK Platform `37` (`ANDROID_HOME`).

## Setup & Commands

```bash
# Install web + native wrapper dependencies once
cd ../atelier-wall && npm install
cd ../atelier-wall-apps && npm install
```

### Windows Desktop (Electron)

```bash
npm run electron:dev      # Launch Vite from ../atelier-wall alongside Electron
npm run electron:preview  # Build ../atelier-wall, stage dist/, and launch Electron
npm run electron:build    # Package NSIS setup & portable .exe into ./release/
```

Outputs in `release/`:
- `Atelier-Wall-Setup-1.0.0.exe`
- `Atelier-Wall-Portable-1.0.0.exe`

### Android (Capacitor)

```bash
npm run android:sync      # Build ../atelier-wall, generate icons/splashes, sync ./android
npm run android:open      # Open ./android in Android Studio
npm run android:apk       # Sync and build release/Atelier-Wall-1.0.0-debug.apk
```
