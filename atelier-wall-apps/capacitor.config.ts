import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.atelierwall.studio',
  appName: 'Atelier Wall',
  webDir: 'dist',
  android: {
    backgroundColor: '#0b0c0f',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
