/** Build the public documentation from the same Markdown used for research review, in
 * English and in every translation under i18n/. */
import { Marked } from 'marked'
import { syncMigration } from './migration.mjs'
import hljs from 'highlight.js'
import { readFile, writeFile, readdir, mkdir, cp } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, resolve, relative } from 'node:path'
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
  prepareTranslation,
  slugger,
} from './i18n.mjs'
// The upgrade guide is generated from the changelog before pages are rendered.
await syncMigration()
const out = 'demo/dist'
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const docs = (await readdir('docs')).filter((name) => name.endsWith('.md'))
const pages = new Map([
  ['CHANGELOG.md', 'changelog.html'],
  ['demo/guide.md', 'guide.html'],
  ['demo/research.md', 'research.html'],
  ...docs.map((name) => [
    'docs/' + name,
    'docs/' + name.replace(/\.md$/, '.html'),
  ]),
])
const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

const catalogs = Object.fromEntries(
  await Promise.all(
    languages.map(async ({ code }) => {
      const file = `i18n/${code}/strings.json`
      return [
        code,
        existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : {},
      ]
    })
  )
)

/** Render one Markdown page. `ids` gives headings their English anchors, in order. */
function render({ text, source, path, language, ids }) {
  const toAsset = (file) => relativeLink(path, file),
    toPage = (file) => relativeLink(path, pagePath(language, file))
  const slug = slugger(),
    headings = [],
    toc = []
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const body = this.parser.parseInline(tokens)
        const title = body.replace(/<[^>]+>/g, '')
        const own = slug(title)
        const id = ids?.[headings.length] ?? own
        headings.push(id)
        if (depth === 2) toc.push({ title, slug: id })
        return `<h${depth} id="${id}">${body}</h${depth}>`
      },
      // Highlight at build time, so the pages ship no script for code.
      code({ text, lang }) {
        const language = hljs.getLanguage(lang) ? lang : undefined
        return `<pre><code${language ? ` class="language-${language}"` : ''}>${
          language ? hljs.highlight(text, { language }).value : escape(text)
        }</code></pre>\n`
      },
    },
    walkTokens(token) {
      if (
        !['link', 'image'].includes(token.type) ||
        /^(?:https?:|mailto:|#)/.test(token.href)
      )
        return
      const [path, hash = ''] = token.href.split('#')
      // Curated landing guides link to repo docs using paths from the site root.
      const base = source.startsWith('demo/') ? '.' : dirname(source)
      const local = relative('.', resolve(base, path))
      const mapped =
        source.startsWith('demo/') &&
        ['research.md', 'guide.md'].includes(local)
          ? pages.get('demo/' + local)
          : pages.get(local)
      if (mapped) token.href = toPage(mapped)
      else if (/^docs\/(?:assets|benchmarks)\//.test(local))
        token.href = toAsset(local)
      else if (path === './') token.href = toPage('')
      else
        token.href =
          'https://github.com/obartra/ssim/' +
          (token.type === 'image' ? 'raw' : 'blob') +
          '/master/' +
          local
      if (hash) token.href += '#' + hash
      if (source.startsWith('demo/') && path.startsWith('research-plots/'))
        token.href = toAsset(path)
    },
  })
  return { body: marked.parse(text), headings, toc }
}

let count = 0
for (const language of languages) {
  const t = translator(catalogs[language.code])
  for (const [source, target] of pages) {
    const english = await readFile(source, 'utf8')
    const path = pagePath(language, target)
    let text = english,
      note = '',
      sourceLink = source,
      ids
    if (language.code !== 'en') {
      ids = render({ text: english, source, path, language }).headings
      const file = `i18n/${language.code}/${source}`
      if (existsSync(file)) {
        const prepared = prepareTranslation(
          english,
          await readFile(file, 'utf8')
        )
        text = prepared.text
        sourceLink = file
        if (prepared.behind)
          note = t(
            'This translation was made from an earlier version of the page. The <a href="{href}">English page</a> is current.',
            { href: relativeLink(path, target) }
          )
      } else
        note = t(
          'This page is not translated yet. It is shown in English. <a href="{href}">Open the English page</a>.',
          { href: relativeLink(path, target) }
        )
    }
    const rendered = render({ text, source, path, language, ids })
    const title = (text.match(/^# (.+)/m)?.[1] || t('Documentation')).replace(
      /<[^>]*>/g,
      ' '
    )
    const section =
      target === 'guide.html'
        ? 'guide'
        : target === 'research.html'
          ? 'research'
          : 'library'
    const label =
      section === 'library'
        ? t('Deep dive')
        : section === 'guide'
          ? t('Guide')
          : t('Research')
    const asset = (file) => relativeLink(path, file),
      page = (file) => relativeLink(path, pagePath(language, file)),
      current = (name) => (section === name ? 'aria-current="page"' : '')
    const description = t(
      'SSIM.js gives two images one similarity score and a map of where they differ. It runs in Node.js and browsers.'
    )
    const tagline = t('Structural image similarity for JavaScript')
    const html = `<!doctype html><html lang="${language.code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} · SSIM.js</title>${themeScript}<meta name="theme-color" content="#fafafa" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0f0f0f" media="(prefers-color-scheme: dark)"><meta property="og:type" content="article"><meta property="og:title" content="${escape(title)} · SSIM.js"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${site}${path}"><meta property="og:image" content="${site}social.png"><meta name="twitter:card" content="summary_large_image">${alternates(target)}<link rel="icon" href="${asset('mark.svg')}" type="image/svg+xml"><link rel="apple-touch-icon" href="${asset('apple-touch-icon.png')}"><link rel="preload" href="${asset('fonts/IBMPlexSans-Regular-Latin1.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${asset('fonts/IBMPlexSans-Medium-Latin1.woff2')}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${asset('style.css')}"><script type="module" src="${asset('site.mjs')}"></script>${analytics}</head><body>
<a class="skip-link" href="#content">${t('Skip to content')}</a>
<header class="site-header"><div class="wrap"><a class="wordmark" href="${page('')}" translate="no">SSIM<span>.js</span></a><a class="version" href="${page('changelog.html')}">v${version}</a><span class="tagline">${tagline}</span><nav aria-label="${t('Main navigation')}"><a href="${page('playground.html')}">${t('Playground')}</a><a ${current('guide')} href="${page('guide.html')}">${t('Guide')}</a><a ${current('research')} href="${page('research.html')}">${t('Research')}</a><a href="https://github.com/obartra/ssim">GitHub</a></nav>${siteTools(language, target, t)}</div></header>
<main class="band"><div class="wrap reading-layout" id="content"><aside class="contents"><p class="kicker">${label}</p><nav aria-label="${t('On this page')}">${rendered.toc.map(({ title, slug }) => `<a href="#${slug}">${title}</a>`).join('')}</nav><a class="source-link" href="https://github.com/obartra/ssim/blob/master/${sourceLink}">${t('View source')}</a></aside><article class="prose">${note ? `<p class="untranslated-note">${note}</p>` : ''}${rendered.body}</article></div></main>
<footer class="band site-footer"><div class="wrap"><span>${t('SSIM.js. Structural image similarity for JavaScript. MIT license. Page views are counted by Cloudflare Web Analytics, without cookies.')}</span><nav aria-label="${t('Footer')}"><a href="${page('docs/Migration.html')}">${t('Upgrade guide')}</a><a href="${page('changelog.html')}">${t('Changelog')}</a><a href="${page('guide.html')}">${t('Guide')}</a><a href="${page('research.html')}">${t('Research')}</a></nav></div></footer></body></html>`
    await mkdir(dirname(out + '/' + path), { recursive: true })
    await writeFile(out + '/' + path, html)
    count++
  }
}
for (const directory of ['assets', 'benchmarks'])
  await cp('docs/' + directory, out + '/docs/' + directory, { recursive: true })
await cp('demo/research-plots', out + '/research-plots', { recursive: true })
await writeFile(out + '/.nojekyll', '')
console.log(
  `Built ${count} documentation pages in ${languages.length} languages alongside the playground`
)
await import('./build-i18n.mjs')
