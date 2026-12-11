/**
 * 把 cloudfunctions/ 同步到 HBuilderX 的编译产物目录
 * ------------------------------------------------------------------
 * 为什么需要这一步：
 * uni-app 编译到 mp-weixin 时，只把页面/组件/JS 打进 unpackage/dist/…/mp-weixin，
 * 根目录的 cloudfunctions/ 不会被复制。而微信开发者工具只能在「项目目录内」上传云函数，
 * 所以每次重新编译后要同步一次（或在开发者工具里把云函数目录指向产物内的 cloudfunctions）。
 * ------------------------------------------------------------------
 * 用法：node scripts/sync-cloud.mjs
 * 前提：先在 HBuilderX 执行一次「运行到小程序模拟器 → 微信开发者工具」，生成 unpackage/dist
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const srcDir = path.join(root, 'cloudfunctions')

const targets = [
  path.join(root, 'unpackage/dist/dev/mp-weixin'),
  path.join(root, 'unpackage/dist/build/mp-weixin')
].filter((p) => fs.existsSync(p))

if (!targets.length) {
  console.error('✗ 没找到编译产物目录（unpackage/dist/dev/mp-weixin）')
  console.error('  请先在 HBuilderX 里执行一次「运行到小程序模拟器 → 微信开发者工具」，再回来跑本脚本')
  process.exit(1)
}

if (!fs.existsSync(srcDir)) {
  console.error('✗ 找不到 cloudfunctions/ 目录')
  process.exit(1)
}

/** 递归复制，跳过 node_modules */
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.DS_Store') continue
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) copyDir(s, d)
    else fs.copyFileSync(s, d)
  }
}

/** 给产物目录的 project.config.json 补 cloudfunctionRoot */
function patchProjectConfig(dir) {
  const file = path.join(dir, 'project.config.json')
  if (!fs.existsSync(file)) {
    console.warn(`! ${path.relative(root, dir)}/project.config.json 不存在，跳过（开发者工具会自动生成）`)
    return
  }
  let json
  try {
    json = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (e) {
    console.warn('! project.config.json 解析失败，跳过修改：', e.message)
    return
  }
  if (json.cloudfunctionRoot === 'cloudfunctions/') {
    console.log('· cloudfunctionRoot 已存在，无需修改')
    return
  }
  json.cloudfunctionRoot = 'cloudfunctions/'
  fs.writeFileSync(file, JSON.stringify(json, null, 2), 'utf8')
  console.log('✓ 已写入 project.config.json → cloudfunctionRoot: cloudfunctions/')
}

for (const t of targets) {
  const dest = path.join(t, 'cloudfunctions')
  copyDir(srcDir, dest)
  console.log(`✓ 已同步云函数 → ${path.relative(root, dest)}`)
  patchProjectConfig(t)
}

console.log('\n下一步（任选其一）：')
console.log('  A. 命令行部署：cli cloud functions deploy --project <产物目录> --env <环境ID> --names menu,order,seed')
console.log('  B. GUI：开发者工具里右键 menu / order / seed → 上传并部署（云端安装依赖）')
