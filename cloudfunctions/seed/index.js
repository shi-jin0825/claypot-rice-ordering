/**
 * 云函数：seed（数据初始化，只在首次部署后调用一次，可重复调用）
 * ------------------------------------------------------------------
 * 作用：把「建集合 + 导数据」这两步控制台手工活，变成一次函数调用。
 *
 * 用法（任选其一）：
 *   1) 微信开发者工具 → 云函数 seed → 云端测试，event 传 {"action":"init"}
 *   2) 小程序内（开发环境）调用 api.initCloudData()
 *   3) tcb / cli 触发
 *
 * 支持 action：
 *   init   —— 建集合 + 导入 categories / dishes / store（已有数据默认跳过）
 *             force=true 时先清空这三个集合再导入（orders 永不清空）
 *   status —— 只查各集合现有条数，用于验收
 *
 * 幂等性：反复执行不会产生重复数据；_id 用业务 id（d101 / c1 / store_main），
 *        与前端 dishId 完全一致，避免出现前端拿不到 id 的问题。
 */
const cloud = require('wx-server-sdk')
const fs = require('fs')
const path = require('path')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

// 业务集合（orders 只建不灌，避免误删用户订单）
const DATA_COLLECTIONS = ['categories', 'dishes', 'store']
const ALL_COLLECTIONS = ['categories', 'dishes', 'store', 'orders']

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** 读取云函数同目录下的 data/*.jsonl（每行一条 JSON） */
function readJsonl(name) {
  const p = path.join(__dirname, 'data', name + '.jsonl')
  const txt = fs.readFileSync(p, 'utf8')
  return txt
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l))
}

/** 建集合；已存在时静默通过 */
async function ensureCollection(name) {
  try {
    await db.createCollection(name)
    return 'created'
  } catch (e) {
    const msg = (e && (e.errMsg || e.message)) || String(e)
    // -501001 / already exists 都视为已存在
    if (/exist|已存在|-501001/i.test(msg)) return 'exists'
    return 'error:' + msg
  }
}

/** 集合计数；集合不存在返回 -1 */
async function countOf(name) {
  try {
    const r = await db.collection(name).count()
    return r.total
  } catch (e) {
    return -1
  }
}

/** 清空集合（仅管理端可批量删除） */
async function clearCollection(name) {
  const _ = db.command
  let removed = 0
  // 分批删，避免单次删除上限
  for (let i = 0; i < 20; i++) {
    const r = await db
      .collection(name)
      .where({ _id: _.exists(true) })
      .remove()
    const n = (r.stats && r.stats.removed) || 0
    removed += n
    if (n === 0) break
  }
  return removed
}

/** 逐条插入，返回成功/失败明细 */
async function insertAll(name, docs) {
  let ok = 0
  const fail = []
  for (const d of docs) {
    let written = false
    for (let attempt = 0; attempt < 3 && !written; attempt++) {
      try {
        await db.collection(name).add({ data: d })
        written = true
        ok++
      } catch (e) {
        const msg = (e && (e.errMsg || e.message)) || String(e)
        // 集合刚建好时偶发 not exists，等一拍重试
        if (/not exist|-502005|DATABASE_COLLECTION_NOT_EXIST/i.test(msg)) {
          await sleep(300)
          continue
        }
        fail.push({ _id: d._id, msg: msg })
        written = true
      }
    }
    if (!written) fail.push({ _id: d._id, msg: '重试 3 次仍失败' })
  }
  return { ok, fail }
}

exports.main = async (event) => {
  const action = (event && event.action) || 'status'
  const force = !!(event && event.force)
  const log = []
  const result = { success: true, action, force, collections: {}, log }

  try {
    /* ---------------- status ---------------- */
    if (action === 'status') {
      for (const name of ALL_COLLECTIONS) {
        result.collections[name] = await countOf(name)
      }
      result.success = Object.values(result.collections).every((n) => n >= 0)
      if (!result.success) result.message = '存在未创建的集合，执行 {"action":"init"} 即可'
      return result
    }

    if (action !== 'init') {
      return { success: false, message: '未知 action：' + action }
    }

    /* ---------------- init：建集合 ---------------- */
    for (const name of ALL_COLLECTIONS) {
      const st = await ensureCollection(name)
      log.push(`集合 ${name}: ${st}`)
    }

    /* ---------------- init：导数据 ---------------- */
    for (const name of DATA_COLLECTIONS) {
      const docs = readJsonl(name)
      const before = await countOf(name)

      if (before > 0 && !force) {
        result.collections[name] = { skipped: true, existing: before, source: docs.length }
        log.push(`${name} 已有 ${before} 条，跳过导入（要覆盖请传 force=true）`)
        continue
      }

      if (force && before > 0) {
        const removed = await clearCollection(name)
        log.push(`${name} force 清空 ${removed} 条`)
      }

      const r = await insertAll(name, docs)
      result.collections[name] = { inserted: r.ok, failed: r.fail.length }
      log.push(`${name} 导入 ${r.ok}/${docs.length}`)
      if (r.fail.length) {
        result.success = false
        result.collections[name].failSample = r.fail.slice(0, 5)
      }
    }

    /* ---------------- 收尾：回读条数 ---------------- */
    for (const name of ALL_COLLECTIONS) {
      const n = await countOf(name)
      log.push(`${name} 当前 ${n < 0 ? '不存在' : n + ' 条'}`)
    }

    return result
  } catch (e) {
    console.error('[seed] error', e)
    return {
      success: false,
      message: (e && (e.errMsg || e.message)) || '初始化失败',
      log
    }
  }
}
