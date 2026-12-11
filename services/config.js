/**
 * 数据源开关
 * ------------------------------------------------------------------
 * DATA_SOURCE = 'mock'  → 用本地 mock/data.js，零配置即可跑通全流程
 * DATA_SOURCE = 'cloud' → 走微信云开发云函数（需先在开发者工具创建环境并部署 cloudfunctions/）
 * ------------------------------------------------------------------
 * 切换只需改这一行，页面代码无需任何改动。
 */
export const DATA_SOURCE = 'mock'

// 云开发环境 ID（切 cloud 时必填，格式如 wabaiji-1g2h3i4j5k）
// ⚠️ 环境 ID 不是密钥，可写在前端；AppSecret / 商户密钥一律不得出现在前端代码
export const CLOUD_ENV = ''

// 当前店铺 ID（多店时用，单店可忽略）
export const STORE_ID = 'store_main'
