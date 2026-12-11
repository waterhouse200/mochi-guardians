import type { CapacitorConfig } from '@capacitor/cli';

// Phone wrapper (BRIEF §12 phase 2). The web build in dist/ is what ships inside the app.
const config: CapacitorConfig = {
  appId: 'com.mochiguardians',
  appName: 'Mochi',
  webDir: 'dist',
  backgroundColor: '#1b1a22',
  ios: { contentInset: 'never' },
  // Emulator test builds only (MOCHI_EMU=1, see npm run android:sync:emu): the local Firebase emulator speaks
  // plain http, which Android blocks by default. Normal builds keep https-only.
  ...(process.env.MOCHI_EMU === '1' ? { server: { cleartext: true }, android: { allowMixedContent: true } } : {}),
};

export default config;
