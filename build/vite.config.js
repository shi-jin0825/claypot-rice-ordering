import { defineConfig } from 'vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import uni from '@dcloudio/vite-plugin-uni'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// 源码根目录（HBuilderX 标准结构：pages.json / manifest.json / App.vue 都在根）
const inputDir = process.env.UNI_INPUT_DIR || path.resolve(__dirname, '..')
const root = inputDir.replace(/\\/g, '/')

export default defineConfig({
  plugins: [uni()],
  resolve: {
    // 项目源码里用的是 @/services/api 这种写法，而源码不在 src 下，
    // 所以显式把 @/ 指向项目根，避免插件默认的 src 假设导致解析失败
    alias: [{ find: /^@\//, replacement: root + '/' }]
  }
})
