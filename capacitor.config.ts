import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.riseup.smartalarm',
  appName: 'RiseUp — Smart Alarm',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    // Custom native alarm bridge
  },
};

export default config;
