import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.selah.bible',
  appName: 'Selah',
  webDir: 'dist',
  backgroundColor: '#fbf8f2',
  android: { allowMixedContent: false },
  ios: { contentInset: 'never', backgroundColor: '#fbf8f2' },
  plugins: {
    StatusBar: { overlaysWebView: true, style: 'DEFAULT' },
  },
};
export default config;
