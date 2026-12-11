<template>
  <view class="page">
    <block v-if="order">
      <!-- 状态头 -->
      <view class="banner" :style="{ background: bannerBg }">
        <view class="banner-top">
          <text class="banner-status">{{ status.text }}</text>
          <text class="banner-table">{{ order.tableNo }} 桌 · {{ order.people }} 人</text>
        </view>
        <text class="banner-desc">{{ status.desc }}</text>
        <view v-if="fromCreate" class="banner-tip">
          <text class="banner-tip-text">下单成功，后厨已收到。到店/柜台结账即可</text>
        </view>
      </view>

      <!-- 进度条 -->
      <view class="steps bz-card">
        <view v-for="(s, i) in steps" :key="s.key" class="step">
          <view class="step-dot" :class="{ 'step-dot-on': i <= currentIndex, 'step-dot-now': i === currentIndex }"></view>
          <text class="step-name" :class="{ 'step-name-on': i <= currentIndex }">{{ s.text }}</text>
          <view v-if="i < steps.length - 1" class="step-line" :class="{ 'step-line-on': i < currentIndex }"></view>
        </view>
      </view>

      <!-- 菜品 -->
      <view class="card bz-card">
        <view class="card-head">
          <text class="card-title">订单菜品</text>
          <text class="card-sub">{{ totalQty }} 件</text>
        </view>
        <view v-for="(it, i) in order.items" :key="i" class="line">
          <view class="line-left">
            <text class="line-name">{{ it.name }}</text>
            <text v-if="it.optionText" class="line-opt">{{ it.optionText }}</text>
            <text v-if="it.remark" class="line-remark">备注：{{ it.remark }}</text>
          </view>
          <view class="line-right">
            <text class="line-qty">×{{ it.qty }}</text>
            <text class="line-price">¥{{ (it.unitPrice / 100).toFixed(2) }}</text>
          </view>
        </view>

        <view class="total-row">
          <text class="total-label">合计（到店结算）</text>
          <text class="total-value">¥{{ (order.amount / 100).toFixed(2) }}</text>
        </view>
      </view>

      <!-- 订单信息 -->
      <view class="card bz-card">
        <view class="info-row">
          <text class="info-label">订单号</text>
          <text class="info-value">{{ order.orderNo }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">下单时间</text>
          <text class="info-value">{{ createdText }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">桌号</text>
          <text class="info-value">{{ order.tableNo }}</text>
        </view>
        <view v-if="order.remark" class="info-row">
          <text class="info-label">整单备注</text>
          <text class="info-value">{{ order.remark }}</text>
        </view>
        <view v-if="order.urgeCount > 0" class="info-row">
          <text class="info-label">催单</text>
          <text class="info-value">已催 {{ order.urgeCount }} 次</text>
        </view>
      </view>

      <!-- 演示推进（仅 mock 数据源显示，真实项目由后厨系统推进） -->
      <view v-if="isMock && canAdvance" class="demo" @tap="advance">
        <text class="demo-text">演示：推进后厨状态 ›</text>
      </view>

      <view class="bottom-space"></view>

      <!-- 操作栏 -->
      <view class="actions safe-bottom">
        <view class="act act-ghost" @tap="urge">
          <text class="act-ghost-text">催单</text>
        </view>
        <view class="act act-ghost" @tap="addMore">
          <text class="act-ghost-text">加菜</text>
        </view>
        <view class="act act-main" @tap="again">
          <text class="act-main-text">再来一单</text>
        </view>
      </view>
    </block>

    <empty-state v-else-if="!loading" icon="🧾" text="订单不存在或已过期" action-text="回首页" @action="goHome" />
  </view>
</template>

<script>
import { getOrder, urgeOrder, advanceOrderStatus, statusOf, ORDER_STATUS, getMenu } from '@/services/api'
import { DATA_SOURCE } from '@/services/config'
import { addItem, clearCart } from '@/store/cart'
import { formatTime } from '@/utils/format'

export default {
  data() {
    return {
      id: '',
      order: null,
      loading: true,
      fromCreate: false
    }
  },
  computed: {
    isMock() {
      return DATA_SOURCE === 'mock'
    },
    status() {
      return this.order ? statusOf(this.order.status) : ORDER_STATUS.pending
    },
    bannerBg() {
      const map = {
        pending: 'linear-gradient(135deg, #c4552a, #8a3316)',
        cooking: 'linear-gradient(135deg, #d8a24a, #a87a24)',
        served: 'linear-gradient(135deg, #6f9660, #4c7241)',
        finished: 'linear-gradient(135deg, #9a8b7e, #6f6358)',
        cancelled: 'linear-gradient(135deg, #b3a396, #8a7d72)'
      }
      return map[(this.order && this.order.status) || 'pending']
    },
    steps() {
      return [ORDER_STATUS.pending, ORDER_STATUS.cooking, ORDER_STATUS.served, ORDER_STATUS.finished]
    },
    currentIndex() {
      const order = ['pending', 'cooking', 'served', 'finished']
      const i = order.indexOf(this.order ? this.order.status : 'pending')
      return i < 0 ? 0 : i
    },
    totalQty() {
      if (!this.order) return 0
      return this.order.items.reduce(function (s, it) {
        return s + it.qty
      }, 0)
    },
    createdText() {
      return this.order ? formatTime(this.order.createdAt) : ''
    },
    canAdvance() {
      return this.order && this.order.status !== 'finished' && this.order.status !== 'cancelled'
    }
  },
  onLoad(options) {
    this.id = options.id || ''
    this.fromCreate = options.from === 'create'
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        this.order = await getOrder(this.id)
      } catch (e) {
        console.error('[order-detail] 加载失败', e)
        uni.showToast({ title: '加载失败', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    async urge() {
      try {
        this.order = await urgeOrder(this.id)
        uni.showToast({ title: '已提醒后厨', icon: 'none' })
      } catch (e) {
        uni.showToast({ title: e.message || '催单失败', icon: 'none' })
      }
    },
    async advance() {
      try {
        this.order = await advanceOrderStatus(this.id)
      } catch (e) {
        uni.showToast({ title: e.message || '操作失败', icon: 'none' })
      }
    },
    addMore() {
      uni.navigateTo({ url: '/pages/menu/menu?tableNo=' + this.order.tableNo })
    },
    async again() {
      // 把本单菜品重新加入购物车
      try {
        const menu = await getMenu()
        const map = {}
        menu.dishes.forEach(function (d) {
          map[d.id] = d
        })
        clearCart()
        let added = 0
        this.order.items.forEach(function (it) {
          const d = map[it.dishId]
          if (d && d.onSale !== false) {
            addItem(d, it.options || [], it.qty, it.remark || '')
            added += 1
          }
        })
        if (!added) {
          uni.showToast({ title: '菜品已下架', icon: 'none' })
          return
        }
        uni.navigateTo({ url: '/pages/cart/cart' })
      } catch (e) {
        uni.showToast({ title: '加载菜单失败', icon: 'none' })
      }
    },
    goHome() {
      uni.switchTab({ url: '/pages/index/index' })
    }
  }
}
</script>

<style>
.page {
  min-height: 100vh;
  background-color: var(--bz-bg);
  padding-bottom: 40rpx;
}

.banner {
  padding: 36rpx 32rpx 40rpx;
  color: #fff;
}

.banner-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.banner-status {
  font-size: 44rpx;
  font-weight: 700;
}

.banner-table {
  font-size: 24rpx;
  opacity: 0.85;
}

.banner-desc {
  display: block;
  font-size: 24rpx;
  opacity: 0.9;
  margin-top: 12rpx;
}

.banner-tip {
  margin-top: 20rpx;
  padding: 14rpx 20rpx;
  border-radius: 12rpx;
  background-color: rgba(255, 255, 255, 0.16);
}

.banner-tip-text {
  font-size: 22rpx;
  color: #fff;
}

/* 进度 */
.steps {
  display: flex;
  margin: -24rpx 24rpx 20rpx;
  padding: 28rpx 20rpx;
  position: relative;
}

.step {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.step-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 10rpx;
  background-color: #e3d7c9;
  z-index: 2;
}

.step-dot-on {
  background-color: var(--bz-orange);
}

.step-dot-now {
  transform: scale(1.4);
  box-shadow: 0 0 0 6rpx rgba(196, 85, 42, 0.16);
}

.step-name {
  font-size: 20rpx;
  color: var(--bz-text-3);
  margin-top: 10rpx;
}

.step-name-on {
  color: var(--bz-brown);
  font-weight: 600;
}

.step-line {
  position: absolute;
  top: 9rpx;
  left: 50%;
  right: -50%;
  height: 2rpx;
  background-color: #e3d7c9;
  z-index: 1;
}

.step-line-on {
  background-color: var(--bz-orange);
}

/* 卡片 */
.card {
  margin: 0 24rpx 20rpx;
  padding: 8rpx 24rpx;
}

.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 24rpx 0 12rpx;
}

.card-title {
  font-size: 28rpx;
  font-weight: 700;
}

.card-sub {
  font-size: 22rpx;
  color: var(--bz-text-3);
}

.line {
  display: flex;
  justify-content: space-between;
  padding: 18rpx 0;
  border-top: 2rpx solid var(--bz-line);
}

.line-left {
  flex: 1;
  min-width: 0;
}

.line-name {
  font-size: 27rpx;
  font-weight: 600;
}

.line-opt {
  display: block;
  font-size: 22rpx;
  color: var(--bz-text-2);
  margin-top: 4rpx;
}

.line-remark {
  display: block;
  font-size: 21rpx;
  color: var(--bz-orange);
  margin-top: 4rpx;
}

.line-right {
  display: flex;
  align-items: baseline;
  margin-left: 20rpx;
}

.line-qty {
  font-size: 24rpx;
  color: var(--bz-text-2);
  margin-right: 16rpx;
}

.line-price {
  font-size: 26rpx;
  font-weight: 600;
}

.total-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 0;
  border-top: 2rpx solid var(--bz-line);
}

.total-label {
  font-size: 24rpx;
  color: var(--bz-text-2);
}

.total-value {
  font-size: 34rpx;
  font-weight: 700;
  color: var(--bz-orange);
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 18rpx 0;
  border-bottom: 2rpx solid var(--bz-line);
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-size: 24rpx;
  color: var(--bz-text-3);
}

.info-value {
  font-size: 24rpx;
  color: var(--bz-text);
  max-width: 460rpx;
  text-align: right;
}

.demo {
  margin: 0 24rpx;
  padding: 20rpx;
  border-radius: 12rpx;
  border: 2rpx dashed var(--bz-line);
  display: flex;
  justify-content: center;
}

.demo-text {
  font-size: 22rpx;
  color: var(--bz-text-3);
}

.bottom-space {
  height: 150rpx;
}

/* 操作栏 */
.actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 112rpx;
  background-color: var(--bz-card);
  border-top: 2rpx solid var(--bz-line);
  display: flex;
  align-items: center;
  padding: 0 24rpx;
  z-index: 800;
}

.act {
  height: 76rpx;
  border-radius: 38rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.act-ghost {
  width: 160rpx;
  border: 2rpx solid var(--bz-line);
  margin-right: 16rpx;
}

.act-ghost-text {
  font-size: 26rpx;
  color: var(--bz-text-2);
}

.act-main {
  flex: 1;
  background: linear-gradient(135deg, #d96a34, var(--bz-orange));
}

.act-main-text {
  font-size: 28rpx;
  color: #fff;
  font-weight: 600;
}
</style>
