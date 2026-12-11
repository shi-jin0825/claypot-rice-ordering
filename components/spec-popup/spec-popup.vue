<template>
  <view v-if="visible" class="mask" @tap="onClose">
    <view class="sheet" @tap.stop>
      <!-- 头部 -->
      <view class="head">
        <view class="head-thumb">
          <text class="head-char">{{ dish.short }}</text>
        </view>
        <view class="head-info">
          <text class="head-name">{{ dish.name }}</text>
          <text class="head-desc">{{ dish.desc }}</text>
          <view class="head-price">
            <text class="cur">¥</text>
            <text class="num">{{ unitYuan }}</text>
            <text v-if="hasExtra" class="extra-tip">（含加料）</text>
          </view>
        </view>
        <view class="close" @tap="onClose">✕</view>
      </view>

      <scroll-view scroll-y class="body">
        <!-- 规格组 -->
        <view v-for="g in groups" :key="g.key" class="group">
          <view class="group-title">
            <text class="group-name">{{ g.name }}</text>
            <text class="group-hint">{{ g.multi ? '可多选' : g.required ? '必选' : '可选' }}</text>
          </view>
          <view class="opts">
            <view
              v-for="o in g.options"
              :key="o.label"
              class="opt"
              :class="{ 'opt-on': isOn(g.key, o.label) }"
              @tap="onToggle(g, o)"
            >
              <text class="opt-label">{{ o.label }}</text>
              <text v-if="o.delta > 0" class="opt-delta">+{{ o.delta / 100 }}</text>
            </view>
          </view>
        </view>

        <!-- 单品备注 -->
        <view class="group">
          <view class="group-title">
            <text class="group-name">单品备注</text>
            <text class="group-hint">选填，厨房可见</text>
          </view>
          <input
            v-model="remark"
            class="remark-input"
            placeholder="例如：多酱汁、免葱、饭少一点"
            placeholder-class="ph"
            maxlength="40"
          />
        </view>
      </scroll-view>

      <!-- 底部 -->
      <view class="foot">
        <view class="stepper">
          <view class="sbtn" @tap="onMinus"><text class="ssign">−</text></view>
          <text class="sqty">{{ qty }}</text>
          <view class="sbtn sbtn-plus" @tap="onPlus"><text class="ssign ssign-plus">+</text></view>
        </view>
        <view class="confirm" :class="{ 'confirm-off': !canConfirm }" @tap="onConfirm">
          <text class="confirm-text">加入购物车</text>
          <text class="confirm-amount">¥{{ totalYuan }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'spec-popup',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    dish: {
      type: Object,
      default: function () {
        return {}
      }
    },
    // 用户口味偏好：默认锅巴程度按偏好预选，少一步操作
    pref: {
      type: Object,
      default: function () {
        return {}
      }
    }
  },
  emits: ['close', 'confirm'],
  data() {
    return {
      qty: 1,
      remark: '',
      // 选中态：{ 规格key: [label, ...] }
      selected: {}
    }
  },
  computed: {
    groups() {
      return this.dish.specs || []
    },
    selectedOptions() {
      const self = this
      const out = []
      this.groups.forEach(function (g) {
        const labels = self.selected[g.key] || []
        g.options.forEach(function (o) {
          if (labels.indexOf(o.label) > -1) {
            out.push({ key: g.key, name: g.name, label: o.label, delta: o.delta || 0 })
          }
        })
      })
      return out
    },
    extraSum() {
      return this.selectedOptions.reduce(function (s, o) {
        return s + o.delta
      }, 0)
    },
    unitFen() {
      return (this.dish.price || 0) + this.extraSum
    },
    unitYuan() {
      return this.toYuan(this.unitFen)
    },
    totalYuan() {
      return this.toYuan(this.unitFen * this.qty)
    },
    hasExtra() {
      return this.extraSum > 0
    },
    canConfirm() {
      // 必选组必须有选中项
      const self = this
      return this.groups.every(function (g) {
        if (!g.required) return true
        return (self.selected[g.key] || []).length > 0
      })
    }
  },
  watch: {
    visible(val) {
      if (val) this.initSelections()
    },
    dish() {
      if (this.visible) this.initSelections()
    }
  },
  methods: {
    toYuan(fen) {
      const s = (fen / 100).toFixed(2)
      return s.endsWith('.00') ? s.slice(0, -3) : s
    },
    initSelections() {
      const self = this
      const sel = {}
      this.qty = 1
      this.remark = ''
      this.groups.forEach(function (g) {
        let pick = g.options
          .filter(function (o) {
            return o.default
          })
          .map(function (o) {
            return o.label
          })

        // 锅巴程度默认跟用户偏好走（偏好没配就用库里的默认项）
        if (g.key === 'crispy' && self.pref && self.pref.crispy) {
          const hit = g.options.filter(function (o) {
            return o.label === self.pref.crispy
          })[0]
          if (hit) pick = [hit.label]
        }
        // 辣度默认跟偏好走
        if (g.key === 'spicy' && self.pref && self.pref.spicy) {
          const hit = g.options.filter(function (o) {
            return o.label === self.pref.spicy
          })[0]
          if (hit) pick = [hit.label]
        }
        sel[g.key] = pick
      })
      this.selected = sel
    },
    isOn(key, label) {
      return (this.selected[key] || []).indexOf(label) > -1
    },
    onToggle(g, o) {
      const cur = (this.selected[g.key] || []).slice()
      const idx = cur.indexOf(o.label)

      if (g.multi) {
        if (idx > -1) cur.splice(idx, 1)
        else cur.push(o.label)
      } else {
        // 单选：再点一次可取消（非必选组）
        if (idx > -1 && !g.required) cur.length = 0
        else cur.splice(0, cur.length, o.label)
      }
      this.selected = Object.assign({}, this.selected, { [g.key]: cur })
    },
    onMinus() {
      if (this.qty > 1) this.qty -= 1
    },
    onPlus() {
      if (this.qty < 20) this.qty += 1
    },
    onClose() {
      this.$emit('close')
    },
    onConfirm() {
      if (!this.canConfirm) {
        uni.showToast({ title: '请先选择必选项', icon: 'none' })
        return
      }
      this.$emit('confirm', {
        dish: this.dish,
        qty: this.qty,
        options: this.selectedOptions,
        remark: this.remark.trim()
      })
    }
  }
}
</script>

<style scoped>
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
  max-height: 82vh;
  background-color: var(--bz-card);
  border-top-left-radius: 28rpx;
  border-top-right-radius: 28rpx;
  display: flex;
  flex-direction: column;
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

.head {
  display: flex;
  padding: 28rpx 28rpx 20rpx;
  border-bottom: 2rpx solid var(--bz-line);
  position: relative;
}

.head-thumb {
  width: 128rpx;
  height: 128rpx;
  border-radius: 16rpx;
  background: linear-gradient(140deg, #c4552a, #8a3316);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.head-char {
  font-size: 52rpx;
  color: rgba(255, 255, 255, 0.92);
  font-weight: 600;
}

.head-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.head-name {
  font-size: 32rpx;
  font-weight: 700;
}

.head-desc {
  font-size: 22rpx;
  color: var(--bz-text-2);
  margin-top: 6rpx;
  line-height: 1.4;
}

.head-price {
  display: flex;
  align-items: baseline;
  margin-top: 8rpx;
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
  margin-left: 2rpx;
}

.extra-tip {
  font-size: 20rpx;
  color: var(--bz-text-3);
  margin-left: 8rpx;
}

.close {
  position: absolute;
  right: 24rpx;
  top: 20rpx;
  width: 52rpx;
  height: 52rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bz-text-3);
  font-size: 28rpx;
}

.body {
  max-height: 52vh;
  padding: 8rpx 28rpx;
}

.group {
  padding: 20rpx 0;
}

.group-title {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}

.group-name {
  font-size: 26rpx;
  font-weight: 600;
}

.group-hint {
  font-size: 20rpx;
  color: var(--bz-text-3);
  margin-left: 12rpx;
}

.opts {
  display: flex;
  flex-wrap: wrap;
}

.opt {
  display: flex;
  align-items: center;
  padding: 12rpx 24rpx;
  border-radius: 32rpx;
  background-color: #f7f1e8;
  margin-right: 16rpx;
  margin-bottom: 16rpx;
  border: 2rpx solid transparent;
}

.opt-on {
  background-color: rgba(196, 85, 42, 0.1);
  border-color: var(--bz-orange);
}

.opt-label {
  font-size: 24rpx;
  color: var(--bz-text);
}

.opt-on .opt-label {
  color: var(--bz-orange);
  font-weight: 600;
}

.opt-delta {
  font-size: 20rpx;
  color: var(--bz-orange);
  margin-left: 8rpx;
}

.remark-input {
  height: 76rpx;
  background-color: #f7f1e8;
  border-radius: 12rpx;
  padding: 0 20rpx;
  font-size: 24rpx;
  color: var(--bz-text);
}

.ph {
  color: var(--bz-text-3);
  font-size: 24rpx;
}

.foot {
  display: flex;
  align-items: center;
  padding: 20rpx 28rpx 24rpx;
  border-top: 2rpx solid var(--bz-line);
}

.stepper {
  display: flex;
  align-items: center;
  margin-right: 24rpx;
}

.sbtn {
  width: 60rpx;
  height: 60rpx;
  border-radius: 30rpx;
  border: 2rpx solid var(--bz-line);
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fff;
}

.sbtn-plus {
  background: linear-gradient(135deg, #d96a34, var(--bz-orange));
  border: none;
}

.ssign {
  font-size: 34rpx;
  line-height: 1;
  color: var(--bz-orange);
  margin-top: -2rpx;
}

.ssign-plus {
  color: #fff;
}

.sqty {
  min-width: 56rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: 600;
}

.confirm {
  flex: 1;
  height: 84rpx;
  border-radius: 42rpx;
  background: linear-gradient(135deg, #d96a34, var(--bz-orange));
  display: flex;
  align-items: center;
  justify-content: center;
}

.confirm-off {
  background: #e3d7c9;
}

.confirm-text {
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
}

.confirm-amount {
  color: #fff;
  font-size: 26rpx;
  margin-left: 12rpx;
  opacity: 0.92;
}
</style>
