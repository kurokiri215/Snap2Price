import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const inputPath = join(rootDir, 'data', 'processed', 'amazon_electronics_raw', 'electronics_product.csv');
const processedPath = join(rootDir, 'data', 'processed', 'amazon_electronics_imported.json');
const mockPath = join(rootDir, 'data', 'mock_products.json');
const maxImported = Number(process.env.IMPORT_LIMIT ?? 2500);
const inrToCny = Number(process.env.INR_TO_CNY ?? 0.087);

const platforms = ['taobao', 'jd', 'pdd'];
const platformLabels = { taobao: '淘宝', jd: '京东', pdd: '拼多多' };
const storeTypes = ['official', 'flagship', 'regular'];
const storeTypeLabels = { official: '官方店', flagship: '旗舰店', regular: '专营店' };

const brandAliases = [
  ['Apple', /\b(apple|iphone|ipad|macbook|airpods)\b/i],
  ['Samsung', /\b(samsung|galaxy)\b/i],
  ['Xiaomi', /\b(xiaomi|redmi|mi )\b/i],
  ['OnePlus', /\b(oneplus)\b/i],
  ['realme', /\b(realme|narzo)\b/i],
  ['OPPO', /\b(oppo)\b/i],
  ['vivo', /\b(vivo)\b/i],
  ['Motorola', /\b(motorola|moto)\b/i],
  ['Lenovo', /\b(lenovo|thinkpad)\b/i],
  ['HP', /\b(hp|hewlett)\b/i],
  ['Dell', /\b(dell|alienware)\b/i],
  ['ASUS', /\b(asus|rog|tuf)\b/i],
  ['Acer', /\b(acer)\b/i],
  ['MSI', /\b(msi)\b/i],
  ['Sony', /\b(sony)\b/i],
  ['JBL', /\b(jbl)\b/i],
  ['boAt', /\b(boat|boAt)\b/i],
  ['Fire-Boltt', /\b(fire-boltt)\b/i],
  ['Noise', /\b(noise)\b/i],
  ['Anker', /\b(anker|soundcore)\b/i],
  ['Logitech', /\b(logitech)\b/i],
  ['Portronics', /\b(portronics)\b/i],
  ['Amazon Basics', /\b(amazon basics|amazonbasics)\b/i]
];

const colorWords = [
  ['black', '黑色'],
  ['white', '白色'],
  ['blue', '蓝色'],
  ['green', '绿色'],
  ['red', '红色'],
  ['pink', '粉色'],
  ['grey', '灰色'],
  ['gray', '灰色'],
  ['brown', '棕色'],
  ['yellow', '黄色'],
  ['gold', '金色'],
  ['silver', '银色'],
  ['orange', '橙色'],
  ['purple', '紫色'],
  ['midnight', '午夜色'],
  ['starlight', '星光色']
];

if (!existsSync(inputPath)) {
  throw new Error(
    `Missing ${inputPath}. Extract data/external/amazon_electronics/archive.zip to data/processed/amazon_electronics_raw first.`
  );
}

const csv = readFileSync(inputPath, 'utf8');
const [header, ...rows] = parseCsv(csv);
const normalizedHeader = header.map((key, index) => key || `source_index_${index}`);
const imported = [];
const seenSources = new Set();

for (const row of rows) {
  if (imported.length >= maxImported) break;
  const source = Object.fromEntries(normalizedHeader.map((key, index) => [key, row[index] ?? '']));
  const product = convertRow(source);
  if (!product) continue;

  const sourceKey = product.attributes.source_product_key;
  if (seenSources.has(sourceKey)) continue;
  seenSources.add(sourceKey);
  imported.push(product);
}

const existing = JSON.parse(readFileSync(mockPath, 'utf8'));
const merged = dedupeById([...existing.filter((item) => item.attributes?.source !== 'amazon_electronics'), ...imported]);

mkdirSync(dirname(processedPath), { recursive: true });
writeFileSync(processedPath, `${JSON.stringify(imported, null, 2)}\n`, 'utf8');
writeFileSync(mockPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');

console.log(
  JSON.stringify(
    {
      imported: imported.length,
      existing: existing.length,
      merged: merged.length,
      processedPath,
      mockPath,
      categories: countBy(imported, (product) => product.category),
      brands: topEntries(countBy(imported, (product) => product.brand ?? '未知'), 20),
      platforms: countBy(imported, (product) => product.platform)
    },
    null,
    2
  )
);

function convertRow(row) {
  const title = cleanText(row.name);
  const imageUrl = cleanText(row.image);
  const link = cleanText(row.link);
  const priceInr = parsePrice(row.discount_price) || parsePrice(row.actual_price);
  if (!title || !imageUrl || !priceInr) return null;

  const sourceKey = extractAsin(link) || `${row.source_index_0}:${hashText(title).slice(0, 10)}`;
  const category = inferCategory(title);
  const brand = inferBrand(title);
  const platform = pickStable(platforms, sourceKey);
  const storeType = inferStoreType(brand, sourceKey);
  const price = Math.max(1, Math.round(priceInr * inrToCny * platformFactor(platform)));
  const actualPriceInr = parsePrice(row.actual_price);
  const originalPrice =
    actualPriceInr && actualPriceInr > priceInr ? Math.round(actualPriceInr * inrToCny) : null;
  const rating = clamp(Number(row.ratings) || 4.1, 0, 5);
  const reviewCount = parseCount(row.no_of_ratings);

  return {
    id: stableUuid(`amazon_electronics:${sourceKey}`),
    platform,
    title: `${title} ${platformLabels[platform]}${storeTypeLabels[storeType]}`,
    category,
    brand,
    model: inferModel(title, brand),
    price,
    original_price: originalPrice,
    color: inferColor(title),
    size: inferSize(title),
    image_url: imageUrl,
    product_url: buildDemoProductUrl(platform, sourceKey),
    sales: inferSales(reviewCount, sourceKey),
    rating,
    review_count: reviewCount,
    store: {
      name: `${brand ?? '电子数码'}${storeTypeLabels[storeType]}`,
      type: storeType,
      rating: clamp(rating + 0.15, 0, 5)
    },
    tags: [],
    attributes: {
      source: 'amazon_electronics',
      source_product_key: sourceKey,
      source_category: cleanText(row.sub_category || row.main_category || 'All Electronics'),
      source_currency: 'INR',
      source_price_inr: String(priceInr),
      source_actual_price_inr: actualPriceInr ? String(actualPriceInr) : '',
      source_rating: cleanText(row.ratings),
      source_reviews: String(reviewCount),
      source_link: link,
      imported_category_rule: category
    }
  };
}

function inferCategory(title) {
  const text = title.toLowerCase();
  if (isPhoneAccessory(text)) {
    return '手机配件';
  }
  if (isComputerAccessory(text)) {
    return '电脑配件';
  }
  if (isDigitalAccessory(text)) {
    return '数码配件';
  }
  if (
    /\b(phone|smartphone|iphone|galaxy m|galaxy s|redmi|oneplus|realme|narzo|oppo|vivo|moto g|mobile)\b/.test(text)
  ) {
    return '手机';
  }
  if (/\b(laptop|notebook|macbook|chromebook|thinkpad|desktop|pc\b|monitor|keyboard|mouse)\b/.test(text)) {
    return '电脑';
  }
  if (/\b(tv|television|soundbar|speaker|camera|projector|printer|router|vacuum)\b/.test(text)) {
    return '家电';
  }
  return '数码';
}

function isPhoneAccessory(text) {
  return /\b(screen protector|tempered glass|screen guard|camera lens protector|lens protector|case|cover|holder|stand|mount|bumper|watch case)\b/.test(text);
}

function isComputerAccessory(text) {
  return /\b(laptop bag|laptop briefcase|laptop sleeve|notebook sleeve|keyboard|wireless mouse|bluetooth mouse|gaming mouse|computer mouse|usb mouse|optical mouse|wired mouse|compact mouse|mousepad|mouse pad|cooling pad|usb hub|docking station|laptop stand)\b/.test(text);
}

function isDigitalAccessory(text) {
  return /\b(watch case|watch band|watch strap|camera lens protector|charger|charging cable|usb cable|adapter|tablet case|ipad case|ipad cover)\b/.test(text);
}

function inferBrand(title) {
  return brandAliases.find(([, pattern]) => pattern.test(title))?.[0] ?? firstLikelyBrand(title);
}

function firstLikelyBrand(title) {
  const first = cleanText(title).split(/\s+/)[0]?.replace(/[^A-Za-z0-9-]/g, '');
  if (!first || first.length < 2 || /^\d+$/.test(first)) return null;
  return first.slice(0, 32);
}

function inferModel(title, brand) {
  const normalized = brand ? title.replace(new RegExp(escapeRegExp(brand), 'ig'), '') : title;
  const compact = normalized
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\|/g, ' ')
    .replace(/\b(with|for|and|the|in)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return compact.split(/\s+/).slice(0, 7).join(' ') || null;
}

function inferColor(title) {
  const text = title.toLowerCase();
  return colorWords.find(([word]) => text.includes(word))?.[1] ?? null;
}

function inferSize(title) {
  const storage = title.match(/\b\d+\s?(?:GB|TB)\b(?:\s?(?:RAM|Storage))?/i);
  const screen = title.match(/\b\d+(?:\.\d+)?\s?(?:inch|")\b/i);
  return storage?.[0] || screen?.[0] || null;
}

function inferStoreType(brand, sourceKey) {
  if (brand && brandAliases.some(([known]) => known === brand)) {
    return pickStable(['official', 'flagship', 'regular'], sourceKey);
  }
  return pickStable(storeTypes, sourceKey);
}

function parseCsv(value) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    const next = value[index + 1];

    if (quoted) {
      if (char === '"' && next === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((item) => item.length > 1);
}

function parsePrice(value) {
  const match = String(value ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function parseCount(value) {
  return Math.max(0, Number(String(value ?? '').replace(/[^\d]/g, '')) || 0);
}

function extractAsin(link) {
  return cleanText(link).match(/\/dp\/([A-Z0-9]+)/i)?.[1] ?? null;
}

function buildDemoProductUrl(platform, sourceKey) {
  return `https://demo.snap2price.example/${encodeURIComponent(platform)}/products/${encodeURIComponent(sourceKey)}`;
}

function inferSales(reviewCount, sourceKey) {
  return Math.max(20, Math.round(reviewCount * 5 + hashNumber(sourceKey, 5000)));
}

function platformFactor(platform) {
  return { taobao: 0.96, jd: 1.04, pdd: 0.88 }[platform] ?? 1;
}

function pickStable(items, key) {
  return items[hashNumber(String(key), items.length)];
}

function stableUuid(value) {
  const hash = hashText(value).slice(0, 32);
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-${(
    (Number.parseInt(hash.slice(16, 20), 16) & 0x3fff) |
    0x8000
  )
    .toString(16)
    .padStart(4, '0')}-${hash.slice(20, 32)}`;
}

function hashText(value) {
  return createHash('sha1').update(value).digest('hex');
}

function hashNumber(value, modulo) {
  const hash = createHash('sha1').update(value).digest();
  return hash.readUInt32BE(0) % modulo;
}

function cleanText(value) {
  return String(value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Math.round(value * 10) / 10));
}

function dedupeById(values) {
  const seenIds = new Set();
  return values.filter((item) => {
    if (seenIds.has(item.id)) return false;
    seenIds.add(item.id);
    return true;
  });
}

function countBy(values, getter) {
  return values.reduce((counts, item) => {
    const key = getter(item);
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
}

function topEntries(counts, limit) {
  return Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, limit));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
