import type { SearchParams } from '../data/sources/interface.js';
import type { Product } from '../schemas/product.js';

export interface CategoryLexiconRule {
  primaryCategory: string;
  secondaryCategories: string[];
  primaryTerms: string[];
  secondaryTerms: string[];
}

export interface CategoryIntent {
  rule: CategoryLexiconRule;
  wantsPrimary: boolean;
  wantsSecondary: boolean;
}

export const CATEGORY_LEXICON_RULES: CategoryLexiconRule[] = [
  {
    primaryCategory: '手机',
    secondaryCategories: ['手机配件'],
    primaryTerms: ['手机', '智能手机', 'iphone', 'android', 'redmi', 'oneplus', 'oppo', 'vivo'],
    secondaryTerms: [
      '贴膜',
      '保护膜',
      '手机壳',
      '保护壳',
      '支架',
      '镜头膜',
      'screenprotector',
      'temperedglass',
      'screenguard',
      'case',
      'cover',
      'holder',
      'stand',
      'mount',
      'lensprotector'
    ]
  },
  {
    primaryCategory: '电脑',
    secondaryCategories: ['电脑配件'],
    primaryTerms: ['电脑', '笔记本', '笔记本电脑', 'laptop', 'notebook', 'macbook', 'thinkpad'],
    secondaryTerms: [
      '电脑包',
      '内胆包',
      '键盘',
      '无线鼠标',
      '蓝牙鼠标',
      '游戏鼠标',
      '支架',
      '散热器',
      '保护壳',
      'laptopbag',
      'briefcase',
      'sleeve',
      'keyboard',
      'wirelessmouse',
      'bluetoothmouse',
      'gamingmouse',
      'computermouse',
      'usbmouse',
      'opticalmouse',
      'wiredmouse',
      'compactmouse',
      'stand',
      'coolingpad',
      'dock',
      'hub',
      'adapter'
    ]
  },
  {
    primaryCategory: '数码',
    secondaryCategories: ['数码配件'],
    primaryTerms: ['耳机', '相机', '平板', '智能手表', 'headphone', 'earbuds', 'camera', 'tablet', 'ipad', 'watch'],
    secondaryTerms: [
      '保护壳',
      '保护膜',
      '表带',
      '镜头膜',
      '充电器',
      '数据线',
      'watchcase',
      'watchband',
      'watchstrap',
      'strap',
      'band',
      'cameralensprotector',
      'charger',
      'cable',
      'adapter',
      'mount',
      'case',
      'cover'
    ]
  },
  {
    primaryCategory: '鞋服',
    secondaryCategories: ['服饰配件'],
    primaryTerms: ['鞋服', '衣服', '鞋', 'shirt', 'dress', 'shoe', 'sneaker', 'jacket'],
    secondaryTerms: ['帽子', '围巾', '手套', '腰带', '袜子', 'cap', 'scarf', 'glove', 'belt', 'sock']
  }
];

export function applyCategoryLexiconGuard(products: Product[], params: SearchParams): Product[] {
  const intents = detectCategoryIntents(params);
  if (intents.length === 0) return products;

  const guarded = products.filter((product) => {
    for (const intent of intents) {
      if (intent.wantsPrimary && !intent.wantsSecondary && isSecondaryProduct(product, intent.rule)) {
        return false;
      }
    }

    return true;
  });

  return guarded.length > 0 ? guarded : products;
}

export function categoryIntentCompatibilityScore(product: Product, normalizedTerms: string[]): number {
  let score = 0;

  for (const rule of CATEGORY_LEXICON_RULES) {
    const wantsPrimary = normalizedTerms.some((term) =>
      term === normalizeText(rule.primaryCategory) ||
      rule.primaryTerms.some((primaryTerm) => term.includes(normalizeText(primaryTerm)))
    );
    const wantsSecondary = normalizedTerms.some((term) =>
      rule.secondaryTerms.some((secondaryTerm) => term.includes(normalizeText(secondaryTerm)))
    );
    const productIsSecondary = isSecondaryProduct(product, rule);

    if (wantsSecondary && productIsSecondary) {
      score += 20;
    } else if (wantsPrimary && !wantsSecondary && productIsSecondary) {
      score -= 100;
    }
  }

  return score;
}

export function expandCategoryLexiconTerms(values: string[]): string[] {
  const normalizedValues = values.map(normalizeText).filter(Boolean);
  const expanded: string[] = [];

  for (const value of normalizedValues) {
    expanded.push(value);
    for (const rule of CATEGORY_LEXICON_RULES) {
      if (
        value === normalizeText(rule.primaryCategory) ||
        rule.primaryTerms.some((term) => value === normalizeText(term))
      ) {
        expanded.push(rule.primaryCategory, ...rule.primaryTerms);
      }
      if (
        rule.secondaryCategories.some((category) => value === normalizeText(category)) ||
        rule.secondaryTerms.some((term) => value === normalizeText(term))
      ) {
        expanded.push(...rule.secondaryCategories, ...rule.secondaryTerms);
      }
    }
  }

  return [...new Set(expanded.map(normalizeText).filter(Boolean))];
}

export function normalizeText(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function detectCategoryIntents(params: SearchParams): CategoryIntent[] {
  const terms = [
    params.category,
    params.model,
    ...(params.keywords ?? [])
  ].map(normalizeText).filter(Boolean);

  return CATEGORY_LEXICON_RULES
    .map((rule) => {
      const wantsPrimary = terms.some((term) =>
        term === normalizeText(rule.primaryCategory) ||
        rule.primaryTerms.some((primaryTerm) => term.includes(normalizeText(primaryTerm)))
      );
      const wantsSecondary = terms.some((term) =>
        rule.secondaryCategories.some((category) => term === normalizeText(category)) ||
        rule.secondaryTerms.some((secondaryTerm) => term.includes(normalizeText(secondaryTerm)))
      );

      return {
        rule,
        wantsPrimary,
        wantsSecondary
      };
    })
    .filter((intent) => intent.wantsPrimary || intent.wantsSecondary);
}

function isSecondaryProduct(product: Product, rule: CategoryLexiconRule): boolean {
  const normalizedCategory = normalizeText(product.category);
  if (rule.secondaryCategories.some((category) => normalizedCategory === normalizeText(category))) {
    return true;
  }

  const text = normalizeText(
    [
      product.title,
      product.model,
      product.attributes.imported_category_rule
    ]
      .filter(Boolean)
      .join(' ')
  );

  return rule.secondaryTerms.some((term) => text.includes(normalizeText(term)));
}
