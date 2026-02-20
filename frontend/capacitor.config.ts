import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.Trustfun.app',
  appName: 'Trustfun',
  webDir: 'out',
  server: {
    url: 'https://Trustfun.xyz',
    cleartext: true
  },
  android: {
    overrideUserAgent: "Mozilla/5.0 (Linux; Android 10; Mobile; rv:88.0) Gecko/88.0 Firefox/88.0"
  }
};

export default config;
