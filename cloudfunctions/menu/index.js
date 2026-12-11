/**
 * 云函数：menu
 * 用途：返回分类 + 菜品 + 门店信息（切 DATA_SOURCE='cloud' 后使用）
 * 部署：微信开发者工具 → 云开发 → 新建云函数 menu → 上传部署
 * 依赖集合：categories / dishes / store（store 也可换成单条配置文档）
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const action = (event && event.action) || 'list'

  try {
    if (action === 'store') {
      const res = await db.collection('store').limit(1).get()
      return { success: true, data: res.data[0] || null }
    }

    const [catRes, dishRes, storeRes] = await Promise.all([
      db.collection('categories').orderBy('sort', 'asc').limit(100).get(),
      db.collection('dishes').where({ onSale: true }).limit(200).get(),
      db.collection('store').limit(1).get()
    ])

    return {
      success: true,
      data: {
        categories: catRes.data,
        dishes: dishRes.data,
        store: storeRes.data[0] || null
      }
    }
  } catch (e) {
    console.error('[menu] error', e)
    return { success: false, message: e.message || '菜单查询失败' }
  }
}
