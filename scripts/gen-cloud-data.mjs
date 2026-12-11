/**
 * 生成云开发数据库导入文件（JSON Lines，每行一条记录）
 * 用法：node scripts/gen-cloud-data.mjs
 * 产物：cloud-data/dishes.jsonl / categories.jsonl / store.jsonl
 *
 * 注意：微信云开发「导入」只吃两种格式——JSON（每行一个完整 JSON 对象，非数组）和 CSV。
 *       直接丢一个 JSON 数组进去会报解析错误，这是最高频的导入失败原因。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

// 动态 import ESM 数据源
const { dishes, categories, store } = await import(path.join(root, 'mock/data.js').replace(/\\/g, '/').replace(/^([A-Za-z]):/, 'file:///$1:'))

const outDir = path.join(root, 'cloud-data')
fs.mkdirSync(outDir, { recursive: true })

/* ---- 分类：补 sort 字段（云函数按 sort 排序，前端顺序才稳定）---- */
const catLines = categories.map((c, i) =>
  JSON.stringify({
    _id: c.id,
    name: c.name,
    icon: c.icon,
    sort: (i + 1) * 10
  })
)

/* ---- 菜品：_id 用菜品 id，保证云函数与前端 dishId 完全一致 ---- */
const dishLines = dishes.map((d) =>
  JSON.stringify({
    _id: d.id,
    name: d.name,
    short: d.short,
    categoryId: d.categoryId,
    role: d.role,
    price: d.price,
    originPrice: d.originPrice || 0,
    desc: d.desc,
    tags: d.tags || [],
    sales: d.sales || 0,
    hot: d.hot || 0,
    spicyLevel: d.spicyLevel || 0,
    contains: d.contains || [],
    specs: d.specs || [],
    onSale: d.onSale !== false
  })
)

/* ---- 门店：单条文档 ---- */
const storeLines = [
  JSON.stringify({
    _id: 'store_main',
    name: store.name,
    address: store.address,
    phone: store.phone,
    businessHours: store.businessHours,
    wifi: store.wifi,
    tables: store.tables,
    notice: store.notice
  })
]

// seed 云函数要随包上传数据，与 cloud-data 保持同一份，避免两处不一致
const seedDir = path.join(root, 'cloudfunctions', 'seed', 'data')
fs.mkdirSync(seedDir, { recursive: true })

const write = (name, lines) => {
  const body = lines.join('\n') + '\n'
  fs.writeFileSync(path.join(outDir, name), body, 'utf8')
  fs.writeFileSync(path.join(seedDir, name), body, 'utf8')
  console.log(`✓ ${name}  ${lines.length} 条  (cloud-data + cloudfunctions/seed/data)`)
}

write('categories.jsonl', catLines)
write('dishes.jsonl', dishLines)
write('store.jsonl', storeLines)

console.log('\n两种灌数据方式（任选其一）：')
console.log('  A. 控制台导入：集合建好后，逐个导入 cloud-data/*.jsonl（不要勾「重新生成 _id」）')
console.log('  B. 云函数灌库：部署 seed 后调用 {"action":"init"}，自动建集合 + 导入，可重复执行')
