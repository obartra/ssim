/**
 * Strings the page scripts write, in the page's language. English text is the key, so a
 * string without a translation stays English. Build-time pages use scripts/i18n.mjs.
 */
const page = globalThis.document?.documentElement

/** The page language, `en` in Node and in workers. */
export const locale = page?.lang || 'en'

let catalog = {}
if (locale !== 'en') {
  try {
    const url = new URL(`./i18n/${locale}.json`, import.meta.url)
    catalog = await (await fetch(url)).json()
  } catch {
    // Without a catalog the page reads in English.
  }
}

/** A translated string with `{name}` placeholders filled from `values`. */
export const t = (text, values = {}) =>
  (text in catalog ? catalog[text] : text).replace(/\{(\w+)\}/g, (_, key) =>
    key in values ? values[key] : `{${key}}`
  )

/** A number with a fixed count of decimals. Every language keeps English digits and the
 * decimal point, as the documentation and the recorded reports do. */
export const number = (value, digits) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
