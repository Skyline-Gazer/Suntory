const MESSAGES = {
  en: {
    relatedPosts: "Related",
  },
  ja: {
    relatedPosts: "関連記事",
  },
};

export function t(locale, key) {
  return MESSAGES[locale]?.[key] ?? MESSAGES.en[key] ?? key;
}
