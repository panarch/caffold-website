/* Caffold v0.36.0 · Apache-2.0 · frontend/localization.ts
   Site adaptation: language identifiers, native names and browser preference matching. */

export const displayLanguages = {
  en: "English",
  ko: "한국어",
  ja: "日本語",
  es: "Español",
  "zh-Hans": "简体中文",
  "zh-Hant": "繁體中文",
  pt: "Português",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  ru: "Русский",
  ar: "العربية",
} as const;
export type DisplayLocale = keyof typeof displayLanguages;
type LocalizedText = Readonly<Record<DisplayLocale, string>>;
export type Messages = Readonly<Record<string, LocalizedText>>;

export function shareFile(locale: DisplayLocale) {
  return locale === "en" ? "og.png" : `og-${locale}.png`;
}

export function translator(locale: DisplayLocale) {
  return (text: LocalizedText): string => text[locale];
}

export function isDisplayLocale(value: unknown): value is DisplayLocale {
  return typeof value === "string" && Object.hasOwn(displayLanguages, value);
}

export function preferredDisplayLocale(
  languages: readonly string[],
): DisplayLocale {
  for (const language of languages) {
    const primary = language.toLowerCase().split("-")[0];
    if (isDisplayLocale(primary)) return primary;
    if (primary === "zh") {
      try {
        const { script } = new Intl.Locale(language).maximize();
        if (script === "Hans") return "zh-Hans";
        if (script === "Hant") return "zh-Hant";
      } catch {
        // Ignore a malformed browser preference and try the next one.
      }
    }
  }
  return "en";
}
