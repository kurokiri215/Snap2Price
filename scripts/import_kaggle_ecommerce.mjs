import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const inputPath = join(rootDir, 'data', 'processed', 'kaggle_ecommerce_raw', 'Combined_dataset.csv');
const processedPath = join(rootDir, 'data', 'processed', 'imported_products.json');
const mockPath = join(rootDir, 'data', 'mock_products.json');
const maxImported = Number(process.env.IMPORT_LIMIT ?? 1200);
const inrToCny = Number(process.env.INR_TO_CNY ?? 0.087);

const platforms = ['taobao', 'jd', 'pdd'];
const platformLabels = { taobao: '淘宝', jd: '京东', pdd: '拼多多' };
const storeTypes = ['official', 'flagship', 'regular'];

const categoryMap = [
  [/laptop bag|laptop sleeve|briefcase|keyboard|wireless mouse|bluetooth mouse|gaming mouse|computer mouse|usb mouse|optical mouse|wired mouse|compact mouse|mouse pad|usb hub|docking station|cooling pad/i, '电脑配件'],
  [/mobile case|phone case|screen guard|screen protector|tempered glass|phone cover/i, '手机配件'],
  [/watch case|watch strap|watch band|charger|charging cable|adapter|tablet case|ipad case/i, '数码配件'],
  [/belt|sock|scarf|glove|cap|hat/i, '服饰配件'],
  [/backpack|bag|clutch|wallet|trolley|duffel/i, '箱包'],
  [/shoe|boot|sandal|flip-flop|runner|flat|heel/i, '鞋服'],
  [/shirt|dress|jean|top|kurta|saree|trouser|short|jacket|sweater|sweatshirt|tshirt|skirt|bodysuit|innerwear|bra|brief|boxer|robe|scarf|glove|cap/i, '鞋服'],
  [/headphone|mobile|watch/i, '数码'],
  [/moisturiser|wash|cleanser|foundation|lipstick|perfume|shampoo|hair|shaving/i, '美妆'],
  [/bedsheet|curtain|mat|cover|towel|cutlery|dinnerware|candle|wall-art|showpiece|bathroom/i, '家居'],
  [/bracelet|earring|ring|mangalsutra/i, '饰品']
];

const colorWords = [
  ['black', '黑色'],
  ['white', '白色'],
  ['blue', '蓝色'],
  ['navy', '蓝色'],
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
  ['purple', '紫色']
];

const csv = readFileSync(inputPath, 'utf8');
const [header, ...rows] = parseCsv(csv);
const imported = [];
const seen = new Set();

for (const row of rows) {
  if (imported.length >= maxImported) break;
  const source = Object.fromEntries(header.map((key, index) => [key, row[index] ?? '']));
  const product = convertRow(source);
  if (!product || seen.has(product.id)) continue;
  seen.add(product.id);
  imported.push(product);
}

const existing = JSON.parse(readFileSync(mockPath, 'utf8'));
const merged = dedupeById([...existing, ...imported]);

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
      platforms: countBy(imported, (product) => product.platform)
    },
    null,
    2
  )
);

function convertRow(row) {
  const imageUrl = firstImage(row.images);
  const sourceCategory = row.category?.trim();
  const description = cleanText(row.product_description);
  const brand = cleanText(row.title) || null;
  const priceInr = parsePrice(row.final_price) || parsePrice(row.initial_price);
  if (!imageUrl || !description || !priceInr) return null;

  const platform = pickStable(platforms, row.product_id);
  const storeType = pickStable(storeTypes, `${row.product_id}:${brand}`);
  const price = Math.max(1, Math.round(priceInr * inrToCny * platformFactor(platform)));
  const initialPrice = parsePrice(row.initial_price);
  const originalPrice =
    initialPrice && initialPrice > priceInr ? Math.round(initialPrice * inrToCny) : null;
  const category = mapCategory(sourceCategory, description);
  const specs = parseSpecs(row.product_specifications);
  const details = parseJsonObject(row.product_details);
  const id = stableUuid(`kaggle:${row.product_id}`);

  return {
    id,
    platform,
    title: `${brand ? `${brand} ` : ''}${description} ${platformLabels[platform]}${storeLabel(storeType)}`,
    category,
    brand,
    model: inferModel(description, brand),
    price,
    original_price: originalPrice,
    color: inferColor(description, specs),
    size: inferSize(row.sizes, specs),
    image_url: imageUrl,
    product_url: buildDemoProductUrl(platform, id),
    sales: inferSales(row.ratings_count),
    rating: clamp(Number(row.rating) || 4.2, 0, 5),
    review_count: Math.max(0, Number(row.ratings_count) || 0),
    store: {
      name: `${brand ?? '精选'}${storeLabel(storeType)}`,
      type: storeType,
      rating: clamp((Number(row.rating) || 4.2) + 0.1, 0, 5)
    },
    tags: [],
    attributes: {
      source: 'kaggle_ecommerce',
      source_product_id: String(row.product_id),
      source_category: sourceCategory ?? '',
      source_currency: row.currency || 'INR',
      source_price_inr: String(priceInr),
      ...(details.description ? { source_description: cleanText(details.description).slice(0, 200) } : {})
    }
  };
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

function firstImage(value) {
  return String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .find((item) => /^https?:\/\//i.test(item));
}

function mapCategory(sourceCategory, description) {
  const text = `${sourceCategory ?? ''} ${description}`;
  return categoryMap.find(([pattern]) => pattern.test(text))?.[1] ?? '其他';
}

function inferColor(description, specs) {
  const text = `${description} ${Object.values(specs).join(' ')}`.toLowerCase();
  return colorWords.find(([word]) => text.includes(word))?.[1] ?? null;
}

function inferSize(value, specs) {
  const parsed = parseJsonArray(value);
  const size = parsed.find((item) => typeof item?.size === 'string')?.size;
  return size || specs.Size || specs['Body or Garment Size'] || null;
}

function inferModel(description, brand) {
  const normalized = brand ? description.replace(new RegExp(escapeRegExp(brand), 'ig'), '') : description;
  return normalized.trim().split(/\s+/).slice(0, 5).join(' ') || null;
}

function inferSales(ratingsCount) {
  const reviews = Number(ratingsCount) || 0;
  return Math.max(20, Math.round(reviews * 8 + hashNumber(String(ratingsCount), 2000)));
}

function parseSpecs(value) {
  const entries = parseJsonArray(value);
  return Object.fromEntries(
    entries
      .filter((item) => item?.specification_name && item?.specification_value)
      .map((item) => [String(item.specification_name), String(item.specification_value)])
  );
}

function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseJsonObject(value) {
  try {
    const parsed = JSON.parse(value || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function platformFactor(platform) {
  return { taobao: 0.96, jd: 1.04, pdd: 0.88 }[platform] ?? 1;
}

function buildDemoProductUrl(platform, id) {
  return `https://demo.snap2price.example/${encodeURIComponent(platform)}/products/${encodeURIComponent(id)}`;
}

function storeLabel(value) {
  return { official: '官方店', flagship: '旗舰店', regular: '专营店' }[value] ?? '店';
}

function pickStable(items, key) {
  return items[hashNumber(String(key), items.length)];
}

function stableUuid(value) {
  const hash = createHash('sha1').update(value).digest('hex').slice(0, 32);
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-${(
    Number.parseInt(hash.slice(16, 20), 16) & 0x3fff | 0x8000
  )
    .toString(16)
    .padStart(4, '0')}-${hash.slice(20, 32)}`;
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

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
