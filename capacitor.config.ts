import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.todo.app',
  appName: 'TODO',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config
