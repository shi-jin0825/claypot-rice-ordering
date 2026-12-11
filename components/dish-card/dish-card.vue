<template>
  <view class="dish-card" @tap="onCard">
    <!-- 图片占位：无授权图片资源时用色块 + 首字，避免加载失败留白 -->
    <view class="thumb" :class="toneClass">
      <text class="thumb-char">{{ dish.short }}</text>
      <text v-if="dish.tags && dish.tags.indexOf('招牌') > -1" class="thumb-badge">招牌</text>
    </view>

    <view class="main">
      <view class="title-row">
        <text class="name ellipsis">{{ dish.name }}</text>
        <text v-if="tagText" class="tag">{{ tagText }}</text>
      </view>

      <text class="desc">{{ dish.desc }}</text>

      <view class="meta">
        <text class="sales">月售 {{ dish.sales }}</text>
        <text v-if="dish.spicyLevel > 0" class="spicy">{{ dish.spicyLevel === 2 ? '中辣' : '微辣' }}</text>
      </view>

      <view class="foot">
        <view class="price">
          <text class="cur">¥</text>
          <text class="num">{{ priceInt }}</text>
          <text v-if="dish.originPrice && dish.originPrice > dish.price" class="origin">
            ¥{{ originInt }}
          </text>
        </view>

        <view class="stepper">
          <view v-if="qty > 0" class="btn btn-minus" @tap.stop="onMinus">
            <text class="sign">−</text>
          </view>
          <text v-if="qty > 0" class="qty">{{ qty }}</text>
          <view class="btn btn-plus" @tap.stop="onAdd">
            <text class="sign">+</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'dish-card',
  props: {
    dish: {
      type: Object,
      default: function () {
        return {}
      }
    },
    qty: {
      type: Number,
      default: 0
    }
  },
  emits: ['add', 'minus', 'detail'],
  computed: {
    priceInt() {
      return Math.round((this.dish.price || 0) / 100)
    },
    originInt() {
      return Math.round((this.dish.originPrice || 0) / 100)
    },
    tagText() {
      const tags = this.dish.tags || []
      // 招牌已在缩略图角标展示，这里取第二个有价值的标签
      const rest = tags.filter(function (t) {
        return t !== '招牌'
      })
      return rest[0] || ''
    },
    toneClass() {
      // 按分类给不同暖色调，视觉上区分区块
      const map = { c1: 'tone-1', c2: 'tone-2', c3: 'tone-3', c4: 'tone-4', c5: 'tone-5', c6: 'tone-6' }
      return map[this.dish.categoryId] || 'tone-2'
    }
  },
  methods: {
    onAdd() {
      this.$emit('add', this.dish)
    },
    onMinus() {
      this.$emit('minus', this.dish)
    },
    onCard() {
      this.$emit('detail', this.dish)
    }
  }
}
</script>

<style scoped>
.dish-card {
  display: flex;
  padding: 24rpx 20rpx;
  background-color: var(--bz-card);
  border-radius: 20rpx;
  margin-bottom: 20rpx;
}

.thumb {
  position: relative;
  width: 168rpx;
  height: 168rpx;
  border-radius: 16rpx;
  margin-right: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tone-1 {
  background: linear-gradient(140deg, #c4552a, #8a3316);
}
.tone-2 {
  background: linear-gradient(140deg, #a9683c, #6f3b1f);
}
.tone-3 {
  background: linear-gradient(140deg, #d0a061, #a07535);
}
.tone-4 {
  background: linear-gradient(140deg, #7f9a63, #55703f);
}
.tone-5 {
  background: linear-gradient(140deg, #d0b13f, #a08a22);
}
.tone-6 {
  background: linear-gradient(140deg, #b0846a, #7e5b46);
}

.thumb-char {
  font-size: 64rpx;
  color: rgba(255, 255, 255, 0.92);
  font-weight: 600;
  letter-spacing: 2rpx;
}

.thumb-badge {
  position: absolute;
  left: 0;
  top: 0;
  padding: 2rpx 10rpx;
  font-size: 18rpx;
  color: #fff;
  background-color: rgba(0, 0, 0, 0.32);
  border-top-left-radius: 16rpx;
  border-bottom-right-radius: 12rpx;
}

.main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.title-row {
  display: flex;
  align-items: center;
}

.name {
  font-size: 30rpx;
  font-weight: 600;
  color: var(--bz-text);
  max-width: 380rpx;
}

.tag {
  margin-left: 10rpx;
  font-size: 18rpx;
  color: var(--bz-orange);
  border: 1rpx solid rgba(196, 85, 42, 0.4);
  border-radius: 6rpx;
  padding: 0 6rpx;
  flex-shrink: 0;
}

.desc {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: var(--bz-text-2);
  line-height: 1.45;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.meta {
  display: flex;
  align-items: center;
  margin-top: 6rpx;
}

.sales {
  font-size: 20rpx;
  color: var(--bz-text-3);
}

.spicy {
  margin-left: 12rpx;
  font-size: 20rpx;
  color: var(--bz-danger);
}

.foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 8rpx;
}

.price {
  display: flex;
  align-items: baseline;
}

.cur {
  font-size: 22rpx;
  color: var(--bz-orange);
  font-weight: 600;
}

.num {
  font-size: 38rpx;
  color: var(--bz-orange);
  font-weight: 700;
  line-height: 1;
  margin-left: 2rpx;
}

.origin {
  margin-left: 10rpx;
  font-size: 22rpx;
  color: var(--bz-text-3);
  text-decoration: line-through;
}

.stepper {
  display: flex;
  align-items: center;
}

.btn {
  width: 52rpx;
  height: 52rpx;
  border-radius: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-plus {
  background: linear-gradient(135deg, #d96a34, var(--bz-orange));
}

.btn-minus {
  background-color: #fff;
  border: 2rpx solid var(--bz-line);
}

.sign {
  font-size: 34rpx;
  line-height: 1;
  color: #fff;
  margin-top: -2rpx;
}

.btn-minus .sign {
  color: var(--bz-orange);
}

.qty {
  min-width: 44rpx;
  text-align: center;
  font-size: 28rpx;
  font-weight: 600;
  color: var(--bz-text);
}
</style>
