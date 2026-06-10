import { expandCategoryLexiconTerms } from './categoryLexicon.service.js';

const keywordSynonyms: Record<string, string[]> = {
  手机: ['智能手机', '电话', '移动电话', 'iphone', '安卓机'],
  电脑: ['笔记本', '笔记本电脑', 'laptop', '计算机'],
  鞋服: ['鞋', '鞋子', '运动鞋', '板鞋', '跑鞋', '服饰'],
  耳机: ['蓝牙耳机', '无线耳机', 'headphone', 'earbuds'],
  相机: ['摄影', '摄像机', '单反', '微单'],
  护肤: ['护肤品', '面霜', '精华', '化妆品'],
  Apple: ['苹果', 'iphone', 'ipad', 'macbook'],
  苹果: ['Apple'],
  华为: ['huawei'],
  小米: ['xiaomi', 'redmi', '红米'],
  联想: ['lenovo'],
  黑色: ['黑', '雅黑'],
  白色: ['白', '象牙白'],
  蓝色: ['蓝'],
  绿色: ['绿'],
  红色: ['红']
};

export function expandSearchKeywords(values: string[]): string[] {
  const expanded = values.flatMap((value) => {
    const normalized = normalizeKeyword(value);
    if (!normalized) return [];

    const phraseParts = value
      .split(/\s+/)
      .map(normalizeKeyword)
      .filter(Boolean);
    const directSynonyms = keywordSynonyms[value] ?? keywordSynonyms[normalized] ?? [];

    return [
      value,
      normalized,
      ...phraseParts,
      ...directSynonyms,
      ...expandCategoryLexiconTerms([value])
    ].map(normalizeKeyword);
  });

  return [...new Set(expanded.filter(Boolean))];
}

export function normalizeKeyword(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}
