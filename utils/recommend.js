/**
 * 智能点单引擎（规则版，纯函数，无副作用，方便单测）
 * ------------------------------------------------------------------
 * 三条能力：
 *  1. scoreDish     —— 单菜打分：热度 45 + 偏好匹配 30 + 场景修正
 *  2. recommend     —— 猜你喜欢（首页 / 点餐页顶部推荐条）
 *  3. buildCombo    —— 一键配一桌：按人数配主食/汤/青菜/饮品，支持预算上限
 *  4. suggestMissing—— 购物车搭配缺项提醒（只缺一份例汤这类）
 * ------------------------------------------------------------------
 * 说明：热度权重最高，保证推荐结果「像真店」；偏好只做加减分，不做硬过滤，
 *      因为煲仔饭的葱/香菜都可以后厨去掉，硬过滤会推不出菜。
 */

export const ROLE_LABEL = {
  staple: '主食',
  soup: '汤品',
  veg: '青菜',
  drink: '饮品',
  snack: '小食'
}

function toSpicyLevel(spicyText) {
  if (spicyText === '中辣') return 2
  if (spicyText === '微辣') return 1
  return 0
}

/**
 * 单菜打分（满分约 100）
 * @param {Object} dish 菜品
 * @param {Object} pref 偏好 { avoid: [], spicy: '不要辣' }
 * @param {Object} ctx  场景 { budgetPerPerson: 分 }
 */
export function scoreDish(dish, pref, ctx) {
  if (!dish) return 0
  const p = pref || {}
  const c = ctx || {}
  let s = 0

  /* 1) 热度 45 分 */
  s += Math.min((dish.sales || 0) / 1600, 1) * 30
  s += ((dish.hot || 0) / 100) * 15

  /* 2) 偏好匹配 30 分 */
  const avoid = p.avoid || []
  if (avoid.length) {
    const hit = (dish.contains || []).filter(function (x) {
      return avoid.indexOf(x) > -1
    })
    // 命中忌口：每个降 25 分，最多降 50（仍在候选池，靠后厨去掉即可）
    s -= Math.min(hit.length * 25, 50)
  }

  if (p.spicy) {
    const want = toSpicyLevel(p.spicy)
    const diff = Math.abs(want - (dish.spicyLevel || 0))
    s += Math.max(0, 14 - diff * 7)
  } else {
    s += 8
  }

  if (dish.tags) {
    if (dish.tags.indexOf('招牌') > -1) s += 6
    if (dish.tags.indexOf('热销') > -1) s += 4
    if (dish.tags.indexOf('清淡') > -1 && p.spicy === '不要辣') s += 4
  }

  /* 3) 场景修正 */
  if (c.budgetPerPerson && dish.price > c.budgetPerPerson) s -= 25

  return Math.round(s)
}

/** 给推荐的菜配一句推荐理由 */
export function reasonOf(dish, pref) {
  if (!dish) return ''
  if (dish.tags && dish.tags.indexOf('招牌') > -1) return '本店招牌'
  if ((dish.sales || 0) >= 1200) return '销量 Top'
  if (dish.tags && dish.tags.indexOf('必点搭配') > -1) return '点单率最高搭配'
  if (pref && pref.avoid && (dish.contains || []).length) {
    const avoid = pref.avoid
    const hit = (dish.contains || []).filter(function (x) {
      return avoid.indexOf(x) > -1
    })
    if (hit.length) return '可去' + hit.join('/')
  }
  return '和你口味很搭'
}

/**
 * 猜你喜欢
 * 主食加权：堂食点单的主角是煲仔饭，避免推荐条被「例汤/冻柠茶」这类高销量配角占满
 * @param {Array} list 菜品列表
 * @param {Object} pref 偏好
 * @param {Number} limit 条数
 * @param {Object} ctx 场景
 */
const ROLE_BONUS = { staple: 26, soup: 4, veg: 4, drink: 2, snack: 0 }

export function recommend(list, pref, limit, ctx) {
  const n = limit || 4
  return (list || [])
    .filter(function (d) {
      return d && d.onSale !== false
    })
    .map(function (d) {
      return {
        dish: d,
        score: scoreDish(d, pref, ctx) + (ROLE_BONUS[d.role] || 0),
        reason: reasonOf(d, pref)
      }
    })
    .sort(function (a, b) {
      return b.score - a.score
    })
    .slice(0, n)
}

/**
 * 一键配一桌
 * @param {Array} list 菜品
 * @param {Object} opts { people 人数, budget 总预算(分, 0=不限), pref 偏好 }
 * @returns {{ items: Array<{dish, qty}>, total: Number, tip: String }}
 */
export function buildCombo(list, opts) {
  const o = opts || {}
  const people = Math.max(1, Math.min(Number(o.people) || 2, 10))
  const budget = Number(o.budget) || 0
  const pref = o.pref || {}

  const avail = (list || []).filter(function (d) {
    return d && d.onSale !== false
  })

  const ranked = {}
  ;['staple', 'soup', 'veg', 'drink', 'snack'].forEach(function (role) {
    ranked[role] = avail
      .filter(function (d) {
        return d.role === role
      })
      .map(function (d) {
        return { dish: d, score: scoreDish(d, pref) }
      })
      .sort(function (a, b) {
        return b.score - a.score
      })
  })

  const items = []
  function push(dish, qty) {
    if (!dish || qty <= 0) return
    const exist = items.filter(function (it) {
      return it.dish.id === dish.id
    })[0]
    if (exist) exist.qty += qty
    else items.push({ dish: dish, qty: qty })
  }

  /* 主食：一人一煲，人多的桌尽量不重样 */
  const staples = ranked.staple || []
  for (let i = 0; i < people; i++) {
    if (!staples.length) break
    push(staples[i % staples.length].dish, 1)
  }

  /* 汤：一桌一例 */
  if ((ranked.soup || []).length) push(ranked.soup[0].dish, 1)

  /* 青菜：3 人以上加一份 */
  if ((ranked.veg || []).length) push(ranked.veg[0].dish, people >= 3 ? 2 : 1)

  /* 饮品：人均一杯 */
  if ((ranked.drink || []).length) push(ranked.drink[0].dish, people)

  function total() {
    return items.reduce(function (s, it) {
      return s + it.dish.price * it.qty
    }, 0)
  }

  /* 小食：预算宽松才加（无预算则默认加 1 份） */
  if ((ranked.snack || []).length) {
    const snack = ranked.snack[0].dish
    if (!budget || total() + snack.price <= budget) push(snack, 1)
  }

  /* 超预算裁剪：先减数量，再按「饮品→小食→青菜→汤」顺序整项移除，主食永远保留 */
  let overBudget = false
  if (budget) {
    let guard = 0
    while (total() > budget && guard < 30) {
      guard += 1

      // 1) 数量 > 1 的先减到 1
      let reduced = false
      for (let i = items.length - 1; i >= 0; i--) {
        if (items[i].qty > 1) {
          items[i].qty -= 1
          reduced = true
          break
        }
      }
      if (reduced) continue

      // 2) 再按可舍弃顺序整项移除（主食不动）
      const dropOrder = ['drink', 'snack', 'veg', 'soup']
      let removed = false
      for (let k = 0; k < dropOrder.length; k++) {
        const idx = items.findIndex(function (it) {
          return it.dish.role === dropOrder[k]
        })
        if (idx > -1) {
          items.splice(idx, 1)
          removed = true
          break
        }
      }
      if (!removed) break
    }
    overBudget = total() > budget
  }

  /* 出餐时间估算：首煲 18 分钟，每多一煲 +3 分钟 */
  const stapleCount = items.reduce(function (s, it) {
    return it.dish.role === 'staple' ? s + it.qty : s
  }, 0)
  const minutes = 18 + Math.max(0, stapleCount - 1) * 3

  const tip = overBudget
    ? '预算 ' + (budget / 100).toFixed(0) + ' 元偏紧，已按最少配置，主食不能省'
    : '约 ' + minutes + ' 分钟出餐，现点现煲'

  return {
    items: items,
    total: total(),
    overBudget: overBudget,
    minutes: minutes,
    tip: tip
  }
}

/**
 * 购物车搭配缺项提醒
 * @param {Array} cartItems 购物车项 [{dishId, ...}]
 * @param {Array} list 菜品库
 * @param {Object} pref 偏好
 */
export function suggestMissing(cartItems, list, pref) {
  const items = cartItems || []
  if (!items.length) return null

  const has = {}
  const pool = (list || []).filter(function (d) {
    return d && d.onSale !== false
  })
  const byId = {}
  pool.forEach(function (d) {
    byId[d.id] = d
  })

  items.forEach(function (it) {
    const d = byId[it.dishId]
    if (d && d.role) has[d.role] = (has[d.role] || 0) + (it.qty || 1)
  })

  // 有主食才提示搭配
  if (!has.staple) return null

  const order = ['soup', 'veg', 'drink']
  for (let i = 0; i < order.length; i++) {
    const role = order[i]
    if (has[role]) continue
    const best = pool
      .filter(function (d) {
        return d.role === role
      })
      .map(function (d) {
        return { dish: d, score: scoreDish(d, pref) }
      })
      .sort(function (a, b) {
        return b.score - a.score
      })[0]
    if (best) {
      const tips = {
        soup: '煲仔饭配一例老火汤，饭前暖胃',
        veg: '加一份青菜，解腻也更均衡',
        drink: '配杯冻柠茶，锅巴吃完正好解腻'
      }
      return {
        role: role,
        dish: best.dish,
        text: tips[role]
      }
    }
  }
  return null
}
