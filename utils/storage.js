/**
 * 本地存储工具
 * 统一 key 前缀，避免与宿主其它数据冲突
 */

const KEY_TABLE = 'bz_table_no'
const KEY_CART = 'bz_cart'
const KEY_PREF = 'bz_pref'
const KEY_ORDERS = 'bz_orders'
const KEY_USER = 'bz_user'
const KEY_SEED = 'bz_seed_attempted'

function get(key, def) {
  try {
    const v = uni.getStorageSync(key)
    return v === '' || v === null || v === undefined ? def : v
  } catch (e) {
    return def
  }
}

function set(key, val) {
  try {
    uni.setStorageSync(key, val)
  } catch (e) {
    console.warn('[storage] 写入失败', key, e)
  }
}

/* ---------- 桌号 ---------- */
export function getTableNo() {
  return get(KEY_TABLE, '')
}

export function setTableNo(no) {
  set(KEY_TABLE, no || '')
}

/* ---------- 购物车 ---------- */
export function loadCart() {
  return get(KEY_CART, { items: [], people: 2 })
}

export function saveCart(cart) {
  set(KEY_CART, {
    items: cart.items || [],
    people: cart.people || 2
  })
}

/* ---------- 口味偏好 ---------- */
export const DEFAULT_PREF = {
  avoid: [], // 忌口：['葱','香菜']
  crispy: '标准（有脆底）',
  spicy: '不要辣',
  remark: '' // 常用备注：少盐、多酱汁…
}

export function getPreference() {
  return Object.assign({}, DEFAULT_PREF, get(KEY_PREF, {}))
}

export function savePreference(pref) {
  set(KEY_PREF, pref)
}

/* ---------- 本地订单（mock 数据源用） ---------- */
export function loadOrders() {
  return get(KEY_ORDERS, [])
}

export function saveOrders(list) {
  set(KEY_ORDERS, list)
}

/* ---------- 云数据库自动初始化标记 ---------- */
// 只用于「云端菜单为空时自动灌一次数据」的防抖，避免每次进首页都调用 seed
export function isSeedAttempted() {
  return get(KEY_SEED, false) === true
}

export function markSeedAttempted() {
  set(KEY_SEED, true)
}

export function resetSeedAttempted() {
  try {
    uni.removeStorageSync(KEY_SEED)
  } catch (e) {}
}

/* ---------- 本地用户标识（mock 数据源用，非微信登录态） ---------- */
export function getLocalUserId() {
  let uid = get(KEY_USER, '')
  if (!uid) {
    uid = 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
    set(KEY_USER, uid)
  }
  return uid
}
