<template>
  <view class="empty">
    <text class="icon">{{ icon }}</text>
    <text class="text">{{ text }}</text>
    <view v-if="actionText" class="action" @tap="$emit('action')">
      <text class="action-text">{{ actionText }}</text>
    </view>
  </view>
</template>

<script>
export default {
  name: 'empty-state',
  props: {
    icon: { type: String, default: '🍚' },
    text: { type: String, default: '这里还空着' },
    actionText: { type: String, default: '' }
  },
  emits: ['action']
}
</script>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
}

.icon {
  font-size: 88rpx;
  opacity: 0.55;
}

.text {
  margin-top: 20rpx;
  font-size: 26rpx;
  color: var(--bz-text-3);
}

.action {
  margin-top: 28rpx;
  padding: 12rpx 40rpx;
  border-radius: 32rpx;
  border: 2rpx solid var(--bz-orange);
}

.action-text {
  font-size: 26rpx;
  color: var(--bz-orange);
}
</style>
