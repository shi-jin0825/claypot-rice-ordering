<template>
  <view class="page">
    <view class="intro bz-card">
      <text class="intro-title">配一次，以后每次点单自动带上</text>
      <text class="intro-desc">
        忌口会在推荐里降权、下单时提示后厨；锅巴程度与辣度会自动预选到规格里，少点两次手。
      </text>
    </view>

    <!-- 忌口 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">忌口 / 不吃</text>
        <text class="section-tip">可多选</text>
      </view>
      <view class="chips">
        <view
          v-for="a in avoidList"
          :key="a"
          class="chip"
          :class="{ 'chip-on': avoid.indexOf(a) > -1 }"
          @tap="toggleAvoid(a)"
        >
          <text class="chip-text">{{ a }}</text>
        </view>
      </view>
    </view>

    <!-- 锅巴程度 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">默认锅巴程度</text>
        <text class="section-tip">煲仔饭的灵魂</text>
      </view>
      <view class="chips">
        <view
          v-for="c in crispyList"
          :key="c"
          class="chip"
          :class="{ 'chip-on': crispy === c }"
          @tap="crispy = c"
        >
          <text class="chip-text">{{ c }}</text>
        </view>
      </view>
    </view>

    <!-- 辣度 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">默认辣度</text>
        <text class="section-tip">店内辣椒酱</text>
      </view>
      <view class="chips">
        <view
          v-for="s in spicyList"
          :key="s"
          class="chip"
          :class="{ 'chip-on': spicy === s }"
          @tap="spicy = s"
        >
          <text class="chip-text">{{ s }}</text>
        </view>
      </view>
    </view>

    <!-- 常用备注 -->
    <view class="section">
      <view class="section-head">
        <text class="section-title">常用备注</text>
        <text class="section-tip">选填，随单带出</text>
      </view>
      <textarea
        v-model="remark"
        class="remark"
        placeholder="例如：少盐、多酱汁、饭少一半"
        placeholder-class="ph"
        maxlength="60"
      />
    </view>

    <view class="bottom-space"></view>

    <view class="save-bar safe-bottom">
      <view class="save-btn" @tap="save">
        <text class="save-text">保存偏好</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getPreference, savePreference } from '@/utils/storage'

export default {
  data() {
    return {
      avoidList: ['葱', '香菜', '蒜', '姜', '辣椒', '花生', '牛肉', '腊味', '咸鱼', '鸡蛋'],
      // 必须与 mock/data.js 里 CRISPY_SPEC / SPICY_SPEC 的 label 完全一致，才能自动预选
      crispyList: ['微焦（饭软）', '标准（有脆底）', '焦香（重锅巴）'],
      spicyList: ['不要辣', '微辣', '中辣'],
      avoid: [],
      crispy: '标准（有脆底）',
      spicy: '不要辣',
      remark: ''
    }
  },
  onLoad() {
    const p = getPreference()
    this.avoid = (p.avoid || []).slice()
    this.crispy = p.crispy || '标准（有脆底）'
    this.spicy = p.spicy || '不要辣'
    this.remark = p.remark || ''
  },
  methods: {
    toggleAvoid(a) {
      const i = this.avoid.indexOf(a)
      if (i > -1) this.avoid.splice(i, 1)
      else this.avoid.push(a)
      this.avoid = this.avoid.slice()
    },
    save() {
      savePreference({
        avoid: this.avoid,
        crispy: this.crispy,
        spicy: this.spicy,
        remark: this.remark.trim()
      })
      uni.showToast({ title: '已保存', icon: 'success' })
      setTimeout(function () {
        uni.navigateBack()
      }, 600)
    }
  }
}
</script>

<style>
.page {
  min-height: 100vh;
  background-color: var(--bz-bg);
  padding: 24rpx;
}

.intro {
  padding: 28rpx;
}

.intro-title {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: var(--bz-brown);
}

.intro-desc {
  display: block;
  font-size: 22rpx;
  color: var(--bz-text-2);
  line-height: 1.6;
  margin-top: 10rpx;
}

.section {
  margin-top: 32rpx;
}

.section-head {
  display: flex;
  align-items: baseline;
  margin-bottom: 16rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: 700;
}

.section-tip {
  font-size: 20rpx;
  color: var(--bz-text-3);
  margin-left: 12rpx;
}

.chips {
  display: flex;
  flex-wrap: wrap;
}

.chip {
  padding: 14rpx 28rpx;
  border-radius: 32rpx;
  background-color: var(--bz-card);
  border: 2rpx solid transparent;
  margin-right: 16rpx;
  margin-bottom: 16rpx;
}

.chip-on {
  background-color: rgba(196, 85, 42, 0.1);
  border-color: var(--bz-orange);
}

.chip-text {
  font-size: 24rpx;
  color: var(--bz-text);
}

.chip-on .chip-text {
  color: var(--bz-orange);
  font-weight: 600;
}

.remark {
  width: 100%;
  height: 160rpx;
  background-color: var(--bz-card);
  border-radius: 16rpx;
  padding: 20rpx;
  font-size: 24rpx;
}

.ph {
  color: var(--bz-text-3);
  font-size: 24rpx;
}

.bottom-space {
  height: 160rpx;
}

.save-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16rpx 24rpx;
  background-color: var(--bz-card);
  border-top: 2rpx solid var(--bz-line);
}

.save-btn {
  height: 84rpx;
  border-radius: 42rpx;
  background: linear-gradient(135deg, #d96a34, var(--bz-orange));
  display: flex;
  align-items: center;
  justify-content: center;
}

.save-text {
  font-size: 30rpx;
  color: #fff;
  font-weight: 600;
}
</style>
