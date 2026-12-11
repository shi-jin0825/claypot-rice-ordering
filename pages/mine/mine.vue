<template>
  <view class="page">
    <!-- 头部 -->
    <view class="header">
      <view class="header-row">
        <view class="avatar">
          <text class="avatar-text">煲</text>
        </view>
        <view class="header-info">
          <text class="hello">老饕你好</text>
          <text class="hello-sub">{{ tableNo ? '当前 ' + tableNo + ' 桌' : '扫码入座后可自动带出桌号' }}</text>
        </view>
      </view>
      <view class="stats">
        <view class="stat">
          <text class="stat-num">{{ orderCount }}</text>
          <text class="stat-label">累计订单</text>
        </view>
        <view class="stat-line"></view>
        <view class="stat">
          <text class="stat-num">{{ totalSpentText }}</text>
          <text class="stat-label">累计消费</text>
        </view>
        <view class="stat-line"></view>
        <view class="stat">
          <text class="stat-num">{{ topDishes.length }}</text>
          <text class="stat-label">常点菜品</text>
        </view>
      </view>
    </view>

    <!-- 常点 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">我的常点</text>
        <text class="section-tip">{{ topDishes.length ? '一键加回购物车' : '点几单后这里会记住你的口味' }}</text>
      </view>
      <view v-if="topDishes.length" class="freq">
        <view v-for="d in topDishes" :key="d.id" class="freq-item" @tap="addFrequent(d)">
          <view class="freq-thumb">
            <text class="freq-char">{{ d.short }}</text>
          </view>
          <text class="freq-name ellipsis">{{ d.name }}</text>
          <text class="freq-times">点过 {{ d.times }} 次</text>
          <view class="freq-btn">
            <text class="freq-btn-text">+ 加购</text>
          </view>
        </view>
      </view>
      <view v-else class="freq-empty bz-card" @tap="goMenu">
        <text class="freq-empty-text">去点一煲，开始记录你的口味 ›</text>
      </view>
    </view>

    <!-- 功能 -->
    <view class="section">
      <view class="menu bz-card">
        <view class="menu-row" @tap="goPreference">
          <text class="menu-icon">🌶️</text>
          <view class="menu-main">
            <text class="menu-name">口味偏好</text>
            <text class="menu-desc">{{ prefText }}</text>
          </view>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-row" @tap="goOrders">
          <text class="menu-icon">🧾</text>
          <view class="menu-main">
            <text class="menu-name">我的订单</text>
            <text class="menu-desc">查看历史订单与状态</text>
          </view>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-row" @tap="callStore">
          <text class="menu-icon">📞</text>
          <view class="menu-main">
            <text class="menu-name">联系门店</text>
            <text class="menu-desc">{{ store.name }}</text>
          </view>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-row" @tap="showAbout">
          <text class="menu-icon">🍚</text>
          <view class="menu-main">
            <text class="menu-name">关于</text>
            <text class="menu-desc">版本 1.0.0 · 堂食点单</text>
          </view>
          <text class="menu-arrow">›</text>
        </view>
      </view>
    </view>

    <view class="footer">
      <text class="footer-text">现点现煲 · 请耐心等候 18 分钟</text>
    </view>
  </view>
</template>

<script>
import { getOrders, getMenu } from '@/services/api'
import { addItem } from '@/store/cart'
import { getPreference, getTableNo } from '@/utils/storage'

export default {
  data() {
    return {
      tableNo: '',
      pref: {},
      orders: [],
      dishes: [],
      store: { name: '' }
    }
  },
  computed: {
    orderCount() {
      return this.orders.length
    },
    totalSpent() {
      return this.orders.reduce(function (s, o) {
        return s + (o.amount || 0)
      }, 0)
    },
    totalSpentText() {
      const y = this.totalSpent / 100
      return y >= 1000 ? (y / 1000).toFixed(1) + 'k' : y.toFixed(0)
    },
    topDishes() {
      const count = {}
      this.orders.forEach(function (o) {
        ;(o.items || []).forEach(function (it) {
          count[it.dishId] = (count[it.dishId] || 0) + it.qty
        })
      })
      const map = {}
      this.dishes.forEach(function (d) {
        map[d.id] = d
      })
      return Object.keys(count)
        .sort(function (a, b) {
          return count[b] - count[a]
        })
        .slice(0, 3)
        .map(function (id) {
          const d = map[id]
          return d ? Object.assign({}, d, { times: count[id] }) : null
        })
        .filter(function (d) {
          return !!d
        })
    },
    prefText() {
      const p = this.pref
      const parts = []
      if (p.avoid && p.avoid.length) parts.push('忌' + p.avoid.join('、'))
      if (p.crispy) parts.push(p.crispy)
      if (p.spicy) parts.push(p.spicy)
      return parts.length ? parts.join(' · ') : '还没设置，点这里配一下'
    }
  },
  onShow() {
    this.tableNo = getTableNo()
    this.pref = getPreference()
    this.load()
  },
  methods: {
    async load() {
      try {
        const menu = await getMenu()
        this.dishes = menu.dishes
        this.store = menu.store
        this.orders = await getOrders()
      } catch (e) {
        console.error('[mine] 加载失败', e)
      }
    },
    addFrequent(d) {
      if (d.specs && d.specs.length) {
        uni.showToast({ title: '有规格的菜品请在菜单里选', icon: 'none' })
        this.goMenu()
        return
      }
      addItem(d, [], 1, '')
      uni.showToast({ title: '已加入购物车', icon: 'none' })
    },
    goPreference() {
      uni.navigateTo({ url: '/pages/preference/preference' })
    },
    goOrders() {
      uni.switchTab({ url: '/pages/orders/orders' })
    },
    goMenu() {
      uni.switchTab({ url: '/pages/index/index' })
    },
    callStore() {
      const phone = this.store.phone || ''
      const clean = phone.replace(/[^0-9]/g, '')
      if (!clean) {
        uni.showToast({ title: '暂无电话', icon: 'none' })
        return
      }
      uni.makePhoneCall({ phoneNumber: clean, fail() {} })
    },
    showAbout() {
      uni.showModal({
        title: '瓦煲记·煲仔饭',
        content: '堂食扫码智能点单小程序\n版本 1.0.0\n现点现煲，到店结算',
        showCancel: false
      })
    }
  }
}
</script>

<style>
.page {
  min-height: 100vh;
  background-color: var(--bz-bg);
  padding-bottom: 60rpx;
}

.header {
  padding: 48rpx 32rpx 40rpx;
  background: linear-gradient(160deg, #7a3e22, #93502b);
}

.header-row {
  display: flex;
  align-items: center;
}

.avatar {
  width: 96rpx;
  height: 96rpx;
  border-radius: 48rpx;
  background-color: rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx solid rgba(255, 255, 255, 0.35);
}

.avatar-text {
  font-size: 44rpx;
  color: #fff;
  font-weight: 700;
}

.header-info {
  margin-left: 20rpx;
}

.hello {
  display: block;
  font-size: 34rpx;
  color: #fff;
  font-weight: 700;
}

.hello-sub {
  display: block;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 6rpx;
}

.stats {
  display: flex;
  align-items: center;
  margin-top: 36rpx;
}

.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-num {
  font-size: 36rpx;
  color: #fff;
  font-weight: 700;
}

.stat-label {
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.65);
  margin-top: 4rpx;
}

.stat-line {
  width: 2rpx;
  height: 40rpx;
  background-color: rgba(255, 255, 255, 0.2);
}

/* 区块 */
.section {
  padding: 28rpx 24rpx 0;
}

.section-head {
  display: flex;
  align-items: baseline;
  margin-bottom: 18rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 700;
}

.section-tip {
  font-size: 20rpx;
  color: var(--bz-text-3);
  margin-left: 12rpx;
}

.freq {
  display: flex;
}

.freq-item {
  flex: 1;
  background-color: var(--bz-card);
  border-radius: 16rpx;
  padding: 16rpx;
  margin-right: 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.freq-item:last-child {
  margin-right: 0;
}

.freq-thumb {
  width: 100%;
  height: 96rpx;
  border-radius: 12rpx;
  background: linear-gradient(140deg, #c4552a, #8a3316);
  display: flex;
  align-items: center;
  justify-content: center;
}

.freq-char {
  font-size: 36rpx;
  color: rgba(255, 255, 255, 0.9);
  font-weight: 600;
}

.freq-name {
  width: 100%;
  font-size: 22rpx;
  margin-top: 10rpx;
  text-align: center;
}

.freq-times {
  font-size: 18rpx;
  color: var(--bz-text-3);
  margin-top: 2rpx;
}

.freq-btn {
  margin-top: 10rpx;
  padding: 6rpx 18rpx;
  border-radius: 20rpx;
  border: 2rpx solid var(--bz-orange);
}

.freq-btn-text {
  font-size: 20rpx;
  color: var(--bz-orange);
}

.freq-empty {
  padding: 32rpx;
  display: flex;
  justify-content: center;
}

.freq-empty-text {
  font-size: 24rpx;
  color: var(--bz-text-2);
}

/* 功能列表 */
.menu {
  padding: 0 24rpx;
}

.menu-row {
  display: flex;
  align-items: center;
  padding: 26rpx 0;
  border-bottom: 2rpx solid var(--bz-line);
}

.menu-row:last-child {
  border-bottom: none;
}

.menu-icon {
  font-size: 34rpx;
  margin-right: 20rpx;
}

.menu-main {
  flex: 1;
  min-width: 0;
}

.menu-name {
  display: block;
  font-size: 27rpx;
  font-weight: 600;
}

.menu-desc {
  display: block;
  font-size: 21rpx;
  color: var(--bz-text-3);
  margin-top: 4rpx;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.menu-arrow {
  font-size: 30rpx;
  color: var(--bz-text-3);
}

.footer {
  display: flex;
  justify-content: center;
  padding: 48rpx 0 0;
}

.footer-text {
  font-size: 20rpx;
  color: var(--bz-text-3);
}
</style>
