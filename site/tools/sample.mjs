import { isDisplayLocale, translator } from "../src/locales.ts"

export const locale = process.argv.find(x => x.startsWith("--locale="))?.slice(9) ?? "en"
if (!isDisplayLocale(locale)) throw Error("Unsupported product locale " + locale)
export const tr = translator(locale)
