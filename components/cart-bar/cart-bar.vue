<template>
  <view class="cart-bar safe-bottom">
    <view class="left" @tap="onOpen">
      <view class="cart-icon" :class="{ 'cart-icon-on': count > 0 }">
        <text class="cart-emoji">🧺</text>
        <view v-if="count > 0" class="badge">
          <text class="badge-text">{{ count > 99 ? '99+' : count }}</text>
        </view>
      </view>
      <view class="amount-box">
        <block v-if="count > 0">
          <view class="amount-row">
            <text class="cur">¥</text>
            <text class="amount">{{ amountYuan }}</text>
          </view>
          <text class="amount-tip">已选 {{ count }} 件</text>
        </block>
        <block v-else>
          <text class="empty-tip">还没选菜，先来一煲？</text>
        </block>
      </view>
    </view>

    <view class="right" :class="{ 'right-off': count === 0 }" @tap="onSubmit">
      <text class="right-text">{{ count === 0 ? '未选购' : '去结算' }}</text>
    </view>
  </view>
</template>

<script>
export default {
  name: 'cart-bar',
  props: {
    count: { type: Number, default: 0 },
    amount: { type: Number, default: 0 }
  },
  emits: ['submit', 'open'],
  computed: {
    amountYuan() {
      const s = (this.amount / 100).toFixed(2)
      return s.endsWith('.00') ? s.slice(0, -3) : s
    }
  },
  methods: {
    onOpen() {
      this.$emit('open')
    },
    onSubmit() {
      if (this.count === 0) {
        uni.showToast({ title: '先选点菜吧', icon: 'none' })
        return
      }
      this.$emit('submit')
    }
  }
}
</script>

<style scoped>
.cart-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 108rpx;
  background-color: #2b211c;
  display: flex;
  align-items: center;
  padding: 0 20rpx 0 24rpx;
  z-index: 800;
}

.left {
  flex: 1;
  display: flex;
  align-items: center;
}

.cart-icon {
  position: relative;
  width: 84rpx;
  height: 84rpx;
  border-radius: 42rpx;
  background-color: #3a2c24;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: -28rpx;
  border: 4rpx solid #2b211c;
}

.cart-icon-on {
  background: linear-gradient(135deg, #d96a34, #c4552a);
}

.cart-emoji {
  font-size: 40rpx;
}

.badge {
  position: absolute;
  top: -6rpx;
  right: -6rpx;
  min-width: 34rpx;
  height: 34rpx;
  border-radius: 17rpx;
  background-color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 6rpx;
}

.badge-text {
  font-size: 20rpx;
  color: var(--bz-orange);
  font-weight: 700;
}

.amount-box {
  margin-left: 20rpx;
}

.amount-row {
  display: flex;
  align-items: baseline;
}

.cur {
  color: #fff;
  font-size: 22rpx;
}

.amount {
  color: #fff;
  font-size: 36rpx;
  font-weight: 700;
  margin-left: 2rpx;
}

.amount-tip {
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.55);
}

.empty-tip {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.7);
}

.right {
  width: 200rpx;
  height: 76rpx;
  border-radius: 38rpx;
  background: linear-gradient(135deg, #d96a34, #c4552a);
  display: flex;
  align-items: center;
  justify-content: center;
}

.right-off {
  background: #4a3a31;
}

.right-text {
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;
}
</style>
