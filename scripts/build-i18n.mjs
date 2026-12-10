/**
 * Finish the home page and the playground in every language. Runs after the demo and docs
 * builds: each English page in demo/dist gets its header controls, and each translation is
 * made from it, segment by segment, with links to shared files pointed back at the site root.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { parseHTML } from 'linkedom'
import {
  languages,
  site,
  pagePath,
  relativeLink,
  siteTools,
  alternates,
  themeScript,
  analytics,
  translator,
  segments,
} from './i18n.mjs'

const out = 'demo/dist'
const read = async (file, fallback) =>
  existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : fallback

/** Head additions every language shares: the theme before paint, alternates, the switch. */
const head = (page) =>
  `${themeScript}${alternates(page)}<script type="module" src="${relativeLink(page, 'site.mjs')}"></script>${analytics}`

await mkdir(`${out}/i18n`, { recursive: true })
let missing = 0
for (const page of ['index.html', 'playground.html']) {
  const english = await readFile(`${out}/${page}`, 'utf8')
  if (!english.includes('<!-- SITE_TOOLS -->'))
    throw new Error(`demo/${page} is missing the <!-- SITE_TOOLS --> marker`)
  for (const language of languages) {
    const strings = await read(`i18n/${language.code}/strings.json`, {}),
      t = translator(strings),
      path = pagePath(language, page)
    // Shared-file links in the head are rewritten with the rest below.
    const withTools = english
      .replace('<!-- SITE_TOOLS -->', siteTools(language, page, t))
      .replace('</title>', (end) => end + head(page))
    if (language.code === 'en') {
      await writeFile(`${out}/${page}`, withTools)
      continue
    }
    // Scripts on the page fetch this catalog for the strings they write.
    await writeFile(
      `${out}/i18n/${language.code}.json`,
      JSON.stringify(strings) + '\n'
    )
    const catalog = await read(`i18n/${language.code}/pages.json`, {})
    const { document } = parseHTML(withTools)
    document.documentElement.setAttribute('lang', language.code)
    for (const { element, attribute, id } of segments(document)) {
      // The language menu is already in the page's language.
      if (element.closest('.site-tools')) continue
      const translated = catalog[id]
      if (translated === undefined) {
        missing++
        continue
      }
      if (attribute) element.setAttribute(attribute, translated)
      else element.innerHTML = translated
    }
    // Pages stay inside the language folder; files the languages share stay at the root.
    for (const element of document.querySelectorAll('[href], [src]')) {
      for (const name of ['href', 'src']) {
        const value = element.getAttribute(name)
        if (!value || /^(?:[a-z]+:|#|\/|data:)/i.test(value)) continue
        if (element.closest('.site-tools')) continue
        const [address, hash] = value.replace(/^\.\//, '').split('#'),
          [target, query] = address.split('?')
        const isPage = target === '' || target.endsWith('.html')
        let link = isPage
          ? relativeLink(path, pagePath(language, target))
          : relativeLink(path, target)
        // A same-page anchor on the home page stays a bare anchor.
        if (target === '' && hash && !query && page === 'index.html') link = ''
        element.setAttribute(
          name,
          link + (query ? '?' + query : '') + (hash ? '#' + hash : '')
        )
      }
    }
    document
      .querySelector('meta[property="og:url"]')
      ?.setAttribute(
        'content',
        site + pagePath(language, page).replace(/index\.html$/, '')
      )
    await mkdir(`${out}/${language.dir}`, { recursive: true })
    await writeFile(
      `${out}/${path}`,
      '<!doctype html>\n' + document.documentElement.outerHTML + '\n'
    )
  }
}
console.log(
  `Built the home page and the playground in ${languages.length} languages` +
    (missing ? `; ${missing} segments fall back to English` : '')
)
