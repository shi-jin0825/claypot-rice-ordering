/**
 * 命令行编译入口（不依赖 HBuilderX GUI）
 * 用法：node build/run.mjs dev    → 产物 unpackage/dist/dev/mp-weixin（可调试）
 *       node build/run.mjs build  → 产物 unpackage/dist/build/mp-weixin（体积更小）
 */
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')
const mode = process.argv[2] === 'build' ? 'build' : 'dev'

const outDir = path.join(
  projectRoot,
  'unpackage',
  'dist',
  mode === 'build' ? 'build' : 'dev',
  'mp-weixin'
)

const env = {
  ...process.env,
  UNI_INPUT_DIR: projectRoot, // 源码就在项目根，不是 src
  UNI_OUTPUT_DIR: outDir,
  UNI_PLATFORM: 'mp-weixin',
  NODE_ENV: mode === 'build' ? 'production' : 'development'
}

const bin = path.join(__dirname, 'node_modules', '.bin', 'uni')
const args = mode === 'build' ? ['build', '-p', 'mp-weixin'] : ['-p', 'mp-weixin']

console.log(`[build] mode=${mode}`)
console.log(`[build] input=${projectRoot}`)
console.log(`[build] output=${outDir}`)

const child = spawn(bin, args, {
  cwd: __dirname,
  env,
  stdio: 'inherit',
  shell: process.platform === 'win32'
})

child.on('exit', (code) => {
  console.log(`[build] 退出码 ${code}`)
  process.exit(code === null ? 1 : code)
})
