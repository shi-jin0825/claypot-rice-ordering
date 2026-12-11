/**
 * 购物车（轻量响应式单例，Vue3 reactive）
 * ------------------------------------------------------------------
 * 设计取舍：
 *  - 不引入 pinia/vuex，堂食点单只需要一个购物车，单体 reactive 足够，包体积更小
 *  - 购物车落本地缓存（uni.setStorageSync），杀进程/断网不丢单
 *  - 合并规则：同菜品 + 同规格组合 → 合并数量；备注不同则分开（厨房要区分）
 */
import { reactive, computed } from 'vue'
import { loadCart, saveCart, getTableNo, setTableNo } from '../utils/storage'

/* ---------- 内部状态 ---------- */
const state = reactive({
  items: [], // [{ key, dishId, name, short, role, basePrice, unitPrice, qty, options, remark }]
  people: 2,
  tableNo: ''
})

/* 启动时恢复本地缓存 */
;(function restore() {
  const cached = loadCart()
  state.items = Array.isArray(cached.items) ? cached.items : []
  state.people = cached.people || 2
  state.tableNo = getTableNo()
})()

function persist() {
  saveCart({ items: state.items, people: state.people })
}

/* ---------- 规格指纹：同菜同规格才算同一行 ---------- */
export function makeItemKey(dishId, options, remark) {
  const sig = (options || [])
    .map(function (o) {
      return (o.key || '') + ':' + (o.label || '')
    })
    .sort()
    .join('|')
  return dishId + '#' + sig + '#' + (remark || '')
}

function unitPriceOf(dish, options) {
  return (options || []).reduce(function (s, o) {
    return s + (Number(o.delta) || 0)
  }, Number(dish.price) || 0)
}

/* ---------- 增删改 ---------- */

/**
 * 加入购物车
 * @param {Object} dish 菜品
 * @param {Array} options 已选规格 [{key,name,label,delta}]
 * @param {Number} qty 数量
 * @param {String} remark 单品备注（如：多酱汁）
 */
export function addItem(dish, options, qty, remark) {
  if (!dish) return
  const n = Math.max(1, Number(qty) || 1)
  const key = makeItemKey(dish.id, options, remark)
  const exist = state.items.filter(function (it) {
    return it.key === key
  })[0]

  if (exist) {
    exist.qty += n
  } else {
    state.items.push({
      key: key,
      dishId: dish.id,
      name: dish.name,
      short: dish.short,
      role: dish.role,
      categoryId: dish.categoryId,
      basePrice: dish.price,
      unitPrice: unitPriceOf(dish, options),
      qty: n,
      options: options || [],
      remark: remark || ''
    })
  }
  persist()
}

/** 改变数量，delta 为 ±1，减到 0 自动移除 */
export function changeQty(key, delta) {
  const it = state.items.filter(function (x) {
    return x.key === key
  })[0]
  if (!it) return
  it.qty += delta
  if (it.qty <= 0) {
    removeItem(key)
  } else {
    persist()
  }
}

export function removeItem(key) {
  state.items = state.items.filter(function (x) {
    return x.key !== key
  })
  persist()
}

export function clearCart() {
  state.items = []
  persist()
}

/* ---------- 桌号 / 人数 ---------- */
export function setTable(no) {
  state.tableNo = no || ''
  setTableNo(state.tableNo)
}

export function setPeople(n) {
  state.people = Math.max(1, Math.min(Number(n) || 1, 20))
  persist()
}

/* ---------- 派生数据（页面里用 computed 包一层读，保证响应式） ---------- */

/** 总份数 */
export function totalCount() {
  return state.items.reduce(function (s, it) {
    return s + it.qty
  }, 0)
}

/** 总金额（分） */
export function totalAmount() {
  return state.items.reduce(function (s, it) {
    return s + it.unitPrice * it.qty
  }, 0)
}

/** 主食份数（用于出餐时间估算） */
export function stapleCount() {
  return state.items.reduce(function (s, it) {
    return it.role === 'staple' ? s + it.qty : s
  }, 0)
}

/** 按菜品 ID 汇总数量，用于菜单页显示步进器 */
export function qtyMap() {
  const map = {}
  state.items.forEach(function (it) {
    map[it.dishId] = (map[it.dishId] || 0) + it.qty
  })
  return map
}

/** 转成下单接口需要的精简结构 */
export function toOrderItems() {
  return state.items.map(function (it) {
    return {
      dishId: it.dishId,
      qty: it.qty,
      options: it.options,
      remark: it.remark
    }
  })
}

export { state as cart }

export const cartCount = computed(function () {
  return totalCount()
})

export const cartAmount = computed(function () {
  return totalAmount()
})
