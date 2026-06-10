import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const outputPath = join(rootDir, 'data', 'mock_products.json');

let seed = 20260523;

function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function pick(items) {
  return items[Math.floor(random() * items.length)];
}

function pickMany(items, maxCount) {
  const shuffled = [...items].sort(() => random() - 0.5);
  const count = 1 + Math.floor(random() * maxCount);
  return shuffled.slice(0, count);
}

function numberInRange(min, max) {
  return Math.round(min + random() * (max - min));
}

function floatInRange(min, max, digits = 1) {
  const factor = 10 ** digits;
  return Math.round((min + random() * (max - min)) * factor) / factor;
}

const platforms = [
  { id: 'taobao', label: '淘宝', priceFactor: 0.96 },
  { id: 'jd', label: '京东', priceFactor: 1.04 },
  { id: 'pdd', label: '拼多多', priceFactor: 0.88 }
];

const storeTypes = [
  { id: 'official', label: '官方店' },
  { id: 'flagship', label: '旗舰店' },
  { id: 'regular', label: '专营店' }
];

const templates = [
  {
    category: '手机',
    brand: 'Apple',
    models: ['iPhone 15', 'iPhone 15 Pro', 'iPhone 15 Pro Max'],
    colors: ['黑色', '白色', '蓝色', '原色钛金属'],
    priceRange: [5200, 13999]
  },
  {
    category: '手机',
    brand: '华为',
    models: ['Mate 60', 'Mate 60 Pro', 'Pura 70'],
    colors: ['黑色', '白色', '绿色', '金色'],
    priceRange: [3999, 9999]
  },
  {
    category: '手机',
    brand: '小米',
    models: ['14', '14 Pro', '14 Ultra'],
    colors: ['黑色', '白色', '蓝色', '绿色'],
    priceRange: [2499, 6999]
  },
  {
    category: '电脑',
    brand: 'Apple',
    models: ['MacBook Air 13', 'MacBook Pro 14', 'MacBook Pro 16'],
    colors: ['银色', '深空灰', '午夜色'],
    priceRange: [7999, 28999]
  },
  {
    category: '电脑',
    brand: '联想',
    models: ['ThinkPad X1', '小新 Pro 14', '拯救者 Y7000P'],
    colors: ['黑色', '银色', '灰色'],
    priceRange: [3999, 15999]
  },
  {
    category: '鞋服',
    brand: 'Nike',
    models: ['Air Force 1', 'Dunk Low', 'Air Max'],
    colors: ['白色', '黑色', '红色', '蓝色'],
    priceRange: [399, 1599]
  },
  {
    category: '鞋服',
    brand: 'Adidas',
    models: ['Samba', 'UltraBoost', 'Stan Smith'],
    colors: ['白色', '黑色', '灰色', '绿色'],
    priceRange: [299, 1699]
  },
  {
    category: '家电',
    brand: '小米',
    models: ['空气净化器 4 Pro', '扫地机器人 X20', '智能音箱 Pro'],
    colors: ['白色', '黑色', '银色'],
    priceRange: [199, 3999]
  },
  {
    category: '数码',
    brand: 'Sony',
    models: ['WH-1000XM5', 'WF-1000XM5', 'SRS-XE300'],
    colors: ['黑色', '白色', '蓝色'],
    priceRange: [699, 2999]
  },
  {
    category: '美妆',
    brand: '兰蔻',
    models: ['小黑瓶精华', '菁纯面霜', '持妆粉底液'],
    colors: ['透明', '自然色', '象牙白'],
    priceRange: [199, 1899]
  }
];

function platformStats(products) {
  return products.reduce((stats, product) => {
    stats[product.platform] = (stats[product.platform] ?? 0) + 1;
    return stats;
  }, {});
}

function createProduct(template, platform, index) {
  const id = randomUUID();
  const model = pick(template.models);
  const color = pick(template.colors);
  const storeType = pick(storeTypes);
  const basePrice = numberInRange(template.priceRange[0], template.priceRange[1]);
  const price = Math.max(9, Math.round(basePrice * platform.priceFactor + numberInRange(-80, 80)));
  const hasDiscount = random() > 0.35;

  return {
    id,
    platform: platform.id,
    title: `${template.brand} ${model} ${color} ${platform.label}${storeType.label}`,
    category: template.category,
    brand: template.brand,
    model,
    price,
    original_price: hasDiscount ? Math.round(price * floatInRange(1.05, 1.25, 2)) : null,
    color,
    size: template.category === '鞋服' ? pick(['36', '38', '40', '42', '44']) : null,
    image_url: `https://example.com/mock/${template.category}/${template.brand}-${model}-${index}.jpg`,
    product_url: buildDemoProductUrl(platform.id, id),
    sales: numberInRange(80, 98000),
    rating: floatInRange(4.1, 5.0, 1),
    review_count: numberInRange(20, 18000),
    store: {
      name: `${template.brand}${storeType.label}`,
      type: storeType.id,
      rating: floatInRange(4.4, 5.0, 1)
    },
    tags: [],
    attributes: {
      platform_label: platform.label,
      warranty: storeType.id === 'regular' ? '店铺保修' : '官方保修',
      source: 'mock'
    }
  };
}

function buildDemoProductUrl(platformId, id) {
  return `https://demo.snap2price.example/${encodeURIComponent(platformId)}/products/${encodeURIComponent(id)}`;
}

const products = [];

for (const template of templates) {
  for (const platform of platforms) {
    for (let i = 0; i < 4; i += 1) {
      products.push(createProduct(template, platform, i + 1));
    }
  }
}

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(products, null, 2)}\n`, 'utf8');

console.log(`Generated ${products.length} mock products at ${outputPath}`);
console.log(JSON.stringify({ platforms: platformStats(products) }, null, 2));
