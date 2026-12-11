<script>
import { setTableNo } from './utils/storage'
import { parseScene } from './utils/scene'

export default {
  onLaunch(options) {
    // 扫码进入（小程序码 scene 参数 或 普通 query）时，把桌号落到本地
    const query = (options && options.query) || {}
    let tableNo = ''

    if (query.scene) {
      tableNo = parseScene(query.scene)
    }
    if (!tableNo && query.tableNo) {
      tableNo = String(query.tableNo).trim()
    }

    if (tableNo) {
      setTableNo(tableNo)
      console.log('[launch] 桌号已识别:', tableNo)
    }
  },

  onShow() {},

  onError(err) {
    console.error('[app error]', err)
  }
}
</script>

<style>
/* ===== 全局设计变量（煲仔饭暖色系：瓦煲棕 / 炭火橙 / 米白 / 豉油金） ===== */
page {
  --bz-brown: #7a3e22;
  --bz-brown-deep: #4e2415;
  --bz-orange: #c4552a;
  --bz-gold: #e0a94f;
  --bz-cream: #fdf8f2;
  --bz-bg: #f7f1e8;
  --bz-card: #fffdf9;
  --bz-line: #efe3d4;
  --bz-text: #2b211c;
  --bz-text-2: #8c7a6b;
  --bz-text-3: #b3a396;
  --bz-green: #5b8c51;
  --bz-danger: #c0392b;

  background-color: var(--bz-bg);
  color: var(--bz-text);
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', sans-serif;
  font-size: 28rpx;
  line-height: 1.5;
}

view,
text,
image,
scroll-view,
button,
input,
textarea {
  box-sizing: border-box;
}

/* 通用卡片 */
.bz-card {
  background-color: var(--bz-card);
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(122, 62, 34, 0.06);
}

/* 通用安全区 */
.safe-bottom {
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

/* 通用按钮：覆盖小程序默认 button 样式 */
.bz-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 88rpx;
  border-radius: 44rpx;
  font-size: 32rpx;
  font-weight: 600;
  background: linear-gradient(135deg, #d96a34, var(--bz-orange));
  color: #fff;
  border: none;
  line-height: 1;
}

.bz-btn::after {
  border: none;
}

.bz-btn--ghost {
  background: transparent;
  color: var(--bz-orange);
  border: 2rpx solid var(--bz-orange);
}

.bz-btn--disabled {
  background: #e3d7c9;
  color: #fff;
}

/* 文本截断 */
.ellipsis {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
