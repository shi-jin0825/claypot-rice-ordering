/**
 * 云函数：order
 * 用途：下单 / 订单列表 / 订单详情 / 加菜 / 催单
 * ------------------------------------------------------------------
 * 🔐 安全要点（务必保留）：
 *  1. 单价与总价一律在服务端按 dishes 集合重算，绝不信任前端传的金额
 *  2. openid 由云函数上下文获取，前端无法伪造身份
 *  3. 菜品下架/售罄在服务端拦截
 * ------------------------------------------------------------------
 * 数据库集合：
 *  orders  { _openid, orderNo, tableNo, people, items[], amount, remark, status, urgeCount,
 *            createdAt, updatedAt }
 *  _openid 由 db.add 自动写入，list 查询按 openid 隔离
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

/** 分 → 订单号日期段 */
function dateStamp(ts) {
  const d = new Date(ts)
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
}

/** 按菜品库重算单行价格 */
function calcUnitPrice(dish, options) {
  const opt = Array.isArray(options) ? options : []
  return opt.reduce((s, o) => s + (Number(o && o.delta) || 0), Number(dish.price) || 0)
}

/** 批量取菜品 */
async function fetchDishes(ids) {
  const unique = Array.from(new Set(ids))
  if (!unique.length) return {}
  const res = await db
    .collection('dishes')
    .where({ _id: _.in(unique) })
    .limit(200)
    .get()
  const map = {}
  res.data.forEach((d) => {
    map[d._id] = d
  })
  return map
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext()
  const action = (event && event.action) || 'create'

  try {
    /* ---------------- 下单 ---------------- */
    if (action === 'create') {
      const items = Array.isArray(event.items) ? event.items : []
      if (!items.length) return { success: false, message: '请先选择菜品' }
      if (!event.tableNo) return { success: false, message: '请先选择桌号' }

      const map = await fetchDishes(items.map((it) => it.dishId))
      const lines = []
      for (const it of items) {
        const d = map[it.dishId]
        if (!d) return { success: false, message: '菜品不存在：' + it.dishId }
        if (d.onSale === false) return { success: false, message: `「${d.name}」已售罄` }
        const options = Array.isArray(it.options) ? it.options : []
        lines.push({
          dishId: d._id,
          name: d.name,
          role: d.role,
          options,
          optionText: options.map((o) => o.label).join(' / '),
          remark: (it.remark || '').slice(0, 40),
          unitPrice: calcUnitPrice(d, options),
          qty: Math.max(1, Math.min(Number(it.qty) || 1, 20))
        })
      }

      const amount = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0)
      const now = Date.now()
      const countRes = await db.collection('orders').where({ _openid: wxContext.OPENID }).count()
      const orderNo = 'BZ' + dateStamp(now) + String(countRes.total + 1).padStart(3, '0')

      const addRes = await db.collection('orders').add({
        data: {
          orderNo,
          tableNo: String(event.tableNo).slice(0, 12),
          people: Math.max(1, Math.min(Number(event.people) || 1, 20)),
          items: lines,
          amount,
          remark: (event.remark || '').slice(0, 80),
          prefSnapshot: event.prefSnapshot || null,
          status: 'pending',
          urgeCount: 0,
          createdAt: now,
          updatedAt: now
        }
      })

      return {
        success: true,
        data: {
          id: addRes._id,
          orderNo,
          tableNo: event.tableNo,
          people: event.people || 1,
          items: lines,
          amount,
          remark: event.remark || '',
          status: 'pending',
          urgeCount: 0,
          createdAt: now
        }
      }
    }

    /* ---------------- 列表 ---------------- */
    if (action === 'list') {
      const res = await db
        .collection('orders')
        .where({ _openid: wxContext.OPENID })
        .orderBy('createdAt', 'desc')
        .limit(50)
        .get()
      return { success: true, data: res.data }
    }

    /* ---------------- 详情 ---------------- */
    if (action === 'detail') {
      const res = await db.collection('orders').doc(event.id).get()
      if (!res.data || res.data._openid !== wxContext.OPENID) {
        return { success: false, message: '订单不存在' }
      }
      return { success: true, data: res.data }
    }

    /* ---------------- 加菜 ---------------- */
    if (action === 'append') {
      const cur = await db.collection('orders').doc(event.id).get()
      if (!cur.data || cur.data._openid !== wxContext.OPENID) {
        return { success: false, message: '订单不存在' }
      }
      const items = Array.isArray(event.items) ? event.items : []
      const map = await fetchDishes(items.map((it) => it.dishId))
      const addLines = []
      for (const it of items) {
        const d = map[it.dishId]
        if (!d || d.onSale === false) continue
        const options = Array.isArray(it.options) ? it.options : []
        addLines.push({
          dishId: d._id,
          name: d.name,
          role: d.role,
          options,
          optionText: options.map((o) => o.label).join(' / '),
          remark: (it.remark || '').slice(0, 40),
          unitPrice: calcUnitPrice(d, options),
          qty: Math.max(1, Math.min(Number(it.qty) || 1, 20))
        })
      }
      if (!addLines.length) return { success: false, message: '没有可加的菜品' }

      const allItems = cur.data.items.concat(addLines)
      const amount = allItems.reduce((s, l) => s + l.unitPrice * l.qty, 0)

      await db
        .collection('orders')
        .doc(event.id)
        .update({ data: { items: allItems, amount, updatedAt: Date.now() } })

      return { success: true, data: Object.assign({}, cur.data, { items: allItems, amount }) }
    }

    /* ---------------- 催单 ---------------- */
    if (action === 'urge') {
      const cur = await db.collection('orders').doc(event.id).get()
      if (!cur.data || cur.data._openid !== wxContext.OPENID) {
        return { success: false, message: '订单不存在' }
      }
      const next = (cur.data.urgeCount || 0) + 1
      if (next > 3) return { success: false, message: '今天催得有点勤，后厨在加急了' }
      await db
        .collection('orders')
        .doc(event.id)
        .update({ data: { urgeCount: next, updatedAt: Date.now() } })
      return { success: true, data: Object.assign({}, cur.data, { urgeCount: next }) }
    }

    return { success: false, message: '未知操作：' + action }
  } catch (e) {
    console.error('[order] error', e)
    return { success: false, message: e.message || '订单服务异常' }
  }
}
