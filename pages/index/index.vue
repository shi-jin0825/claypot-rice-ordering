<template>
  <view class="page">
    <!-- 自定义导航区 -->
    <view class="nav" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="nav-inner">
        <view class="brand">
          <text class="brand-name">瓦煲记</text>
          <text class="brand-sub">煲仔饭</text>
        </view>
        <view class="table-chip" :class="{ 'table-chip-empty': !tableNo }" @tap="openTableSheet">
          <text class="table-chip-text">{{ tableNo ? tableNo + ' 桌' : '选桌号' }}</text>
        </view>
      </view>
    </view>

    <!-- 主视觉 / 入口卡 -->
    <view class="hero">
      <view class="hero-top">
        <text class="hero-title">现点现煲</text>
        <text class="hero-title-sub">18 分钟出炉</text>
      </view>
      <text class="hero-desc">{{ notice }}</text>

      <view class="hero-actions">
        <view class="btn-primary" @tap="goMenu">
          <text class="btn-primary-text">开始点餐</text>
        </view>
        <view class="btn-ghost" @tap="quickCombo">
          <text class="btn-ghost-text">帮我配一桌</text>
        </view>
      </view>
    </view>

    <!-- 智能推荐 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">猜你想吃</text>
        <text class="section-tip">根据{{ prefLabel }}推荐</text>
        <text class="section-more" @tap="goMenu">全部菜单 ›</text>
      </view>

      <view v-if="loadingTips" class="tips-skeleton">
        <view v-for="i in 3" :key="i" class="sk-item">
          <view class="sk-thumb"></view>
          <view class="sk-lines">
            <view class="sk-line"></view>
            <view class="sk-line sk-line-short"></view>
          </view>
        </view>
      </view>

      <view v-else>
        <dish-card
          v-for="r in tips"
          :key="r.dish.id"
          :dish="r.dish"
          :qty="qtyOf(r.dish.id)"
          @add="onAdd"
          @minus="onMinus"
          @detail="onAdd"
        />
      </view>
    </view>

    <!-- 门店信息 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">门店信息</text>
      </view>
      <view class="store-card bz-card">
        <view class="store-row">
          <text class="store-label">地址</text>
          <text class="store-value">{{ store.address }}</text>
        </view>
        <view class="store-row">
          <text class="store-label">营业</text>
          <text class="store-value">{{ store.businessHours }}</text>
        </view>
        <view class="store-row">
          <text class="store-label">电话</text>
          <text class="store-value">{{ store.phone }}</text>
        </view>
        <view class="store-row">
          <text class="store-label">WiFi</text>
          <text class="store-value">{{ store.wifi }}</text>
        </view>
      </view>
    </view>

    <view class="bottom-space"></view>

    <!-- 桌号选择弹层 -->
    <view v-if="showTableSheet" class="mask" @tap="closeTableSheet">
      <view class="sheet" @tap.stop>
        <view class="sheet-head">
          <text class="sheet-title">选择你的桌号</text>
          <text class="sheet-close" @tap="closeTableSheet">✕</text>
        </view>
        <text class="sheet-tip">桌角贴纸上也有桌号，扫桌码可自动识别</text>
        <view class="tables">
          <view
            v-for="t in tables"
            :key="t"
            class="table-item"
            :class="{ 'table-item-on': t === tableNo }"
            @tap="pickTable(t)"
          >
            <text class="table-text">{{ t }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 规格弹层 -->
    <spec-popup
      :visible="showSpec"
      :dish="curDish"
      :pref="pref"
      @close="showSpec = false"
      @confirm="onSpecConfirm"
    />
  </view>
</template>

<script>
import { getMenu } from '@/services/api'
import { cart, addItem, changeQty, qtyMap, setTable, setPeople } from '@/store/cart'
import { getPreference, getTableNo } from '@/utils/storage'
import { recommend, buildCombo } from '@/utils/recommend'

export default {
  data() {
    return {
      statusBarHeight: 20,
      loadingTips: true,
      store: { address: '', businessHours: '', phone: '', wifi: '', notice: '', tables: [] },
      notice: '现点现煲，出餐约 18 分钟，请耐心等候',
      tips: [],
      dishes: [],
      pref: {},
      tableNo: '',
      showTableSheet: false,
      showSpec: false,
      curDish: {},
      cartQty: 0
    }
  },
  computed: {
    tables() {
      return this.store.tables && this.store.tables.length ? this.store.tables : ['A1', 'A2', 'A3', 'A4']
    },
    prefLabel() {
      const p = this.pref
      const parts = []
      if (p.avoid && p.avoid.length) parts.push('忌' + p.avoid.join('、'))
      if (p.spicy) parts.push(p.spicy)
      return parts.length ? parts.join('、') : '本店热销'
    }
  },
  onLoad() {
    const sys = uni.getSystemInfoSync()
    this.statusBarHeight = sys.statusBarHeight || 20
    this.pref = getPreference()
    this.tableNo = getTableNo()
    this.loadData()
  },
  onShow() {
    // 切回首页时刷新桌号与购物车角标（轻量同步，不发请求）
    this.tableNo = getTableNo()
    this.refreshCart()
  },
  methods: {
    async loadData() {
      this.loadingTips = true
      try {
        const menu = await getMenu()
        this.dishes = menu.dishes
        this.store = menu.store
        this.notice = menu.store.notice || this.notice
        this.tips = recommend(menu.dishes, this.pref, 3)
      } catch (e) {
        console.error('[index] 菜单加载失败', e)
        uni.showToast({ title: '菜单加载失败，请下拉重试', icon: 'none' })
      } finally {
        this.loadingTips = false
        this.refreshCart()
      }
    },
    refreshCart() {
      const map = qtyMap()
      this.cartQty = Object.keys(map).reduce(function (s, k) {
        return s + map[k]
      }, 0)
    },
    qtyOf(id) {
      // 直接读响应式购物车：数量变化时模板会自动重渲染
      const map = qtyMap()
      return map[id] || 0
    },
    onAdd(dish) {
      if (dish.specs && dish.specs.length) {
        this.curDish = dish
        this.showSpec = true
      } else {
        addItem(dish, [], 1, '')
        this.refreshCart()
        uni.showToast({ title: '已加入购物车', icon: 'none' })
      }
    },
    onMinus(dish) {
      const map = qtyMap()
      if (!map[dish.id]) return
      // 无规格菜品直接减；有规格的从购物车页调整
      if (dish.specs && dish.specs.length) {
        uni.showToast({ title: '请在购物车里调整', icon: 'none' })
        return
      }
      // 找到该菜品的第一行减一（无规格菜品购物车里只有一行）
      const line = cart.items.filter(function (it) {
        return it.dishId === dish.id
      })[0]
      if (line) {
        changeQty(line.key, -1)
        this.refreshCart()
      }
    },
    async onSpecConfirm(payload) {
      addItem(payload.dish, payload.options, payload.qty, payload.remark)
      this.showSpec = false
      this.refreshCart()
      uni.showToast({ title: '已加入购物车', icon: 'none' })
    },
    openTableSheet() {
      this.showTableSheet = true
    },
    closeTableSheet() {
      this.showTableSheet = false
    },
    pickTable(t) {
      setTable(t)
      this.tableNo = t
      this.showTableSheet = false
      uni.showToast({ title: '已选 ' + t + ' 桌', icon: 'none' })
    },
    goMenu() {
      if (!this.tableNo) {
        this.openTableSheet()
        return
      }
      uni.navigateTo({ url: '/pages/menu/menu?tableNo=' + this.tableNo })
    },
    quickCombo() {
      if (!this.tableNo) {
        this.openTableSheet()
        return
      }
      const combo = buildCombo(this.dishes, { people: 2, pref: this.pref })
      if (!combo.items.length) {
        uni.showToast({ title: '菜单还没加载好', icon: 'none' })
        return
      }
      const self = this
      uni.showModal({
        title: '2 人推荐套餐',
        content:
          combo.items
            .map(function (it) {
              return it.dish.name + ' ×' + it.qty
            })
            .join('\n') + '\n合计 ¥' + (combo.total / 100).toFixed(2),
        confirmText: '加入购物车',
        success(res) {
          if (!res.confirm) return
          combo.items.forEach(function (it) {
            addItem(it.dish, [], it.qty, '')
          })
          setPeople(2)
          setTable(self.tableNo)
          uni.navigateTo({ url: '/pages/cart/cart' })
        }
      })
    }
  }
}
</script>

<style>
.page {
  min-height: 100vh;
  background-color: var(--bz-bg);
}

/* 导航 */
.nav {
  background: linear-gradient(180deg, #7a3e22 0%, #8f4a28 100%);
  padding-bottom: 20rpx;
}

.nav-inner {
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32rpx;
}

.brand {
  display: flex;
  align-items: baseline;
}

.brand-name {
  font-size: 38rpx;
  color: #fff;
  font-weight: 700;
  letter-spacing: 2rpx;
}

.brand-sub {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.7);
  margin-left: 10rpx;
}

.table-chip {
  padding: 8rpx 24rpx;
  border-radius: 28rpx;
  background-color: rgba(255, 255, 255, 0.18);
  border: 2rpx solid rgba(255, 255, 255, 0.4);
}

.table-chip-empty {
  background-color: #fff;
  border-color: #fff;
}

.table-chip-text {
  font-size: 24rpx;
  color: #fff;
  font-weight: 600;
}

.table-chip-empty .table-chip-text {
  color: var(--bz-brown);
}

/* 主卡 */
.hero {
  margin: -8rpx 24rpx 0;
  padding: 32rpx;
  border-radius: 24rpx;
  background: linear-gradient(140deg, #fdf3e6, #f6e2cd);
  position: relative;
  overflow: hidden;
}

.hero-top {
  display: flex;
  align-items: baseline;
}

.hero-title {
  font-size: 44rpx;
  font-weight: 700;
  color: var(--bz-brown-deep);
}

.hero-title-sub {
  margin-left: 14rpx;
  font-size: 24rpx;
  color: var(--bz-orange);
  font-weight: 600;
}

.hero-desc {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #8a6a52;
  line-height: 1.5;
}

.hero-actions {
  display: flex;
  margin-top: 28rpx;
}

.btn-primary {
  flex: 1;
  height: 84rpx;
  border-radius: 42rpx;
  background: linear-gradient(135deg, #d96a34, var(--bz-orange));
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
}

.btn-primary-text {
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
}

.btn-ghost {
  width: 240rpx;
  height: 84rpx;
  border-radius: 42rpx;
  border: 2rpx solid var(--bz-orange);
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-ghost-text {
  color: var(--bz-orange);
  font-size: 28rpx;
  font-weight: 600;
}

/* 区块 */
.section {
  padding: 32rpx 24rpx 0;
}

.section-head {
  display: flex;
  align-items: baseline;
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: 700;
  color: var(--bz-text);
}

.section-tip {
  font-size: 20rpx;
  color: var(--bz-text-3);
  margin-left: 12rpx;
  flex: 1;
}

.section-more {
  font-size: 24rpx;
  color: var(--bz-orange);
}

/* 骨架 */
.sk-item {
  display: flex;
  padding: 24rpx 20rpx;
  background-color: var(--bz-card);
  border-radius: 20rpx;
  margin-bottom: 20rpx;
}

.sk-thumb {
  width: 168rpx;
  height: 168rpx;
  border-radius: 16rpx;
  background-color: #efe6da;
  margin-right: 20rpx;
}

.sk-lines {
  flex: 1;
  padding-top: 12rpx;
}

.sk-line {
  height: 26rpx;
  border-radius: 13rpx;
  background-color: #efe6da;
  margin-bottom: 16rpx;
}

.sk-line-short {
  width: 50%;
}

/* 门店 */
.store-card {
  padding: 8rpx 24rpx;
}

.store-row {
  display: flex;
  padding: 18rpx 0;
  border-bottom: 2rpx solid var(--bz-line);
}

.store-row:last-child {
  border-bottom: none;
}

.store-label {
  width: 100rpx;
  font-size: 24rpx;
  color: var(--bz-text-3);
}

.store-value {
  flex: 1;
  font-size: 24rpx;
  color: var(--bz-text);
}

.bottom-space {
  height: 60rpx;
}

/* 桌号弹层 */
.mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background-color: rgba(43, 33, 28, 0.45);
  z-index: 900;
  display: flex;
  align-items: flex-end;
}

.sheet {
  width: 100%;
  background-color: var(--bz-card);
  border-top-left-radius: 28rpx;
  border-top-right-radius: 28rpx;
  padding: 28rpx 28rpx 40rpx;
  padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sheet-title {
  font-size: 32rpx;
  font-weight: 700;
}

.sheet-close {
  font-size: 28rpx;
  color: var(--bz-text-3);
}

.sheet-tip {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: var(--bz-text-3);
}

.tables {
  display: flex;
  flex-wrap: wrap;
  margin-top: 24rpx;
}

.table-item {
  width: 148rpx;
  height: 96rpx;
  border-radius: 16rpx;
  background-color: #f7f1e8;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  margin-bottom: 20rpx;
  border: 2rpx solid transparent;
}

.table-item-on {
  background-color: rgba(196, 85, 42, 0.1);
  border-color: var(--bz-orange);
}

.table-text {
  font-size: 30rpx;
  font-weight: 600;
  color: var(--bz-text);
}

.table-item-on .table-text {
  color: var(--bz-orange);
}
</style>
