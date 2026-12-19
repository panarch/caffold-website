import type { DisplayLocale } from "./locales.js";
import ja from "./i18n/ja.js";
import es from "./i18n/es.js";
import hans from "./i18n/zh-Hans.js";
import hant from "./i18n/zh-Hant.js";
import pt from "./i18n/pt.js";
import fr from "./i18n/fr.js";
import de from "./i18n/de.js";
import it from "./i18n/it.js";
import ru from "./i18n/ru.js";

// Existing inline copy supplies the English message key, Korean and Arabic.
// Keep keys identical across catalogs, including case and punctuation.
type CatalogLocale = Exclude<DisplayLocale, "ko" | "en" | "ar">;
export const catalogs: Record<CatalogLocale, typeof ja> = {
  ja, es, "zh-Hans": hans, "zh-Hant": hant, pt, fr, de, it, ru,
};
export function translator(locale: DisplayLocale) {
  return (ko: string, en: string, ar: string): string => {
    if (locale === "ko") return ko;
    if (locale === "en") return en;
    if (locale === "ar") return ar;
    const catalog: Record<string,string> = catalogs[locale];
    if (!Object.hasOwn(catalog, en)) throw new Error("Missing " + locale + " translation for " + en);
    return catalog[en];
  };
}
