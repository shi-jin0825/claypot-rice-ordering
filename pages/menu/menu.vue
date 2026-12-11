<template>
  <view class="page">
    <!-- 顶部信息条 -->
    <view class="topbar">
      <view class="top-left">
        <text class="table-text">{{ tableNo }} 桌</text>
        <text class="dot">·</text>
        <view class="people">
          <view class="pbtn" @tap="changePeople(-1)"><text class="psign">−</text></view>
          <text class="pnum">{{ people }} 人</text>
          <view class="pbtn pbtn-plus" @tap="changePeople(1)"><text class="psign psign-plus">+</text></view>
        </view>
      </view>
      <view class="pref-chip" @tap="goPreference">
        <text class="pref-chip-text">{{ prefSummary }}</text>
      </view>
    </view>

    <!-- 智能推荐横滑 -->
    <scroll-view v-if="tips.length" class="rec" scroll-x :show-scrollbar="false">
      <view class="rec-inner">
        <view class="rec-title">
          <text class="rec-title-main">猜你想吃</text>
          <text class="rec-title-sub">按你的口味排的</text>
        </view>
        <view v-for="r in tips" :key="r.dish.id" class="rec-card" @tap="onAdd(r.dish)">
          <view class="rec-thumb">
            <text class="rec-char">{{ r.dish.short }}</text>
          </view>
          <text class="rec-name">{{ r.dish.name }}</text>
          <text class="rec-reason">{{ r.reason }}</text>
          <text class="rec-price">¥{{ (r.dish.price / 100).toFixed(0) }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 分类 + 菜品 -->
    <view class="body">
      <scroll-view class="cats" scroll-y :show-scrollbar="false">
        <view
          v-for="c in categories"
          :key="c.id"
          class="cat"
          :class="{ 'cat-on': c.id === activeCatId }"
          @tap="onCatTap(c.id)"
        >
          <text class="cat-icon">{{ c.icon }}</text>
          <text class="cat-name">{{ c.name }}</text>
        </view>
        <view class="cats-pad"></view>
      </scroll-view>

      <scroll-view
        class="list"
        scroll-y
        :scroll-into-view="anchor"
        :scroll-with-animation="true"
        :show-scrollbar="false"
        @scroll="onListScroll"
      >
        <view v-for="g in groups" :key="g.cat.id" :id="'cat-' + g.cat.id" class="cat-block">
          <view class="cat-block-head">
            <text class="cat-block-name">{{ g.cat.name }}</text>
            <text class="cat-block-count">{{ g.dishes.length }} 款</text>
          </view>

          <dish-card
            v-for="d in g.dishes"
            :key="d.id"
            :dish="d"
            :qty="qty[d.id] || 0"
            @add="onAdd"
            @minus="onMinus"
            @detail="onAdd"
          />
        </view>

        <view class="list-pad"></view>
      </scroll-view>
    </view>

    <!-- 底部购物车 -->
    <cart-bar :count="cartCount" :amount="cartAmount" @submit="goCart" @open="goCart" />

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
import { recommend } from '@/utils/recommend'

export default {
  data() {
    return {
      categories: [],
      groups: [],
      dishes: [],
      tips: [],
      pref: {},
      tableNo: '',
      people: 2,
      activeCatId: '',
      anchor: '',
      showSpec: false,
      curDish: {},
      offsets: [], // [{ id, top }] 右侧各分类相对列表顶部的偏移
      lockScroll: false,
      loading: true
    }
  },
  computed: {
    qty() {
      // 读响应式购物车，任何数量变化自动刷新卡片步进器
      return qtyMap()
    },
    cartCount() {
      return cart.items.reduce(function (s, it) {
        return s + it.qty
      }, 0)
    },
    cartAmount() {
      return cart.items.reduce(function (s, it) {
        return s + it.unitPrice * it.qty
      }, 0)
    },
    prefSummary() {
      const p = this.pref
      const parts = []
      if (p.avoid && p.avoid.length) parts.push('忌' + p.avoid.join('/'))
      if (p.crispy) parts.push(p.crispy.replace(/（.*?）/g, ''))
      return parts.length ? parts.join(' · ') : '设置口味偏好'
    }
  },
  onLoad(options) {
    const tableNo = (options && options.tableNo) || getTableNo()
    this.tableNo = tableNo || '—'
    if (tableNo) setTable(tableNo)
    this.pref = getPreference()
    this.people = cart.people || 2
    this.loadData()
  },
  onShow() {
    // 从偏好页返回时同步最新偏好（推荐随之更新，不发请求）
    this.pref = getPreference()
    if (this.dishes.length) {
      this.tips = recommend(this.dishes, this.pref, 6)
    }
  },
  onReady() {
    this.measureOffsets()
  },
  methods: {
    async loadData() {
      this.loading = true
      try {
        const menu = await getMenu()
        this.dishes = menu.dishes
        this.categories = menu.categories
        this.groups = menu.categories.map(function (c) {
          return {
            cat: c,
            dishes: menu.dishes.filter(function (d) {
              return d.categoryId === c.id
            })
          }
        })
        this.activeCatId = this.categories[0] ? this.categories[0].id : ''
        this.tips = recommend(menu.dishes, this.pref, 6)
        // 等列表渲染完成再量偏移（渲染后布局才有真实位置）
        const self = this
        this.$nextTick(function () {
          self.measureOffsets()
        })
        setTimeout(function () {
          self.measureOffsets()
        }, 150)
      } catch (e) {
        console.error('[menu] 加载失败', e)
        uni.showToast({ title: '菜单加载失败', icon: 'none' })
      } finally {
        this.loading = false
      }
    },

    /** 测量每个分类块相对滚动列表顶部的距离（滚动联动用） */
    measureOffsets() {
      const self = this
      const query = uni.createSelectorQuery().in(this)
      query.select('.list').boundingClientRect()
      query.selectAll('.cat-block').boundingClientRect()
      query.exec(function (res) {
        const listRect = res[0]
        const blocks = res[1] || []
        if (!listRect || !blocks.length) return
        self.offsets = blocks.map(function (b, i) {
          return {
            id: self.categories[i] ? self.categories[i].id : '',
            top: b.top - listRect.top
          }
        })
      })
    },

    onListScroll(e) {
      if (this.lockScroll) return
      const top = e.detail.scrollTop
      let current = ''
      for (let i = 0; i < this.offsets.length; i++) {
        if (top + 10 >= this.offsets[i].top) current = this.offsets[i].id
      }
      if (current && current !== this.activeCatId) this.activeCatId = current
    },

    onCatTap(id) {
      this.activeCatId = id
      this.lockScroll = true
      this.anchor = ''
      const self = this
      // 先清空再赋值，保证同一个 id 也能触发滚动
      setTimeout(function () {
        self.anchor = 'cat-' + id
        setTimeout(function () {
          self.lockScroll = false
        }, 380)
      }, 30)
    },

    changePeople(delta) {
      const next = Math.max(1, Math.min(this.people + delta, 20))
      this.people = next
      setPeople(next)
    },

    goPreference() {
      uni.navigateTo({ url: '/pages/preference/preference' })
    },

    onAdd(dish) {
      if (dish.specs && dish.specs.length) {
        this.curDish = dish
        this.showSpec = true
      } else {
        addItem(dish, [], 1, '')
        uni.showToast({ title: '已加入', icon: 'none' })
      }
    },

    onMinus(dish) {
      if (dish.specs && dish.specs.length) {
        const line = cart.items.filter(function (it) {
          return it.dishId === dish.id
        })[0]
        if (line) changeQty(line.key, -1)
        return
      }
      const line = cart.items.filter(function (it) {
        return it.dishId === dish.id
      })[0]
      if (line) changeQty(line.key, -1)
    },

    onSpecConfirm(payload) {
      addItem(payload.dish, payload.options, payload.qty, payload.remark)
      this.showSpec = false
      uni.showToast({ title: '已加入购物车', icon: 'none' })
    },

    goCart() {
      if (this.cartCount === 0) {
        uni.showToast({ title: '先选点菜吧', icon: 'none' })
        return
      }
      uni.navigateTo({ url: '/pages/cart/cart' })
    }
  }
}
</script>

<style>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: var(--bz-bg);
  overflow: hidden;
}

/* 顶部条 */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 24rpx;
  background-color: var(--bz-card);
  border-bottom: 2rpx solid var(--bz-line);
}

.top-left {
  display: flex;
  align-items: center;
}

.table-text {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--bz-brown);
}

.dot {
  margin: 0 12rpx;
  color: var(--bz-text-3);
}

.people {
  display: flex;
  align-items: center;
}

.pbtn {
  width: 44rpx;
  height: 44rpx;
  border-radius: 22rpx;
  border: 2rpx solid var(--bz-line);
  display: flex;
  align-items: center;
  justify-content: center;
}

.pbtn-plus {
  background-color: rgba(196, 85, 42, 0.1);
  border-color: var(--bz-orange);
}

.psign {
  font-size: 26rpx;
  color: var(--bz-text-2);
  line-height: 1;
}

.psign-plus {
  color: var(--bz-orange);
}

.pnum {
  min-width: 72rpx;
  text-align: center;
  font-size: 26rpx;
}

.pref-chip {
  max-width: 300rpx;
  padding: 8rpx 20rpx;
  border-radius: 24rpx;
  background-color: rgba(224, 169, 79, 0.16);
}

.pref-chip-text {
  font-size: 22rpx;
  color: #8a5a1f;
}

/* 推荐横滑 */
.rec {
  background-color: var(--bz-card);
  border-bottom: 2rpx solid var(--bz-line);
  white-space: nowrap;
}

.rec-inner {
  display: flex;
  align-items: center;
  padding: 16rpx 20rpx 20rpx;
}

.rec-title {
  flex-shrink: 0;
  width: 120rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
  margin-right: 12rpx;
}

.rec-title-main {
  font-size: 24rpx;
  font-weight: 700;
  color: var(--bz-brown);
}

.rec-title-sub {
  font-size: 18rpx;
  color: var(--bz-text-3);
  margin-top: 4rpx;
}

.rec-card {
  flex-shrink: 0;
  width: 180rpx;
  margin-right: 16rpx;
  padding: 12rpx;
  border-radius: 16rpx;
  background-color: #faf3ea;
  display: flex;
  flex-direction: column;
}

.rec-thumb {
  width: 100%;
  height: 96rpx;
  border-radius: 12rpx;
  background: linear-gradient(140deg, #c4552a, #8a3316);
  display: flex;
  align-items: center;
  justify-content: center;
}

.rec-char {
  font-size: 36rpx;
  color: rgba(255, 255, 255, 0.9);
  font-weight: 600;
}

.rec-name {
  font-size: 22rpx;
  color: var(--bz-text);
  margin-top: 8rpx;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.rec-reason {
  font-size: 18rpx;
  color: var(--bz-orange);
  margin-top: 2rpx;
}

.rec-price {
  font-size: 24rpx;
  font-weight: 700;
  color: var(--bz-orange);
  margin-top: 4rpx;
}

/* 主体 */
.body {
  flex: 1;
  height: 0;
  display: flex;
  padding-bottom: 108rpx;
}

.cats {
  width: 176rpx;
  height: 100%;
  background-color: #f3eadf;
}

.cat {
  padding: 26rpx 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.cat-on {
  background-color: var(--bz-card);
}

.cat-on::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 6rpx;
  height: 44rpx;
  background-color: var(--bz-orange);
  border-radius: 3rpx;
}

.cat-icon {
  font-size: 26rpx;
}

.cat-name {
  font-size: 22rpx;
  color: var(--bz-text-2);
  margin-top: 6rpx;
  text-align: center;
}

.cat-on .cat-name {
  color: var(--bz-brown);
  font-weight: 700;
}

.cats-pad {
  height: 40rpx;
}

.list {
  flex: 1;
  height: 100%;
  padding: 0 20rpx;
  background-color: var(--bz-bg);
}

.cat-block {
  padding-top: 20rpx;
}

.cat-block-head {
  display: flex;
  align-items: baseline;
  margin-bottom: 16rpx;
}

.cat-block-name {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--bz-text);
}

.cat-block-count {
  font-size: 20rpx;
  color: var(--bz-text-3);
  margin-left: 10rpx;
}

.list-pad {
  height: 40rpx;
}
</style>
