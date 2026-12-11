<template>
  <view class="page">
    <view v-if="!loading && !orders.length">
      <empty-state icon="🧾" text="还没有订单，先来一煲腊味双拼" action-text="去点餐" @action="goMenu" />
    </view>

    <view v-else class="list">
      <view v-for="o in orders" :key="o.id" class="order bz-card" @tap="goDetail(o.id)">
        <view class="order-head">
          <view class="head-left">
            <text class="order-table">{{ o.tableNo }} 桌</text>
            <text class="order-people">{{ o.people }} 人</text>
          </view>
          <text class="order-status" :style="{ color: statusColor(o.status) }">{{ statusText(o.status) }}</text>
        </view>

        <view class="order-items">
          <text v-for="(it, i) in o.items.slice(0, 3)" :key="i" class="item-name">{{ it.name }} ×{{ it.qty }}</text>
          <text v-if="o.items.length > 3" class="item-more">等 {{ o.items.length }} 项</text>
        </view>

        <view class="order-foot">
          <text class="order-time">{{ timeText(o.createdAt) }}</text>
          <view class="foot-right">
            <text class="order-amount">¥{{ (o.amount / 100).toFixed(2) }}</text>
            <text class="foot-arrow">›</text>
          </view>
        </view>
      </view>

      <view class="list-end">
        <text class="list-end-text">共 {{ orders.length }} 单</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getOrders, statusOf } from '@/services/api'
import { formatTime } from '@/utils/format'

export default {
  data() {
    return {
      orders: [],
      loading: true
    }
  },
  onShow() {
    this.load()
  },
  onPullDownRefresh() {
    this.load(true)
  },
  methods: {
    async load(fromPull) {
      this.loading = true
      try {
        this.orders = await getOrders()
      } catch (e) {
        console.error('[orders] 加载失败', e)
        uni.showToast({ title: '加载失败', icon: 'none' })
      } finally {
        this.loading = false
        if (fromPull) uni.stopPullDownRefresh()
      }
    },
    statusText(s) {
      return statusOf(s).text
    },
    statusColor(s) {
      return statusOf(s).color
    },
    timeText(ts) {
      return formatTime(ts)
    },
    goDetail(id) {
      uni.navigateTo({ url: '/pages/order-detail/order-detail?id=' + id })
    },
    goMenu() {
      uni.switchTab({ url: '/pages/index/index' })
    }
  }
}
</script>

<style>
.page {
  min-height: 100vh;
  background-color: var(--bz-bg);
  padding: 20rpx 24rpx 40rpx;
}

.order {
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.order-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.head-left {
  display: flex;
  align-items: baseline;
}

.order-table {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--bz-brown);
}

.order-people {
  font-size: 22rpx;
  color: var(--bz-text-3);
  margin-left: 12rpx;
}

.order-status {
  font-size: 26rpx;
  font-weight: 600;
}

.order-items {
  margin-top: 16rpx;
  padding: 16rpx 0;
  border-top: 2rpx solid var(--bz-line);
  border-bottom: 2rpx solid var(--bz-line);
  display: flex;
  flex-wrap: wrap;
}

.item-name {
  font-size: 24rpx;
  color: var(--bz-text);
  margin-right: 24rpx;
  margin-bottom: 6rpx;
}

.item-more {
  font-size: 22rpx;
  color: var(--bz-text-3);
}

.order-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16rpx;
}

.order-time {
  font-size: 22rpx;
  color: var(--bz-text-3);
}

.foot-right {
  display: flex;
  align-items: center;
}

.order-amount {
  font-size: 30rpx;
  font-weight: 700;
  color: var(--bz-text);
}

.foot-arrow {
  font-size: 30rpx;
  color: var(--bz-text-3);
  margin-left: 10rpx;
}

.list-end {
  display: flex;
  justify-content: center;
  padding: 20rpx 0;
}

.list-end-text {
  font-size: 22rpx;
  color: var(--bz-text-3);
}
</style>
