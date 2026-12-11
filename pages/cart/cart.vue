<template>
  <view class="page">
    <!-- 空态 -->
    <empty-state
      v-if="!items.length"
      icon="🍚"
      text="购物车还是空的，去选一煲吧"
      action-text="去点餐"
      @action="goMenu"
    />

    <block v-else>
      <!-- 桌号 / 人数 -->
      <view class="card bz-card">
        <view class="row" @tap="openTableSheet">
          <text class="row-label">桌号</text>
          <view class="row-value">
            <text class="table-no">{{ tableNo }}</text>
            <text class="row-arrow">›</text>
          </view>
        </view>
        <view class="row">
          <text class="row-label">用餐人数</text>
          <view class="stepper">
            <view class="sbtn" @tap="changePeople(-1)"><text class="ssign">−</text></view>
            <text class="sqty">{{ people }}</text>
            <view class="sbtn sbtn-plus" @tap="changePeople(1)"><text class="ssign ssign-plus">+</text></view>
          </view>
        </view>
      </view>

      <!-- 已选菜品 -->
      <view class="card bz-card">
        <view class="card-head">
          <text class="card-title">已选 {{ count }} 件</text>
          <text class="card-action" @tap="clearAll">清空</text>
        </view>

        <view v-for="it in items" :key="it.key" class="line">
          <view class="line-thumb">
            <text class="line-char">{{ it.short }}</text>
          </view>
          <view class="line-main">
            <text class="line-name">{{ it.name }}</text>
            <text v-if="it.optionText" class="line-opt">{{ it.optionText }}</text>
            <text v-if="it.remark" class="line-remark">备注：{{ it.remark }}</text>
            <view class="line-foot">
              <text class="line-price">¥{{ (it.unitPrice / 100).toFixed(2) }}</text>
              <view class="stepper stepper-sm">
                <view class="sbtn sbtn-sm" @tap="minus(it)"><text class="ssign">−</text></view>
                <text class="sqty sqty-sm">{{ it.qty }}</text>
                <view class="sbtn sbtn-plus sbtn-sm" @tap="plus(it)"><text class="ssign ssign-plus">+</text></view>
              </view>
            </view>
          </view>
        </view>

        <!-- 智能搭配建议 -->
        <view v-if="suggestion" class="suggest">
          <view class="suggest-text">
            <text class="suggest-title">搭配建议</text>
            <text class="suggest-desc">{{ suggestion.text }}</text>
          </view>
          <view class="suggest-btn" @tap="addSuggestion">
            <text class="suggest-btn-text">+ {{ suggestion.dish.name }}</text>
          </view>
        </view>
      </view>

      <!-- 备注 -->
      <view class="card bz-card">
        <view class="card-head">
          <text class="card-title">整单备注</text>
        </view>
        <textarea
          v-model="remark"
          class="remark"
          placeholder="例如：一起上 / 先上汤 / 有小孩要餐具"
          placeholder-class="ph"
          maxlength="80"
        />
        <view class="pref-line">
          <text class="pref-line-label">已按你的偏好：</text>
          <text class="pref-line-value">{{ prefText }}</text>
        </view>
      </view>

      <!-- 结算 -->
      <view class="card bz-card settle">
        <view class="settle-row">
          <text class="settle-label">菜品合计</text>
          <text class="settle-value">¥{{ amountText }}</text>
        </view>
        <view class="settle-row">
          <text class="settle-label">餐具 / 茶位</text>
          <text class="settle-value">到店结算</text>
        </view>
        <view class="settle-row settle-total">
          <text class="settle-total-label">合计</text>
          <text class="settle-total-value">¥{{ amountText }}</text>
        </view>
        <text class="settle-tip">{{ timeTip }}</text>
      </view>

      <view class="bottom-space"></view>

      <!-- 底部提交 -->
      <view class="submit-bar safe-bottom">
        <view class="submit-left">
          <text class="submit-cur">¥</text>
          <text class="submit-amount">{{ amountText }}</text>
        </view>
        <view class="submit-btn" :class="{ 'submit-btn-off': submitting }" @tap="onSubmit">
          <text class="submit-btn-text">{{ submitting ? '提交中…' : '提交订单' }}</text>
        </view>
      </view>
    </block>

    <!-- 桌号弹层 -->
    <view v-if="showTableSheet" class="mask" @tap="showTableSheet = false">
      <view class="sheet" @tap.stop>
        <text class="sheet-title">修改桌号</text>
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
  </view>
</template>

<script>
import { createOrder, getMenu } from '@/services/api'
import {
  cart,
  addItem,
  changeQty,
  clearCart,
  totalCount,
  totalAmount,
  toOrderItems,
  setTable,
  setPeople,
  stapleCount
} from '@/store/cart'
import { getPreference, getTableNo } from '@/utils/storage'
import { suggestMissing } from '@/utils/recommend'

export default {
  data() {
    return {
      pref: {},
      remark: '',
      submitting: false,
      showTableSheet: false,
      tables: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B1', 'B2', 'B3', 'B4'],
      dishes: [],
      tableNo: ''
    }
  },
  computed: {
    items() {
      return cart.items.map(function (it) {
        return Object.assign({}, it, {
          optionText: (it.options || [])
            .map(function (o) {
              return o.label
            })
            .join(' / ')
        })
      })
    },
    count() {
      return totalCount()
    },
    amount() {
      return totalAmount()
    },
    amountText() {
      return (this.amount / 100).toFixed(2)
    },
    people() {
      return cart.people
    },
    suggestion() {
      return suggestMissing(cart.items, this.dishes, this.pref)
    },
    prefText() {
      const p = this.pref
      const parts = []
      if (p.avoid && p.avoid.length) parts.push('忌' + p.avoid.join('、'))
      if (p.crispy) parts.push(p.crispy)
      if (p.spicy) parts.push(p.spicy)
      if (p.remark) parts.push(p.remark)
      return parts.length ? parts.join(' · ') : '未设置（可在「我的-口味偏好」里配）'
    },
    timeTip() {
      const n = stapleCount()
      const minutes = 18 + Math.max(0, n - 1) * 3
      return '现点现煲，预计 ' + minutes + ' 分钟出餐'
    }
  },
  onLoad() {
    this.pref = getPreference()
    this.tableNo = getTableNo() || '未选'
    this.loadDishes()
  },
  methods: {
    async loadDishes() {
      try {
        const menu = await getMenu()
        this.dishes = menu.dishes
        if (menu.store && menu.store.tables) this.tables = menu.store.tables
      } catch (e) {
        console.error('[cart] 菜单加载失败', e)
      }
    },
    goMenu() {
      uni.navigateBack({
        fail() {
          uni.reLaunch({ url: '/pages/index/index' })
        }
      })
    },
    minus(it) {
      changeQty(it.key, -1)
    },
    plus(it) {
      changeQty(it.key, 1)
    },
    clearAll() {
      uni.showModal({
        title: '清空购物车',
        content: '确定要清空已选菜品吗？',
        success(res) {
          if (res.confirm) clearCart()
        }
      })
    },
    addSuggestion() {
      const s = this.suggestion
      if (!s) return
      addItem(s.dish, [], 1, '')
    },
    changePeople(delta) {
      setPeople(this.people + delta)
    },
    openTableSheet() {
      this.showTableSheet = true
    },
    pickTable(t) {
      setTable(t)
      this.tableNo = t
      this.showTableSheet = false
    },
    async onSubmit() {
      if (this.submitting) return
      if (!this.items.length) return
      if (!this.tableNo || this.tableNo === '未选') {
        this.showTableSheet = true
        uni.showToast({ title: '请先选桌号', icon: 'none' })
        return
      }

      this.submitting = true
      uni.showLoading({ title: '提交中', mask: true })

      try {
        const order = await createOrder({
          tableNo: this.tableNo,
          people: this.people,
          items: toOrderItems(),
          remark: this.remark.trim(),
          prefSnapshot: this.pref
        })
        clearCart()
        uni.hideLoading()
        uni.redirectTo({
          url: '/pages/order-detail/order-detail?id=' + order.id + '&from=create'
        })
      } catch (e) {
        uni.hideLoading()
        console.error('[cart] 下单失败', e)
        uni.showToast({ title: e.message || '下单失败，请重试', icon: 'none' })
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style>
.page {
  min-height: 100vh;
  background-color: var(--bz-bg);
  padding: 20rpx 24rpx 0;
}

.card {
  padding: 8rpx 24rpx;
  margin-bottom: 20rpx;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 0 16rpx;
}

.card-title {
  font-size: 28rpx;
  font-weight: 700;
}

.card-action {
  font-size: 24rpx;
  color: var(--bz-text-3);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 26rpx 0;
  border-bottom: 2rpx solid var(--bz-line);
}

.row:last-child {
  border-bottom: none;
}

.row-label {
  font-size: 26rpx;
  color: var(--bz-text-2);
}

.row-value {
  display: flex;
  align-items: center;
}

.table-no {
  font-size: 30rpx;
  font-weight: 700;
  color: var(--bz-brown);
}

.row-arrow {
  font-size: 30rpx;
  color: var(--bz-text-3);
  margin-left: 8rpx;
}

.stepper {
  display: flex;
  align-items: center;
}

.sbtn {
  width: 56rpx;
  height: 56rpx;
  border-radius: 28rpx;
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

.sbtn-sm {
  width: 48rpx;
  height: 48rpx;
  border-radius: 24rpx;
}

.ssign {
  font-size: 30rpx;
  line-height: 1;
  color: var(--bz-orange);
}

.ssign-plus {
  color: #fff;
}

.sqty {
  min-width: 60rpx;
  text-align: center;
  font-size: 28rpx;
  font-weight: 600;
}

.sqty-sm {
  min-width: 48rpx;
  font-size: 26rpx;
}

/* 菜品行 */
.line {
  display: flex;
  padding: 20rpx 0;
  border-top: 2rpx solid var(--bz-line);
}

.line-thumb {
  width: 120rpx;
  height: 120rpx;
  border-radius: 14rpx;
  background: linear-gradient(140deg, #b06a42, #7a3e22);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.line-char {
  font-size: 44rpx;
  color: rgba(255, 255, 255, 0.9);
  font-weight: 600;
}

.line-main {
  flex: 1;
  min-width: 0;
}

.line-name {
  font-size: 28rpx;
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
  font-size: 22rpx;
  color: var(--bz-orange);
  margin-top: 4rpx;
}

.line-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10rpx;
}

.line-price {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--bz-orange);
}

/* 搭配建议 */
.suggest {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 12rpx 0 20rpx;
  padding: 20rpx;
  border-radius: 14rpx;
  background-color: rgba(224, 169, 79, 0.14);
}

.suggest-text {
  flex: 1;
  min-width: 0;
}

.suggest-title {
  display: block;
  font-size: 24rpx;
  font-weight: 700;
  color: #8a5a1f;
}

.suggest-desc {
  display: block;
  font-size: 20rpx;
  color: #9a7440;
  margin-top: 4rpx;
}

.suggest-btn {
  padding: 10rpx 20rpx;
  border-radius: 24rpx;
  background-color: #fff;
  border: 2rpx solid var(--bz-gold);
  flex-shrink: 0;
  margin-left: 16rpx;
}

.suggest-btn-text {
  font-size: 22rpx;
  color: #8a5a1f;
  font-weight: 600;
}

/* 备注 */
.remark {
  width: 100%;
  height: 140rpx;
  background-color: #f7f1e8;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  font-size: 24rpx;
  margin-bottom: 16rpx;
}

.ph {
  color: var(--bz-text-3);
  font-size: 24rpx;
}

.pref-line {
  display: flex;
  padding: 0 0 20rpx;
}

.pref-line-label {
  font-size: 22rpx;
  color: var(--bz-text-3);
}

.pref-line-value {
  flex: 1;
  font-size: 22rpx;
  color: var(--bz-text-2);
}

/* 结算 */
.settle {
  padding: 8rpx 24rpx 20rpx;
}

.settle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 0;
}

.settle-label {
  font-size: 24rpx;
  color: var(--bz-text-2);
}

.settle-value {
  font-size: 24rpx;
  color: var(--bz-text);
}

.settle-total {
  border-top: 2rpx solid var(--bz-line);
  margin-top: 8rpx;
  padding-top: 20rpx;
}

.settle-total-label {
  font-size: 26rpx;
  font-weight: 700;
}

.settle-total-value {
  font-size: 36rpx;
  font-weight: 700;
  color: var(--bz-orange);
}

.settle-tip {
  display: block;
  font-size: 20rpx;
  color: var(--bz-text-3);
  margin-top: 8rpx;
}

.bottom-space {
  height: 160rpx;
}

/* 提交栏 */
.submit-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 108rpx;
  background-color: var(--bz-card);
  border-top: 2rpx solid var(--bz-line);
  display: flex;
  align-items: center;
  padding: 0 24rpx;
  z-index: 800;
}

.submit-left {
  flex: 1;
  display: flex;
  align-items: baseline;
}

.submit-cur {
  font-size: 22rpx;
  color: var(--bz-orange);
}

.submit-amount {
  font-size: 40rpx;
  font-weight: 700;
  color: var(--bz-orange);
  margin-left: 2rpx;
}

.submit-btn {
  width: 300rpx;
  height: 80rpx;
  border-radius: 40rpx;
  background: linear-gradient(135deg, #d96a34, var(--bz-orange));
  display: flex;
  align-items: center;
  justify-content: center;
}

.submit-btn-off {
  opacity: 0.6;
}

.submit-btn-text {
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
}

/* 桌号弹层 */
.mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background-color: rgba(43, 33, 28, 0.45);
  z-index: 950;
  display: flex;
  align-items: flex-end;
}

.sheet {
  width: 100%;
  background-color: var(--bz-card);
  border-top-left-radius: 28rpx;
  border-top-right-radius: 28rpx;
  padding: 28rpx;
  padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
}

.sheet-title {
  font-size: 30rpx;
  font-weight: 700;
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
}

.table-item-on .table-text {
  color: var(--bz-orange);
}
</style>
