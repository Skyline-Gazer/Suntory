// R5 候选契约：显示名 ↔ 稳定 slug 的声明式注册表
// slug: URL 段（ASCII 优先）；label per locale: 显示名（本地化）
// 同一 identity 跨 locale 共享 → 跨语言术语身份
export interface TermDef {
  slug: string;            // 稳定 URL 段
  labels: Record<string, string>; // locale → 显示名
  aliases?: string[];      // 历史/别名 → 生成 redirect
}

const REGISTRY: Record<string, TermDef> = {
  ai: { slug: 'ai', labels: { zh: '人工智能', en: 'Artificial Intelligence', ja: '人工知能' } },
  ml: { slug: 'machine-learning', labels: { zh: '机器学习', en: 'Machine Learning', ja: '機械学習' } },
  webdev: { slug: 'web-dev', labels: { zh: 'Web 开发', en: 'Web Dev' }, aliases: ['/tags/frontend/', '/tags/front-end/'] },
  unicode: { slug: 'Unicode 漢字', labels: { zh: 'Unicode 漢字', en: 'Unicode Han' } }, // 故意非 ASCII slug，测编码行为
};

// 显式碰撞检测（构建期）：两个 identity 不能映射到同一 slug
const seen = new Map<string, string>();
for (const [id, def] of Object.entries(REGISTRY)) {
  const norm = def.slug.toLowerCase().replace(/\s+/g, '-');
  const prev = seen.get(norm);
  if (prev) throw new Error(`[taxonomy] slug collision: "${prev}" vs "${id}" -> "${norm}"`);
  seen.set(norm, id);
}
export default REGISTRY;
export function slugOf(term: string, locale: string): string | null {
  for (const def of Object.values(REGISTRY)) {
    if (def.slug === term || Object.values(def.labels).includes(term)) {
      return def.slug;
    }
  }
  return null; // 未注册 → 隐式路径（fallback 策略）
}
export function labelOf(slug: string, locale: string): string {
  const def = REGISTRY[slug];
  return def?.labels[locale] ?? def?.labels.en ?? slug;
}
