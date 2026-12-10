/**
 * Build-time helpers for the translated site.
 *
 * English is the source. The home page is translated segment by segment: a segment is an
 * element with text of its own, keyed by a hash of its English HTML, so a changed English
 * sentence falls back to English until it is translated again. Script strings are keyed by
 * their English text. Markdown pages are translated whole, and each one records the hash of
 * the English page it was translated from; a page whose English source moved on shows a note
 * that links to the English page.
 */
import { createHash } from 'node:crypto'
import { parseHTML } from 'linkedom'

export const site = 'https://obartra.github.io/ssim/'

/** `dir` is the folder under the site root; English stays at the root. */
export const languages = [
  { code: 'en', dir: '', name: 'English' },
  { code: 'es', dir: 'es', name: 'Español' },
  { code: 'fr', dir: 'fr', name: 'Français' },
  { code: 'ja', dir: 'ja', name: '日本語' },
  { code: 'ko', dir: 'ko', name: '한국어' },
  { code: 'pt-BR', dir: 'pt-br', name: 'Português (Brasil)' },
  { code: 'zh-CN', dir: 'zh', name: '简体中文' },
]
export const translations = languages.filter(({ code }) => code !== 'en')

export const hash = (text) =>
  createHash('sha256').update(text).digest('hex').slice(0, 12)

const normalize = (text) => text.replace(/\s+/g, ' ').trim()

/** Text with at least one word worth translating, ignoring build placeholders. */
const translatable = (html) =>
  /\p{L}{2,}/u.test(
    html
      .replace(/<[^>]*>/g, ' ')
      .replace(/__[A-Z_]+__/g, ' ')
      .replace(/&[a-z]+;/g, ' ')
  )

const skipped = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'SVG', 'TEMPLATE'])
const attributes = ['aria-label', 'title', 'alt', 'placeholder', 'data-label']

/** Every segment of an HTML document, in order: element HTML and translatable attributes. */
export function segments(document) {
  const found = []
  const visit = (element) => {
    if (
      skipped.has(element.tagName) ||
      element.getAttribute('translate') === 'no'
    )
      return
    for (const name of attributes) {
      const value = element.getAttribute(name)
      if (value && translatable(value))
        found.push({ element, attribute: name, text: normalize(value) })
    }
    if (
      element.tagName === 'META' &&
      ['description', 'og:title', 'og:description'].includes(
        element.getAttribute('name') || element.getAttribute('property')
      )
    )
      found.push({
        element,
        attribute: 'content',
        text: normalize(element.getAttribute('content')),
      })
    const ownText = [...element.childNodes].some(
      (node) => node.nodeType === 3 && node.textContent.trim()
    )
    if (ownText) {
      const text = normalize(element.innerHTML)
      if (translatable(text)) found.push({ element, text })
      // Attributes inside a segment travel with its HTML.
      return
    }
    for (const child of element.children) visit(child)
  }
  visit(document.documentElement)
  return found.map((item) => ({ ...item, id: hash(item.text) }))
}

/** The English catalog of a page: id to English text, in page order. */
export function extract(html) {
  const { document } = parseHTML(html)
  return Object.fromEntries(
    segments(document).map(({ id, text }) => [id, text])
  )
}

const icon = {
  language:
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9M12 3c-2.5 2.6-3.8 5.6-3.8 9s1.3 6.4 3.8 9"/></svg>',
  toDark:
    '<svg class="to-dark" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
  toLight:
    '<svg class="to-light" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
}

/** Where a page lives for a language, relative to the site root. */
export const pagePath = (language, page) =>
  (language.dir ? language.dir + '/' : '') + page

/** A relative link from one site path to another. A path ending in `/` or empty is a
 * folder's index page. */
export function relativeLink(from, to) {
  const fromDirs = from.split('/').slice(0, -1),
    toParts = to.split('/'),
    toDirs = toParts.slice(0, -1),
    file = toParts.at(-1).replace(/^index\.html$/, '')
  let shared = 0
  while (
    shared < fromDirs.length &&
    shared < toDirs.length &&
    fromDirs[shared] === toDirs[shared]
  )
    shared++
  const link =
    '../'.repeat(fromDirs.length - shared) +
    toDirs
      .slice(shared)
      .map((dir) => dir + '/')
      .join('') +
    file
  return link || './'
}

/** Header controls: the language menu and the theme switch. `page` is the English path. */
export function siteTools(language, page, t) {
  const here = pagePath(language, page)
  const items = languages
    .map((other) => {
      const href = relativeLink(here, pagePath(other, page))
      const current = other.code === language.code ? ' aria-current="true"' : ''
      return `<li><a href="${href}" hreflang="${other.code}" lang="${other.code}"${current}>${other.name}</a></li>`
    })
    .join('')
  return `<div class="site-tools"><details class="lang-menu"><summary aria-label="${t('Language')}">${icon.language}<span>${language.name}</span></summary><ul>${items}</ul></details><button class="theme-toggle" type="button" aria-label="${t('Switch theme')}" data-light="${t('Switch to the light theme')}" data-dark="${t('Switch to the dark theme')}">${icon.toDark}${icon.toLight}</button></div>`
}

/** Alternate links for search engines, for the head of every page. */
export const alternates = (page) =>
  languages
    .map(
      (language) =>
        `<link rel="alternate" hreflang="${language.code}" href="${site}${pagePath(language, page).replace(/index\.html$/, '')}">`
    )
    .join('') +
  `<link rel="alternate" hreflang="x-default" href="${site}${page.replace(/index\.html$/, '')}">`

/**
 * Runs before the stylesheet so a chosen theme never flashes the other one. It sets nothing
 * when no choice is stored, so the page follows the system.
 */
export const themeScript = `<script>try{var t=localStorage.getItem('ssim-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>`

/** Cloudflare Web Analytics: page views without cookies, for every page and language. The
 * token is public; it only names the site in the analytics account. Only the published site
 * loads it, so local builds and tests send nothing. */
export const analytics = `<script>if(location.hostname==='obartra.github.io'){var s=document.createElement('script');s.defer=true;s.src='https://static.cloudflareinsights.com/beacon.min.js';s.dataset.cfBeacon='{"token": "ab1460a9f9524b638e5f0375c9395091"}';document.head.append(s)}</script>`

/** A translator for build-time strings from a language's catalog. */
export const translator =
  (catalog = {}) =>
  (text, values = {}) =>
    (text in catalog ? catalog[text] : text).replace(/\{(\w+)\}/g, (_, key) =>
      key in values ? values[key] : `{${key}}`
    )

/* Markdown pages. A translation starts with one comment line that records what it was
   translated from: `<!-- i18n source=<hash> NAME=<hash> -->`. Generated blocks between
   `<!-- NAME:START -->` and `<!-- NAME:END -->` are stamped on their own, so new benchmark
   figures do not mark the whole page as behind. */

const block = /<!-- ([A-Z_]+):START -->[\s\S]*?<!-- \1:END -->/g

export const blocks = (text) =>
  Object.fromEntries([...text.matchAll(block)].map((m) => [m[1], m[0]]))

/** The English page with generated blocks emptied, so only prose changes count. */
export const sourceHash = (english) =>
  hash(english.replace(block, (_, name) => `<!-- ${name} -->`))

export function stamp(english) {
  const parts = [`source=${sourceHash(english)}`]
  for (const [name, body] of Object.entries(blocks(english)))
    parts.push(`${name}=${hash(body)}`)
  return `<!-- i18n ${parts.join(' ')} -->`
}

export function readStamp(text) {
  const line = text.match(/^<!-- i18n ([^>]*) -->\n?/)
  if (!line) return null
  return {
    header: line[0],
    values: Object.fromEntries(line[1].split(' ').map((p) => p.split('='))),
  }
}

/**
 * The text to render for a translated page, and whether its prose is behind the English
 * page. A generated block whose English figures changed since translation is taken from
 * English, so a page never shows old figures.
 */
export function prepareTranslation(english, translated) {
  const recorded = readStamp(translated)
  const values = recorded?.values || {}
  let text = recorded ? translated.slice(recorded.header.length) : translated
  const current = blocks(english),
    stale = []
  text = text.replace(block, (whole, name) => {
    if (!current[name]) return whole
    if (values[name] === hash(current[name])) return whole
    stale.push(name)
    return current[name]
  })
  return {
    text,
    behind: values.source !== sourceHash(english),
    staleBlocks: stale,
  }
}

/** Heading ids in page order, so a translated heading keeps the English anchor. */
export function slugger() {
  const counts = new Map()
  return (title) => {
    const base = title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_ -]/gu, '')
      .replace(/ /g, '-')
    const n = counts.get(base) || 0
    counts.set(base, n + 1)
    return base + (n ? '-' + n : '')
  }
}
