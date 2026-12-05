/** Render/check the prepared GitHub wiki locally. Never fetches, pushes or edits a remote. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises'
import { resolve, dirname, relative, sep, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const wikiBase = 'https://github.com/obartra/ssim/wiki'
const blobBase = 'https://github.com/obartra/ssim/blob/master/'
const rawBase = 'https://raw.githubusercontent.com/obartra/ssim/master/'
const guides = [
  'Usage',
  'Migration',
  'Node-and-Browsers',
  'Performance',
  'Comparison',
  'Applications',
  'Validation',
  'Modernization',
  'Contributors',
  'Release',
  'Release-status',
  'Algorithms',
  'Dependencies',
  'Setup-access',
  'All-mode-optimization',
  'Reference-fidelity',
  'FAQ',
  'Results-Validation',
]
export const wikiSources = Object.fromEntries([
  ...guides.map((name) => [name + '.md', 'docs/' + name + '.md']),
  ...['Home', '_Sidebar', '_Footer'].map((name) => [
    name + '.md',
    'docs/wiki/' + name + '.md',
  ]),
])
const reverse = new Map(
  Object.entries(wikiSources).map(([target, source]) => [
    resolve(root, source),
    target.slice(0, -3),
  ])
)

// Process inline links outside fenced code. Targets can contain balanced parentheses.
export function links(text, replace = (link) => link.original) {
  let fence = ''
  return text
    .split('\n')
    .map((line) => {
      const opening = /^\s*(`{3,}|~{3,})/.exec(line)
      if (opening) {
        if (!fence) fence = opening[1][0]
        else if (opening[1][0] === fence) fence = ''
        return line
      }
      if (fence) return line
      const codeSpans = [
        ...line.matchAll(/(?<!`)(`+)(?!`)[^\n]*?(?<!`)\1(?!`)/g),
      ].map((span) => [span.index, span.index + span[0].length])
      let output = '',
        cursor = 0
      const pattern = /(!?)\[([^\]\n]*)\]\(/g
      let match
      while ((match = pattern.exec(line))) {
        if (
          codeSpans.some(
            ([start, end]) => match.index >= start && match.index < end
          )
        )
          continue
        let end = pattern.lastIndex,
          depth = 1
        for (; end < line.length && depth; end++) {
          if (line[end] === '\\') {
            end++
            continue
          }
          if (line[end] === '(') depth++
          if (line[end] === ')') depth--
        }
        if (depth) continue
        const target = line.slice(pattern.lastIndex, end - 1)
        const original = line.slice(match.index, end)
        output +=
          line.slice(cursor, match.index) +
          replace({
            image: !!match[1],
            label: match[2],
            target:
              target.startsWith('<') && target.endsWith('>')
                ? target.slice(1, -1)
                : target,
            original,
          })
        cursor = end
        pattern.lastIndex = end
      }
      return output + line.slice(cursor)
    })
    .join('\n')
}
export function renderWiki(text, source) {
  return links(text, (link) => {
    if (/^(?:https?:|mailto:|#)/.test(link.target)) return link.original
    assert(
      !/^[a-z][a-z0-9+.-]*:/i.test(link.target),
      'Unsupported link protocol'
    )
    const [path, fragment = ''] = link.target.split('#')
    const target = resolve(
      dirname(resolve(root, source)),
      decodeURIComponent(path)
    )
    const local = relative(root, target)
    assert(
      local && !local.startsWith('..' + sep) && local !== '..',
      'Link leaves the repository'
    )
    const page = reverse.get(target)
    const encoded = local.split(sep).map(encodeURIComponent).join('/')
    const url = page
      ? `${wikiBase}/${page}`
      : `${link.image ? rawBase : blobBase}${encoded}`
    return `${link.image ? '!' : ''}[${link.label}](${url}${fragment ? '#' + fragment : ''})`
  })
}
function headings(text) {
  const counts = new Map(),
    slugs = new Set()
  for (const line of text.split('\n')) {
    const h = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line)
    if (!h) continue
    const slug = h[1]
      .toLowerCase()
      .replace(/<[^>]+>/g, '')
      .replace(/[^\p{L}\p{N}_ -]/gu, '')
      .replace(/ /g, '-')
    const n = counts.get(slug) || 0
    counts.set(slug, n + 1)
    slugs.add(slug + (n ? '-' + n : ''))
  }
  return slugs
}
export async function preparedWiki() {
  const archive = JSON.parse(
    await readFile(
      resolve(root, 'docs/history/wiki-baseline/provenance.json'),
      'utf8'
    )
  )
  const marker = '\n---\n\n'
  for (const [name, entry] of Object.entries(archive)) {
    const text = await readFile(resolve(root, entry.archivePath), 'utf8'),
      start = text.indexOf(marker)
    assert(start >= 0, `Missing archive boundary: ${name}`)
    const body = text.slice(start + marker.length)
    assert.equal(
      createHash('sha256').update(body).digest('hex'),
      entry.sha256,
      `Historical wiki body changed: ${name}`
    )
  }
  const pages = new Map()
  for (const [target, source] of Object.entries(wikiSources))
    pages.set(
      target,
      renderWiki(await readFile(resolve(root, source), 'utf8'), source)
    )
  const errors = []
  for (const [page, text] of pages) {
    const found = []
    links(text, (link) => {
      found.push(link)
      return link.original
    })
    for (const link of found) {
      const target = link.target
      if (
        target.startsWith(wikiBase + '/') ||
        target === wikiBase ||
        target.startsWith('#')
      ) {
        const [name, anchor] = target.startsWith('#')
          ? [page.slice(0, -3), target.slice(1)]
          : target.slice(wikiBase.length + 1).split('#')
        const destination = (name || 'Home') + '.md'
        if (!pages.has(destination))
          errors.push(`${page}: missing wiki page ${destination}`)
        else if (
          anchor &&
          !headings(pages.get(destination)).has(decodeURIComponent(anchor))
        )
          errors.push(`${page}: missing anchor ${destination}#${anchor}`)
      } else if (target.startsWith(blobBase) || target.startsWith(rawBase)) {
        const tail = decodeURIComponent(
          target
            .slice((target.startsWith(blobBase) ? blobBase : rawBase).length)
            .split('#')[0]
            .split('?')[0]
        )
        try {
          await stat(resolve(root, tail))
        } catch {
          errors.push(`${page}: missing source asset ${tail}`)
        }
      }
    }
  }
  assert.equal(errors.length, 0, errors.join('\n'))
  return pages
}
export async function syncWiki({
  directory = resolve(root, '../ssim-wiki'),
  write = false,
  sourcesOnly = false,
} = {}) {
  const target = resolve(directory)
  assert(
    target !== root && !target.startsWith(root + sep),
    'Wiki destination must be outside the source checkout'
  )
  const validated = await preparedWiki()
  // Retain old URLs as signposts; GitHub Pages is the single maintained publication.
  const site = 'https://obartra.github.io/ssim/'
  const pages = new Map(
    [...validated].map(([name]) => {
      const special = ['Home.md', '_Sidebar.md', '_Footer.md'].includes(name)
      const destination = special
        ? site
        : site + 'docs/' + name.replace(/\.md$/, '.html')
      const title = special
        ? 'SSIM.js documentation has moved'
        : name.slice(0, -3).replace(/-/g, ' ')
      return [
        name,
        `# ${title}\n\nThe maintained documentation now lives on GitHub Pages.\n\n[Read this page](${destination}) · [Playground](${site}) · [Developer guide](${site}guide.html) · [Research and results](${site}research.html)\n\nThis wiki is retired. Its previous content remains in Git history and the repository documentation.\n`,
      ]
    })
  )
  if (sourcesOnly) return { pages: pages.size, changed: [], unmanaged: [] }
  if (write) await mkdir(target, { recursive: true })
  const changed = []
  for (const [name, text] of pages) {
    let actual
    try {
      actual = await readFile(resolve(target, name), 'utf8')
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    if (actual !== text) {
      changed.push(name)
      if (write) await writeFile(resolve(target, name), text)
    }
  }
  const unmanaged = (await readdir(target)).filter(
    (name) => extname(name) === '.md' && !pages.has(name)
  )
  if (!write)
    assert.equal(
      changed.length,
      0,
      `Wiki is out of date: ${changed.join(', ')}`
    )
  return { pages: pages.size, changed, unmanaged }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const { values } = parseArgs({
      options: {
        'wiki-dir': { type: 'string' },
        write: { type: 'boolean' },
        check: { type: 'boolean' },
        'sources-only': { type: 'boolean' },
      },
    })
    assert(
      !(values.write && (values.check || values['sources-only'])),
      'Choose one mode: write, check or sources-only'
    )
    const result = await syncWiki({
      directory: values['wiki-dir'],
      write: !!values.write,
      sourcesOnly: !!values['sources-only'],
    })
    console.log(
      values['sources-only']
        ? `Validated ${result.pages} wiki page sources and local links`
        : `${values.write ? 'Updated' : 'Checked'} ${result.pages} local wiki pages; ${result.changed.length} changed`
    )

    if (result.unmanaged.length)
      console.log(`Preserved unmanaged pages: ${result.unmanaged.join(', ')}`)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
