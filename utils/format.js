/**
 * 金额与时间格式化
 * 全项目金额单位统一为「分」，仅在展示层转成元
 */

/** 分 → 元字符串，保留两位：3200 → "32.00" */
export function fen2yuan(fen) {
  const n = Number(fen) || 0
  return (n / 100).toFixed(2)
}

/** 分 → 带符号元，末尾为 .00 时省略小数：3200 → "¥32"；3250 → "¥32.50" */
export function yuanLabel(fen) {
  const s = fen2yuan(fen)
  return '¥' + (s.endsWith('.00') ? s.slice(0, -3) : s)
}

/** 分 → 整数元（用于价格展示大字），四舍五入 */
export function yuanInt(fen) {
  return Math.round((Number(fen) || 0) / 100)
}

/** 时间戳 → "12-11 17:30" */
export function formatTime(ts) {
  const d = new Date(Number(ts) || Date.now())
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 时间戳 → "2026-12-11 17:30:05"（订单号日期段用） */
export function dateStamp(ts) {
  const d = new Date(Number(ts) || Date.now())
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
}

/** 规格选项拼成一句话：["标准（有脆底）","加窝蛋"] → "标准（有脆底）/ 加窝蛋" */
export function optionText(options) {
  if (!Array.isArray(options) || !options.length) return ''
  return options.map((o) => (typeof o === 'string' ? o : o.label)).join(' / ')
}
