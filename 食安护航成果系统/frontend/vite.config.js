import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { resolve } from 'path'

export default defineConfig(({ mode }) => ({
  plugins: [
    vue(),
    Components({
      dirs: [],
      directives: false,
      dts: false,
      // Keep the single global stylesheet so style order does not depend on the routes visited.
      resolvers: [ElementPlusResolver({ importStyle: false })]
    })
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api': {
        target: mode==='demo' ? 'http://127.0.0.1:17658' : 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
}))
