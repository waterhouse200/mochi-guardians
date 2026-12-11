import type { CapacitorConfig } from '@capacitor/cli';

// Phone wrapper (BRIEF §12 phase 2). The web build in dist/ is what ships inside the app.
const config: CapacitorConfig = {
  appId: 'com.mochiguardians',
  appName: 'Mochi Guardians',
  webDir: 'dist',
  backgroundColor: '#1b1a22',
  ios: { contentInset: 'never' },
};

export default config;
