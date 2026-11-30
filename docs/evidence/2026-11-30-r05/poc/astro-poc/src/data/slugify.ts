// 最小 slugify：空格→连字符、小写、保留 CJK（对照 Hugo urlize 行为）
export function slugify(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, '-');
}
