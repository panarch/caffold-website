import type { DisplayLocale } from "./locales.js";

// Filenames from the approved v5 mp4.json. No manifest request at runtime.
const files = {
  "en": { light: "caffold-en-light.mp4", dark: "caffold-en-dark.mp4" },
  "ko": { light: "caffold-ko-light.mp4", dark: "caffold-ko-dark.mp4" },
  "ja": { light: "caffold-ja-light.mp4", dark: "caffold-ja-dark.mp4" },
  "es": { light: "caffold-es-light.mp4", dark: "caffold-es-dark.mp4" },
  "zh-Hans": { light: "caffold-zh-Hans-light.mp4", dark: "caffold-zh-Hans-dark.mp4" },
  "zh-Hant": { light: "caffold-zh-Hant-light.mp4", dark: "caffold-zh-Hant-dark.mp4" },
  "pt": { light: "caffold-pt-light.mp4", dark: "caffold-pt-dark.mp4" },
  "fr": { light: "caffold-fr-light.mp4", dark: "caffold-fr-dark.mp4" },
  "de": { light: "caffold-de-light.mp4", dark: "caffold-de-dark.mp4" },
  "it": { light: "caffold-it-light.mp4", dark: "caffold-it-dark.mp4" },
  "ru": { light: "caffold-ru-light.mp4", dark: "caffold-ru-dark.mp4" },
  "ar": { light: "caffold-ar-light.mp4", dark: "caffold-ar-dark.mp4" },
} satisfies Record<DisplayLocale, Record<"light" | "dark", string>>;

export const film = {
  walk(locale: DisplayLocale) {
    return `https://cdn.caffold.dev/walk/v2/the-third-star-${locale}.mp4`;
  },
  src(locale: DisplayLocale, theme: "light" | "dark") {
    return "https://cdn.caffold.dev/intro/v5/" + files[locale][theme];
  },
};
