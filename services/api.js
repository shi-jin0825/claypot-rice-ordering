/**
 * 业务 API 统一出口
 * ------------------------------------------------------------------
 * 页面只 import 这里的方法，不直接碰 mock / 云函数。
 * DATA_SOURCE='mock'  → 走本地数据（零配置可跑）
 * DATA_SOURCE='cloud' → 走云函数（menu / order）
 * ------------------------------------------------------------------
 * 🔐 价格安全：createOrder 内部一律按菜品库重算单价与总价，
 *    绝不信任前端传来的金额（真机/恶意请求都改不动价格）。云函数里同样再算一次。
 */
import { DATA_SOURCE, CLOUD_ENV, AUTO_SEED_EMPTY_DB } from './config'
import { categories, dishes, store } from '../mock/data'
import {
  loadOrders,
  saveOrders,
  getLocalUserId,
  isSeedAttempted,
  markSeedAttempted
} from '../utils/storage'
import { dateStamp } from '../utils/format'

/* ---------- 订单状态机 ---------- */
export const ORDER_STATUS = {
  pending: { text: '已下单', desc: '后厨已接单，正在备料', color: '#c4552a' },
  cooking: { text: '煲制中', desc: '瓦煲上灶，约 18 分钟', color: '#e0a94f' },
  served: { text: '已上桌', desc: '趁热吃，锅巴最脆', color: '#5b8c51' },
  finished: { text: '已完成', desc: '辛苦了，欢迎下次光临', color: '#8c7a6b' },
  cancelled: { text: '已取消', desc: '订单已取消', color: '#b3a396' }
}

export function statusOf(status) {
  return ORDER_STATUS[status] || ORDER_STATUS.pending
}

/* ---------- 工具 ---------- */
function delay(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms || 240)
  })
}

/** 云端菜单是否为空（用来判断要不要自动灌数据） */
function isEmptyMenu(data) {
  if (!data) return true
  const d = data.dishes || []
  const c = data.categories || []
  return d.length === 0 || c.length === 0
}

function dishIndex() {
  const map = {}
  dishes.forEach(function (d) {
    map[d.id] = d
  })
  return map
}

/**
 * 按菜品库重算单行价格
 * @param {Object} d 菜品
 * @param {Array} options 已选规格 [{key,label,delta}]
 */
function calcUnitPrice(d, options) {
  const opt = Array.isArray(options) ? options : []
  return opt.reduce(function (s, o) {
    return s + (Number(o && o.delta) || 0)
  }, Number(d.price) || 0)
}

/* ----------
 * 云端文档字段归一化
 * 云数据库返回的是 _id，页面用的一直是 id；不统一会让菜单/订单在切云后「有数据但点不动」
 * ---------- */
function normDish(d) {
  if (!d) return d
  return Object.assign({}, d, { id: d._id || d.id })
}

function normOrder(o) {
  if (!o) return o
  return Object.assign({}, o, { id: o._id || o.id })
}

/* ---------- 云函数调用 ---------- */
let cloudInited = false

function ensureCloud() {
  if (cloudInited) return true
  // #ifdef MP-WEIXIN
  if (typeof wx !== 'undefined' && wx.cloud) {
    wx.cloud.init({
      env: CLOUD_ENV || undefined,
      traceUser: true
    })
    cloudInited = true
    return true
  }
  // #endif
  console.warn('[api] 当前环境不支持云开发，请把 services/config.js 的 DATA_SOURCE 改回 mock')
  return false
}

function callCloud(name, data) {
  return new Promise(function (resolve, reject) {
    if (!ensureCloud()) {
      reject(new Error('云开发未初始化'))
      return
    }
    // #ifdef MP-WEIXIN
    wx.cloud.callFunction({
      name: name,
      data: data || {},
      success: function (res) {
        const r = res.result || {}
        if (r.success === false) reject(new Error(r.message || '云函数返回失败'))
        else resolve(r.data)
      },
      fail: function (err) {
        reject(err)
      }
    })
    // #endif
  })
}

/** 原样返回云函数 result（不解包 data），用于运维类函数 */
function callCloudRaw(name, data) {
  return new Promise(function (resolve, reject) {
    if (!ensureCloud()) {
      reject(new Error('云开发未初始化'))
      return
    }
    // #ifdef MP-WEIXIN
    wx.cloud.callFunction({
      name: name,
      data: data || {},
      success: function (res) {
        resolve(res.result)
      },
      fail: function (err) {
        reject(err)
      }
    })
    // #endif
  })
}

/* ================================================================
 * 运维：数据初始化（只在开发/首次部署时用）
 * ================================================================ */

/**
 * 建集合 + 导入菜单数据（幂等，重复调用不会重复插入）
 * @param {Boolean} force true 时清空 categories/dishes/store 再导入（orders 不动）
 */
export async function initCloudData(force) {
  return await callCloudRaw('seed', { action: 'init', force: !!force })
}

/** 查各集合条数，用于验收 */
export async function cloudDataStatus() {
  return await callCloudRaw('seed', { action: 'status' })
}

/* ================================================================
 * 菜单
 * ================================================================ */
export async function getMenu() {
  if (DATA_SOURCE === 'cloud') {
    let data = await callCloud('menu', { action: 'list' })

    // 刚切云时数据库是空的：自动调 seed 灌一次数据（幂等，且只尝试一次）
    if (AUTO_SEED_EMPTY_DB && isEmptyMenu(data) && !isSeedAttempted()) {
      markSeedAttempted()
      try {
        const r = await callCloudRaw('seed', { action: 'init' })
        if (r && r.success) {
          console.log('[api] 云数据库已自动初始化', r.collections)
          data = await callCloud('menu', { action: 'list' })
        } else {
          console.warn('[api] 自动初始化未完成：', r && r.message, r && r.log)
        }
      } catch (e) {
        // seed 没部署时会走到这里，不影响 mock 数据与页面渲染
        console.warn('[api] 自动初始化失败（seed 云函数是否已部署？）', e)
      }
    }

    return {
      // 分类 doc 的 _id 也要映射成 id，否则菜品分组匹配不上（categoryId vs id）
      categories: (data.categories || []).map(function (c) {
        return Object.assign({}, c, { id: c._id || c.id })
      }),
      // 云数据库文档的 _id 统一映射成 id，页面无需关心数据源
      dishes: (data.dishes || []).map(normDish),
      store: data.store || store
    }
  }

  await delay(200)
  return { categories: categories, dishes: dishes, store: store }
}

/* ================================================================
 * 下单
 * @param {Object} payload
 *   { tableNo, people, items: [{dishId, qty, options, remark}], remark, prefSnapshot }
 * ================================================================ */
export async function createOrder(payload) {
  const p = payload || {}

  if (DATA_SOURCE === 'cloud') {
    return normOrder(
      await callCloud('order', {
        action: 'create',
        tableNo: p.tableNo,
        people: p.people,
        items: p.items,
        remark: p.remark || '',
        prefSnapshot: p.prefSnapshot || null
      })
    )
  }

  await delay(360)

  const map = dishIndex()
  const items = (p.items || []).map(function (it) {
    const d = map[it.dishId]
    if (!d) throw new Error('菜品已下架：' + it.dishId)
    if (d.onSale === false) throw new Error('「' + d.name + '」已售罄')
    const qty = Math.max(1, Number(it.qty) || 1)
    const options = Array.isArray(it.options) ? it.options : []
    return {
      dishId: d.id,
      name: d.name,
      role: d.role,
      optionText: options
        .map(function (o) {
          return o.label
        })
        .join(' / '),
      options: options,
      remark: it.remark || '',
      unitPrice: calcUnitPrice(d, options),
      qty: qty
    }
  })

  if (!items.length) throw new Error('请先选择菜品')
  if (!p.tableNo) throw new Error('请先选择桌号')

  const amount = items.reduce(function (s, it) {
    return s + it.unitPrice * it.qty
  }, 0)

  const now = Date.now()
  const seq = String(loadOrders().length + 1).padStart(3, '0')
  const order = {
    id: 'o_' + now,
    orderNo: 'BZ' + dateStamp(now) + seq,
    tableNo: p.tableNo,
    people: p.people || 2,
    items: items,
    amount: amount,
    remark: p.remark || '',
    prefSnapshot: p.prefSnapshot || null,
    status: 'pending',
    urgeCount: 0,
    createdAt: now,
    updatedAt: now
  }

  const list = loadOrders()
  list.unshift(order)
  saveOrders(list)

  return order
}

/* ================================================================
 * 订单列表
 * ================================================================ */
export async function getOrders() {
  if (DATA_SOURCE === 'cloud') {
    const list = await callCloud('order', { action: 'list' })
    return (list || []).map(normOrder)
  }
  await delay(180)
  return loadOrders()
}

/* ================================================================
 * 订单详情
 * ================================================================ */
export async function getOrder(id) {
  if (DATA_SOURCE === 'cloud') {
    return normOrder(await callCloud('order', { action: 'detail', id: id }))
  }
  await delay(160)
  const found = loadOrders().filter(function (o) {
    return o.id === id
  })[0]
  return found || null
}

/* ================================================================
 * 加菜（并到原订单，堂食常见操作）
 * ================================================================ */
export async function appendOrderItems(id, items) {
  if (DATA_SOURCE === 'cloud') {
    return normOrder(await callCloud('order', { action: 'append', id: id, items: items }))
  }
  await delay(280)
  const list = loadOrders()
  const idx = list.findIndex(function (o) {
    return o.id === id
  })
  if (idx < 0) throw new Error('订单不存在')

  const map = dishIndex()
  const order = list[idx]
  ;(items || []).forEach(function (it) {
    const d = map[it.dishId]
    if (!d || d.onSale === false) return
    const options = Array.isArray(it.options) ? it.options : []
    order.items.push({
      dishId: d.id,
      name: d.name,
      role: d.role,
      optionText: options
        .map(function (o) {
          return o.label
        })
        .join(' / '),
      options: options,
      remark: it.remark || '',
      unitPrice: calcUnitPrice(d, options),
      qty: Math.max(1, Number(it.qty) || 1)
    })
  })
  order.amount = order.items.reduce(function (s, it) {
    return s + it.unitPrice * it.qty
  }, 0)
  order.updatedAt = Date.now()
  list[idx] = order
  saveOrders(list)
  return order
}

/* ================================================================
 * 催单
 * ================================================================ */
export async function urgeOrder(id) {
  if (DATA_SOURCE === 'cloud') {
    return normOrder(await callCloud('order', { action: 'urge', id: id }))
  }
  await delay(200)
  const list = loadOrders()
  const idx = list.findIndex(function (o) {
    return o.id === id
  })
  if (idx < 0) throw new Error('订单不存在')
  const o = list[idx]
  o.urgeCount = (o.urgeCount || 0) + 1
  o.updatedAt = Date.now()
  list[idx] = o
  saveOrders(list)
  return o
}

/* ================================================================
 * 演示用：手动推进订单状态（仅 mock 数据源可用）
 * 真实项目里状态由后厨系统/后台改，不允许前端推进
 * ================================================================ */
export async function advanceOrderStatus(id) {
  if (DATA_SOURCE === 'cloud') {
    throw new Error('云环境下状态由后台系统推进')
  }
  await delay(160)
  const flow = ['pending', 'cooking', 'served', 'finished']
  const list = loadOrders()
  const idx = list.findIndex(function (o) {
    return o.id === id
  })
  if (idx < 0) throw new Error('订单不存在')
  const o = list[idx]
  const cur = flow.indexOf(o.status)
  o.status = flow[Math.min(cur + 1, flow.length - 1)]
  o.updatedAt = Date.now()
  list[idx] = o
  saveOrders(list)
  return o
}

/* ================================================================
 * 门店信息
 * ================================================================ */
export async function getStore() {
  if (DATA_SOURCE === 'cloud') {
    const data = await callCloud('menu', { action: 'store' })
    return data || store
  }
  await delay(120)
  return store
}

export { getLocalUserId }
