/**
 * 扫码参数解析
 * 小程序码 scene 形如：t%3DA12（即 t=A12）、table%3DA12，或直接 A12
 * 普通二维码/链接参数则走 query.tableNo
 */
export function parseScene(scene) {
  if (!scene) return ''

  let raw = String(scene)
  try {
    // scene 可能被编码两次，解码两次足够
    raw = decodeURIComponent(decodeURIComponent(raw))
  } catch (e) {
    try {
      raw = decodeURIComponent(raw)
    } catch (e2) {
      /* 保持原样 */
    }
  }

  raw = raw.trim()

  // 形如 t=A12 / table=A12
  const kv = raw.match(/(?:^|&)(?:t|table|tableNo)=([^&]+)/i)
  if (kv && kv[1]) return kv[1].trim()

  // 纯桌号，如 A12
  if (/^[A-Za-z0-9-]{1,10}$/.test(raw)) return raw.toUpperCase()

  return ''
}
