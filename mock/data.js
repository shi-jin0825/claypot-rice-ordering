/**
 * 菜品与分类数据（mock 数据源）
 * ------------------------------------------------------------------
 * 价格统一用「分」存储，避免浮点误差：3200 = ¥32.00
 * 接云开发后，同结构数据存入 dishes / categories 集合，字段保持一致
 * ------------------------------------------------------------------
 * 字段说明：
 *  id            菜品 ID
 *  name          名称
 *  short         卡片占位字（无图时显示）
 *  categoryId    所属分类
 *  role          搭配角色：staple 主食 / soup 汤 / veg 青菜 / drink 饮品 / snack 小食
 *  price         现价（分）
 *  originPrice   原价（分），无则不展示
 *  desc          一句话描述
 *  tags          标签（招牌/热销/新品/素食…）
 *  sales         近 30 天销量，用于热度打分
 *  hot           人工热度 0-100
 *  spicyLevel    辣度 0 不辣 / 1 微辣 / 2 中辣
 *  contains      主要食材（忌口过滤用）
 *  specs         规格组，见下方 STAPLE_SPECS
 *  onSale        是否在售
 */

/* ---------- 主食（煲仔饭）通用规格 ---------- */

// 锅巴程度：煲仔饭的灵魂，必须让顾客选
const CRISPY_SPEC = {
  key: 'crispy',
  name: '锅巴程度',
  multi: false,
  required: true,
  options: [
    { label: '微焦（饭软）', delta: 0 },
    { label: '标准（有脆底）', delta: 0, default: true },
    { label: '焦香（重锅巴）', delta: 0 }
  ]
}

// 加料：可多选
function extraSpec(options) {
  return {
    key: 'extra',
    name: '加料',
    multi: true,
    required: false,
    options: options || [
      { label: '加窝蛋', delta: 300 },
      { label: '加青菜', delta: 400 },
      { label: '加腊味', delta: 800 }
    ]
  }
}

// 辣度（店内辣椒酱）
const SPICY_SPEC = {
  key: 'spicy',
  name: '辣度',
  multi: false,
  required: false,
  options: [
    { label: '不要辣', delta: 0, default: true },
    { label: '微辣', delta: 0 },
    { label: '中辣', delta: 0 }
  ]
}

function stapleSpecs(extraOptions) {
  // 深拷贝，避免多道菜共享同一份规格对象后被就地修改
  return JSON.parse(JSON.stringify([CRISPY_SPEC, extraSpec(extraOptions), SPICY_SPEC]))
}

/* ---------- 分类 ---------- */

export const categories = [
  { id: 'c1', name: '招牌煲仔饭', icon: '🔥' },
  { id: 'c2', name: '经典煲仔饭', icon: '🍚' },
  { id: 'c3', name: '老火炖汤', icon: '🥣' },
  { id: 'c4', name: '时令青菜', icon: '🥬' },
  { id: 'c5', name: '冰镇饮品', icon: '🧋' },
  { id: 'c6', name: '小食甜点', icon: '🥟' }
]

/* ---------- 菜品 ---------- */

export const dishes = [
  /* ===== 招牌煲仔饭 ===== */
  {
    id: 'd101',
    name: '腊味双拼煲仔饭',
    short: '腊',
    categoryId: 'c1',
    role: 'staple',
    price: 3200,
    originPrice: 3800,
    desc: '皇上皇腊肠 + 腊肉，豉油沿煲边淋一圈，脆底嘎嘣响',
    tags: ['招牌', '热销'],
    sales: 1420,
    hot: 96,
    spicyLevel: 0,
    contains: ['腊肠', '腊肉', '葱'],
    specs: stapleSpecs(),
    onSale: true
  },
  {
    id: 'd102',
    name: '豉汁排骨煲仔饭',
    short: '排',
    categoryId: 'c1',
    role: 'staple',
    price: 3000,
    desc: '豆豉蒜蓉腌足 4 小时，排骨滑嫩带汁',
    tags: ['招牌'],
    sales: 1180,
    hot: 92,
    spicyLevel: 1,
    contains: ['排骨', '豆豉', '葱'],
    specs: stapleSpecs([
      { label: '加窝蛋', delta: 300 },
      { label: '加排骨', delta: 900 },
      { label: '加青菜', delta: 400 }
    ]),
    onSale: true
  },
  {
    id: 'd103',
    name: '窝蛋牛肉煲仔饭',
    short: '牛',
    categoryId: 'c1',
    role: 'staple',
    price: 3400,
    desc: '手打牛肉饼 + 生窝蛋，拌开更香',
    tags: ['招牌', '热销'],
    sales: 1350,
    hot: 94,
    spicyLevel: 0,
    contains: ['牛肉', '鸡蛋', '葱'],
    specs: stapleSpecs([
      { label: '加窝蛋', delta: 300 },
      { label: '双份牛肉', delta: 1200 },
      { label: '加青菜', delta: 400 }
    ]),
    onSale: true
  },
  {
    id: 'd104',
    name: '滑鸡腊肠煲仔饭',
    short: '鸡',
    categoryId: 'c1',
    role: 'staple',
    price: 3100,
    desc: '走地鸡腿肉 + 腊肠，双拼不腻',
    tags: ['热销'],
    sales: 860,
    hot: 88,
    spicyLevel: 0,
    contains: ['鸡肉', '腊肠', '葱'],
    specs: stapleSpecs(),
    onSale: true
  },

  /* ===== 经典煲仔饭 ===== */
  {
    id: 'd201',
    name: '咸鱼鸡粒煲仔饭',
    short: '咸',
    categoryId: 'c2',
    role: 'staple',
    price: 2800,
    desc: '马鲛咸鱼提鲜，老广经典口味',
    tags: [],
    sales: 520,
    hot: 74,
    spicyLevel: 0,
    contains: ['鸡肉', '咸鱼', '葱'],
    specs: stapleSpecs(),
    onSale: true
  },
  {
    id: 'd202',
    name: '香菇滑鸡饭',
    short: '菇',
    categoryId: 'c2',
    role: 'staple',
    price: 2600,
    desc: '干香菇泡发，鸡汁浸饭，清淡首选',
    tags: ['清淡'],
    sales: 640,
    hot: 78,
    spicyLevel: 0,
    contains: ['鸡肉', '香菇', '葱'],
    specs: stapleSpecs(),
    onSale: true
  },
  {
    id: 'd203',
    name: '黄鳝煲仔饭',
    short: '鳝',
    categoryId: 'c2',
    role: 'staple',
    price: 3800,
    desc: '现杀黄鳝，姜丝去腥，限量 20 煲/天',
    tags: ['限量'],
    sales: 310,
    hot: 82,
    spicyLevel: 1,
    contains: ['黄鳝', '姜', '葱'],
    specs: stapleSpecs([
      { label: '加窝蛋', delta: 300 },
      { label: '加黄鳝', delta: 1500 },
      { label: '加青菜', delta: 400 }
    ]),
    onSale: true
  },
  {
    id: 'd204',
    name: '素菜煲仔饭',
    short: '素',
    categoryId: 'c2',
    role: 'staple',
    price: 2400,
    desc: '杂菌 + 时蔬 + 豆卜，素食友好',
    tags: ['素食'],
    sales: 280,
    hot: 66,
    spicyLevel: 0,
    contains: ['香菇', '豆卜', '青菜', '葱'],
    specs: stapleSpecs([
      { label: '加窝蛋', delta: 300 },
      { label: '加豆卜', delta: 400 }
    ]),
    onSale: true
  },

  /* ===== 老火炖汤 ===== */
  {
    id: 'd301',
    name: '每日例汤',
    short: '汤',
    categoryId: 'c3',
    role: 'soup',
    price: 800,
    desc: '当日老火汤，随餐更划算',
    tags: ['必点搭配'],
    sales: 1900,
    hot: 95,
    spicyLevel: 0,
    contains: [],
    specs: [],
    onSale: true
  },
  {
    id: 'd302',
    name: '花胶鸡汤',
    short: '胶',
    categoryId: 'c3',
    role: 'soup',
    price: 1800,
    desc: '炖足 3 小时，胶质浓稠',
    tags: [],
    sales: 420,
    hot: 72,
    spicyLevel: 0,
    contains: ['鸡肉', '花胶'],
    specs: [],
    onSale: true
  },
  {
    id: 'd303',
    name: '莲藕章鱼汤',
    short: '藕',
    categoryId: 'c3',
    role: 'soup',
    price: 1200,
    desc: '粉藕 + 章鱼 + 花生，暖胃',
    tags: [],
    sales: 380,
    hot: 68,
    spicyLevel: 0,
    contains: ['莲藕', '章鱼', '花生'],
    specs: [],
    onSale: true
  },

  /* ===== 时令青菜 ===== */
  {
    id: 'd401',
    name: '白灼菜心',
    short: '菜',
    categoryId: 'c4',
    role: 'veg',
    price: 1200,
    desc: '猪油渣 + 豉油，脆嫩',
    tags: ['必点搭配'],
    sales: 1520,
    hot: 90,
    spicyLevel: 0,
    contains: ['青菜', '猪油'],
    specs: [],
    onSale: true
  },
  {
    id: 'd402',
    name: '蒜蓉炒油麦菜',
    short: '麦',
    categoryId: 'c4',
    role: 'veg',
    price: 1200,
    desc: '大火快炒，蒜香足',
    tags: [],
    sales: 720,
    hot: 76,
    spicyLevel: 0,
    contains: ['青菜', '蒜'],
    specs: [],
    onSale: true
  },
  {
    id: 'd403',
    name: '豉油蒸豆腐',
    short: '豆',
    categoryId: 'c4',
    role: 'veg',
    price: 1000,
    desc: '滑豆腐 + 头抽，清口解腻',
    tags: ['清淡'],
    sales: 480,
    hot: 70,
    spicyLevel: 0,
    contains: ['豆腐', '葱'],
    specs: [],
    onSale: true
  },

  /* ===== 冰镇饮品 ===== */
  {
    id: 'd501',
    name: '手打冻柠茶',
    short: '柠',
    categoryId: 'c5',
    role: 'drink',
    price: 1000,
    desc: '鲜柠 + 锡兰红茶，解腻一绝',
    tags: ['热销', '必点搭配'],
    sales: 1680,
    hot: 93,
    spicyLevel: 0,
    contains: ['柠檬'],
    specs: [
      {
        key: 'sweet',
        name: '甜度',
        multi: false,
        required: false,
        options: [
          { label: '少糖', delta: 0, default: true },
          { label: '正常糖', delta: 0 },
          { label: '无糖', delta: 0 }
        ]
      },
      {
        key: 'ice',
        name: '冰量',
        multi: false,
        required: false,
        options: [
          { label: '少冰', delta: 0, default: true },
          { label: '正常冰', delta: 0 },
          { label: '去冰', delta: 0 }
        ]
      }
    ],
    onSale: true
  },
  {
    id: 'd502',
    name: '酸梅汤',
    short: '梅',
    categoryId: 'c5',
    role: 'drink',
    price: 800,
    desc: '自熬乌梅，微酸回甘',
    tags: [],
    sales: 620,
    hot: 74,
    spicyLevel: 0,
    contains: [],
    specs: [],
    onSale: true
  },
  {
    id: 'd503',
    name: '冻豆浆',
    short: '浆',
    categoryId: 'c5',
    role: 'drink',
    price: 600,
    desc: '现磨黄豆，无添加',
    tags: ['清淡'],
    sales: 540,
    hot: 70,
    spicyLevel: 0,
    contains: ['黄豆'],
    specs: [],
    onSale: true
  },

  /* ===== 小食甜点 ===== */
  {
    id: 'd601',
    name: '炸腐竹卷',
    short: '腐',
    categoryId: 'c6',
    role: 'snack',
    price: 1000,
    desc: '现炸酥脆，配喼汁',
    tags: [],
    sales: 390,
    hot: 66,
    spicyLevel: 0,
    contains: ['腐竹'],
    specs: [],
    onSale: true
  },
  {
    id: 'd602',
    name: '咸蛋黄流沙包（2只）',
    short: '包',
    categoryId: 'c6',
    role: 'snack',
    price: 1200,
    desc: '趁热吃，会流心',
    tags: ['新品'],
    sales: 460,
    hot: 80,
    spicyLevel: 0,
    contains: ['咸蛋黄', '鸡蛋'],
    specs: [],
    onSale: true
  }
]

/* ---------- 门店信息（用于首页展示，正式环境改为云配置） ---------- */
export const store = {
  name: '瓦煲记·煲仔饭（老街店）',
  address: '广州市越秀区老街 88 号 1 层',
  phone: '020-8888 0000',
  businessHours: '11:00 - 14:30 / 17:00 - 21:30',
  wifi: 'WABAOJI-5G',
  tables: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B1', 'B2', 'B3', 'B4'],
  notice: '现点现煲，出餐约 18 分钟，请耐心等候'
}

/* ---------- 偏好选项（我的-口味偏好 页使用） ---------- */
export const avoidOptions = ['葱', '香菜', '蒜', '姜', '辣椒', '花生', '牛肉', '腊味']
export const crispyOptions = ['微焦（饭软）', '标准（有脆底）', '焦香（重锅巴）']
export const spicyOptions = ['不要辣', '微辣', '中辣']
