# 瓦煲记 · 煲仔饭智能点单（uni-app + Vue3）

堂食扫码点单小程序。顾客扫桌码 → 自动带出桌号 → 按口味偏好智能推荐 → 选规格（锅巴程度/加料/辣度）→ 提交订单到后厨。
**本期不接支付**，下单后到店/柜台结算，因此不需要商户号即可上线。

---

## 一、快速启动（3 步）

1. 用 **HBuilderX** 打开本目录（`文件 → 导入 → 从本地目录导入`），无需 `npm install`。
2. `manifest.json` → 微信小程序配置 → 填入你的 **AppID**（没有可用测试号，功能不受影响）。
3. `运行 → 运行到小程序模拟器 → 微信开发者工具`。

首次进来没有桌号时，首页右上角「选桌号」手选一个即可；正式环境由桌贴小程序码带入。

> 用 CLI 的同学：`npx degit dcloudio/uni-preset-vue#vite my-project` 建空项目后，把本目录的
> `pages/ components/ store/ services/ utils/ mock/ cloudfunctions/ App.vue main.js pages.json manifest.json` 覆盖进去即可。

## 二、目录结构

```
baozai-rice/
├── pages.json               页面与 tabBar 配置
├── manifest.json            应用配置（AppID / 云函数目录 / vue3）
├── App.vue                  全局样式变量 + 扫码桌号解析
├── main.js                  Vue3 入口
├── uni.scss                 全局 scss 变量（备用）
│
├── pages/
│   ├── index/index.vue      门店首页（桌号确认 / 智能推荐 / 一键配一桌）
│   ├── menu/menu.vue        点餐页（左分类右列表滚动联动 / 推荐条 / 规格弹层）
│   ├── cart/cart.vue        确认订单（桌号人数 / 备注 / 搭配建议 / 提交）
│   ├── order-detail/…       订单详情（状态进度 / 催单 / 加菜 / 再来一单）
│   ├── orders/orders.vue    订单列表
│   ├── mine/mine.vue        我的（常点菜品 / 偏好入口 / 联系门店）
│   └── preference/…         口味偏好（忌口 / 默认锅巴 / 默认辣度 / 常用备注）
│
├── components/              easycom 自动注册，组件目录名=组件名
│   ├── dish-card/           菜品卡片（步进器）
│   ├── spec-popup/          规格选择弹层（自动按偏好预选）
│   ├── cart-bar/            底部购物车栏
│   └── empty-state/         空态
│
├── store/cart.js            购物车（Vue3 reactive 单例 + 本地缓存）
├── services/
│   ├── config.js            数据源开关（mock / cloud）
│   └── api.js               业务接口统一出口（含服务端价格重算逻辑）
├── utils/
│   ├── recommend.js         智能推荐引擎（打分 / 配一桌 / 搭配缺项）
│   ├── scene.js             小程序码 scene 解析（桌号）
│   ├── storage.js           本地缓存（桌号/购物车/偏好/订单）
│   └── format.js            金额与时间格式化（金额全部用「分」）
├── mock/data.js             菜品库 + 门店信息（19 道菜 6 个分类）
└── cloudfunctions/
    ├── menu/                菜单查询云函数
    └── order/               订单云函数（下单/列表/详情/加菜/催单）
```

## 三、智能点单做了什么

| 能力 | 实现位置 | 说明 |
|---|---|---|
| 猜你想吃 | `utils/recommend.js → recommend()` | 热度 45 分 + 偏好匹配 30 分打分排序，忌口命中降权（不硬过滤，因为葱/香菜可去） |
| 一键配一桌 | `buildCombo()` | 按人数配「一人一煲 + 一例汤 + 青菜 + 人均饮品」，可设预算上限，超预算先砍饮品再加小食；同时给出出餐时间估算 |
| 搭配缺项提醒 | `suggestMissing()` | 购物车里有主食但没汤/青菜/饮品时给一句提示 + 一键加购 |
| 偏好记忆 | `utils/storage.js` + `spec-popup` | 忌口、锅巴程度、辣度存本地，选规格时自动预选，少点两次手 |
| 桌号自动带入 | `App.vue` + `utils/scene.js` | 桌贴小程序码 `scene=t%3DA12` → 自动识别 A12 桌 |
| 常点复购 | `pages/mine/mine.vue` | 按历史订单聚合常点菜品，一键加购 |
| 出餐时间 | `cart.vue` / `buildCombo` | 首煲 18 分钟，每多一煲 +3 分钟（可按你店实际节奏改 `utils/recommend.js`） |

## 四、切到云开发（可选，本期 mock 已能跑通全流程）

**完整步骤见 [`docs/云开发部署手册.md`](docs/云开发部署手册.md)**，含分工表、验收清单、报错对照。摘要：

1. 开发者工具点「云开发」→ 新建环境 → 复制**环境 ID**（需正式 AppID，测试号不能开云开发）。
2. `services/config.js`：`DATA_SOURCE = 'cloud'`，`CLOUD_ENV = '你的环境ID'`。
3. 建集合：`categories`、`dishes`、`store`、`orders`。
4. 导入数据：用已生成的 `cloud-data/*.jsonl`（JSON Lines 格式，每行一条记录）。
5. 部署云函数：先 `node scripts/sync-cloud.mjs`（把 `cloudfunctions/` 同步进编译产物并补 `cloudfunctionRoot`），再在开发者工具里右键 `menu`/`order` →「上传并部署：云端安装依赖」。
6. `orders` 集合权限设为**仅创建者可读写**；`dishes/categories/store` 设为**所有用户可读、仅管理端可写**。

> 价格安全：`services/api.js` 与云函数 `order` 都会用菜品库重算单价和总额，前端改价无效。
> 云数据库文档是 `_id`，页面用的是 `id`，`services/api.js` 已做映射，切云不需要改页面。

### 数据维护脚本

| 脚本 | 作用 |
|---|---|
| `node scripts/gen-cloud-data.mjs` | 由 `mock/data.js` 生成 `cloud-data/*.jsonl` 导入文件（改完菜单重跑一次） |
| `node scripts/sync-cloud.mjs` | 把 `cloudfunctions/` 同步进 `unpackage/dist/**/mp-weixin`，并写 `cloudfunctionRoot` |

## 五、提审需要准备

- 类目：`餐饮服务` 相关类目，需**营业执照 + 食品经营许可证**（缺资质会被驳回，以微信官方最新类目资质要求为准）。
- 若有「扫码点餐」能力诉求，可在后台申请，但基础点单用普通小程序码即可。
- 不收集手机号、位置、身份信息，首期**无需隐私弹窗**；一旦后续加「获取手机号」必须同步配隐私保护指引。
- 文案不出现「分享得优惠」「关注才能点餐」等诱导表述。

## 六、已知待补

- 菜品真实图片（当前为 CSS 色块 + 首字占位，避免引入未授权素材）
- 后厨出单（小票机 / 后台看板），当前订单只落库
- 微信支付（需商户号，本期不做）
