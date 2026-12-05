/** Build the public documentation from the same Markdown used for research review. */
import { Marked } from 'marked'
import { syncMigration } from './migration.mjs'
await syncMigration()
import { readFile, writeFile, readdir, mkdir, cp } from 'node:fs/promises'
import { dirname, resolve, relative } from 'node:path'
const out = 'demo/dist'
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
for (const [source, target] of pages) {
  const text = await readFile(source, 'utf8')
  const prefix = target.startsWith('docs/') ? '../' : './'
  const counts = new Map(),
    toc = []
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const body = this.parser.parseInline(tokens)
        const title = body.replace(/<[^>]+>/g, '')
        const base = title
          .toLowerCase()
          .replace(/[^\p{L}\p{N}_ -]/gu, '')
          .replace(/ /g, '-')
        const n = counts.get(base) || 0
        counts.set(base, n + 1)
        const slug = base + (n ? '-' + n : '')
        if (depth === 2) toc.push({ title, slug })
        return `<h${depth} id="${slug}">${body}</h${depth}>`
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
      if (mapped) token.href = prefix + mapped
      else if (/^docs\/(?:assets|benchmarks)\//.test(local))
        token.href = prefix + local
      else if (path === './') token.href = prefix
      else
        token.href =
          'https://github.com/obartra/ssim/' +
          (token.type === 'image' ? 'raw' : 'blob') +
          '/master/' +
          local
      if (hash) token.href += '#' + hash
      if (source.startsWith('demo/') && path.startsWith('research-plots/'))
        token.href = './' + path
    },
  })
  const body = marked.parse(text)
  const title = (text.match(/^# (.+)/m)?.[1] || 'Documentation').replace(
    /<[^>]*>/g,
    ' '
  )
  const section =
    target === 'guide.html'
      ? 'guide'
      : target === 'research.html'
        ? 'research'
        : 'library'
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} · SSIM.js</title><link rel="stylesheet" href="${prefix}style.css"></head><body>
<a class="skip-link" href="#content">Skip to content</a>
<header><a class="wordmark" href="${prefix}">SSIM<span>.js</span></a><nav aria-label="Main navigation"><a href="${prefix}">Playground</a><a ${section === 'guide' ? 'aria-current="page"' : ''} href="${prefix}guide.html">Guide</a><a ${section === 'research' ? 'aria-current="page"' : ''} href="${prefix}research.html">Research</a><a href="https://github.com/obartra/ssim">GitHub</a></nav></header>
<main class="reading-layout" id="content"><aside class="contents"><p class="eyebrow">${section === 'library' ? 'DEEP DIVE' : section.toUpperCase()}</p><nav aria-label="On this page">${toc.map(({ title, slug }) => `<a href="#${slug}">${title}</a>`).join('')}</nav><a class="source-link" href="https://github.com/obartra/ssim/blob/master/${source}">View source</a></aside><article class="prose">${body}</article></main>
<footer><a href="${prefix}docs/Migration.html">Upgrade guide</a><a href="${prefix}changelog.html">Changelog</a><span>SSIM.js · Open source image comparison</span><a href="${prefix}guide.html">Developer guide</a><a href="${prefix}research.html">Research &amp; results</a></footer></body></html>`
  await mkdir(dirname(out + '/' + target), { recursive: true })
  await writeFile(out + '/' + target, html)
}
for (const directory of ['assets', 'benchmarks'])
  await cp('docs/' + directory, out + '/docs/' + directory, { recursive: true })
await cp('demo/research-plots', out + '/research-plots', { recursive: true })
await writeFile(out + '/.nojekyll', '')
console.log(`Built ${pages.size} documentation pages alongside the playground`)
