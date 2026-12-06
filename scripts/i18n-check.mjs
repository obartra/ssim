/**
 * Translation catalogs and checks.
 *
 *   node scripts/i18n-check.mjs --extract       rewrite the English catalogs in i18n/en
 *   node scripts/i18n-check.mjs --stamp <code>  record which English pages <code> now matches
 *   node scripts/i18n-check.mjs                 check every translation
 *
 * The check fails when the English catalogs are out of date or a translation breaks the page:
 * changed markup in a segment, missing placeholders, altered code, links or headings. A
 * translation that is behind the English is reported, not failed, so English edits never
 * wait on translators; the site falls back to English for what is missing.
 */
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname } from 'node:path'
import { Marked } from 'marked'
import {
  translations,
  extract,
  stamp,
  readStamp,
  sourceHash,
  blocks,
} from './i18n.mjs'

const json = async (file, fallback) =>
  existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : fallback
const write = async (file, value) => {
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(value, null, 2) + '\n')
}

/** Markdown pages the site publishes, by source path. */
async function markdownPages() {
  const docs = (await readdir('docs')).filter((name) => name.endsWith('.md'))
  return [
    'CHANGELOG.md',
    'demo/guide.md',
    'demo/research.md',
    ...docs.map((n) => 'docs/' + n),
  ]
}

/** Every English string the scripts pass to t(), plus labels that come from data. */
async function strings() {
  const files = [
    ...(await readdir('demo'))
      .filter((name) => name.endsWith('.mjs'))
      .map((name) => 'demo/' + name),
    'scripts/build-site.mjs',
    'scripts/i18n.mjs',
  ]
  const found = new Set()
  for (const file of files) {
    const text = await readFile(file, 'utf8')
    for (const match of text.matchAll(
      /\bt\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g
    ))
      if (!match[2].includes('${')) found.add(match[2].replace(/\\'/g, "'"))
  }
  const speed = await json('docs/benchmarks/library-speed.json', {}),
    accuracy = await json('docs/benchmarks/library-accuracy.json', {})
  const { families } = await import('../demo/speed-adapters.mjs')
  for (const label of [
    ...Object.values(families),
    ...(speed.workloads || []).map((workload) => workload.label),
    ...(speed.libraries || []).map((entry) => entry.mode),
    ...(accuracy.libraries || []).map((entry) => entry.mode),
    // Card kinds in demo/index.html, worker labels and the explorer's amounts.
    'Gaussian SSIM',
    'SSIM of any kind',
    'Full-resolution boxes + map',
    'Automatic-scale Gaussian + map',
    'one number',
    'Non-finite comparison result',
    'no change',
    '+{value} levels',
    '×{value}',
    '{value}% of pixels',
    'sigma {value} px',
    'quality {value}',
    // Sample names the playground writes into its captions.
    'Portrait',
    'Parrots',
    'Lighthouse',
    'Butterfly',
  ])
    if (label) found.add(label)
  return Object.fromEntries([...found].sort().map((text) => [text, text]))
}

async function englishCatalogs() {
  return {
    // One catalog for both translated HTML pages; shared text is translated once.
    pages: {
      ...extract(await readFile('demo/index.html', 'utf8')),
      ...extract(await readFile('demo/playground.html', 'utf8')),
    },
    strings: await strings(),
  }
}

const args = process.argv.slice(2)
if (args[0] === '--extract') {
  const { pages, strings } = await englishCatalogs()
  await write('i18n/en/pages.json', pages)
  await write('i18n/en/strings.json', strings)
  console.log(
    `Extracted ${Object.keys(pages).length} page segments and ${Object.keys(strings).length} script strings`
  )
  process.exit(0)
}
if (args[0] === '--stamp') {
  const code = args[1]
  if (!translations.some((language) => language.code === code))
    throw new Error(`Unknown language ${code}`)
  let stamped = 0
  for (const source of await markdownPages()) {
    const file = `i18n/${code}/${source}`
    if (!existsSync(file)) continue
    const english = await readFile(source, 'utf8'),
      text = await readFile(file, 'utf8'),
      recorded = readStamp(text)
    await writeFile(
      file,
      stamp(english) +
        '\n' +
        (recorded ? text.slice(recorded.header.length) : text)
    )
    stamped++
  }
  console.log(`Stamped ${stamped} ${code} pages against the current English`)
  process.exit(0)
}

if (args[0] === '--file') {
  // One translated page against its English source, whether or not it is stamped yet.
  const file = args[1],
    source = file.replace(/^i18n\/[^/]+\//, '')
  const english = await readFile(source, 'utf8'),
    text = await readFile(file, 'utf8'),
    recorded = readStamp(text),
    a = structure(english),
    b = structure(recorded ? text.slice(recorded.header.length) : text),
    problems = []
  if (a.headings !== b.headings)
    problems.push(
      `headings differ: English ${a.headings}, translation ${b.headings}`
    )
  if (a.blocks !== b.blocks)
    problems.push(`generated blocks differ: ${a.blocks} / ${b.blocks}`)
  const missing = a.links.filter(
    (l, i, all) =>
      b.links.filter((x) => x === l).length < all.filter((x) => x === l).length
  )
  const extra = b.links.filter(
    (l, i, all) =>
      a.links.filter((x) => x === l).length < all.filter((x) => x === l).length
  )
  if (missing.length || extra.length)
    problems.push(
      `link targets differ. Missing: ${[...new Set(missing)].join(' ')} Extra: ${[...new Set(extra)].join(' ')}`
    )
  a.code.forEach((code, i) => {
    if (b.code[i] !== code)
      problems.push(`code block ${i + 1} differs from the English`)
  })
  if (b.code.length !== a.code.length)
    problems.push(
      `code blocks: English ${a.code.length}, translation ${b.code.length}`
    )
  if (problems.length) {
    for (const problem of problems) console.error(`error: ${file}: ${problem}`)
    process.exit(1)
  }
  console.log(`${file}: structure matches ${source}`)
  process.exit(0)
}

const errors = [],
  notes = []
const fail = (message) => errors.push(message)

// The English catalogs must match the sources, or translators work from old text.
const current = await englishCatalogs()
for (const name of ['pages', 'strings'])
  if (
    JSON.stringify(current[name]) !==
    JSON.stringify(await json(`i18n/en/${name}.json`, null))
  )
    fail(`i18n/en/${name}.json is out of date; run npm run i18n:extract`)

/** Opening tags with their attributes, minus attributes that are themselves translated. */
const skeleton = (html) =>
  [...html.matchAll(/<([a-z][\w-]*)([^>]*)>/gi)]
    .map(([, tag, attributes]) =>
      (
        tag.toLowerCase() +
        ' ' +
        attributes
          .replace(
            /\s(?:aria-label|title|alt|placeholder|data-label)="[^"]*"/g,
            ''
          )
          .replace(/\s+/g, ' ')
          .trim()
      ).trim()
    )
    .sort()
    .join('|')
const placeholders = (text) =>
  [...text.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',')

/** What a Markdown page must keep: code, link targets, headings and generated blocks. */
function structure(text) {
  const code = [],
    links = [],
    headings = []
  new Marked().walkTokens(new Marked().lexer(text), (token) => {
    if (token.type === 'code') code.push(token.text)
    if (token.type === 'link' || token.type === 'image') links.push(token.href)
    if (token.type === 'heading') headings.push(token.depth)
  })
  return {
    code,
    links: links.sort(),
    headings: headings.join(''),
    blocks: Object.keys(blocks(text)).join(','),
  }
}

for (const { code } of translations) {
  // Home page and playground segments.
  const home = await json(`i18n/${code}/pages.json`, {})
  let missing = 0
  for (const [id, english] of Object.entries(current.pages)) {
    const translated = home[id]
    if (translated === undefined) {
      missing++
      continue
    }
    if (skeleton(translated) !== skeleton(english))
      fail(`${code} pages.json ${id}: markup differs from the English segment`)
  }
  const unused = Object.keys(home).filter((id) => !(id in current.pages))
  if (missing)
    notes.push(`${code}: ${missing} page segments are not translated`)
  if (unused.length)
    notes.push(
      `${code}: ${unused.length} page segments no longer exist in English`
    )

  // Script and chrome strings.
  const strings = await json(`i18n/${code}/strings.json`, {})
  let missingStrings = 0
  for (const english of Object.keys(current.strings)) {
    const translated = strings[english]
    if (translated === undefined) missingStrings++
    else if (placeholders(translated) !== placeholders(english))
      fail(`${code} strings.json "${english}": placeholders differ`)
    else if (skeleton(translated) !== skeleton(english))
      fail(`${code} strings.json "${english}": markup differs`)
  }
  if (missingStrings)
    notes.push(`${code}: ${missingStrings} script strings are not translated`)

  // Markdown pages.
  for (const source of await markdownPages()) {
    const file = `i18n/${code}/${source}`
    if (!existsSync(file)) {
      notes.push(`${code}: ${source} is not translated`)
      continue
    }
    const english = await readFile(source, 'utf8'),
      text = await readFile(file, 'utf8'),
      recorded = readStamp(text)
    if (!recorded) {
      fail(
        `${file}: missing the <!-- i18n source=… --> line; run npm run i18n:stamp -- ${code}`
      )
      continue
    }
    const behind = recorded.values.source !== sourceHash(english)
    if (behind) {
      notes.push(`${file}: behind the English page`)
      // Structure may differ legitimately once the English has moved on.
      continue
    }
    const a = structure(english),
      b = structure(text.slice(recorded.header.length))
    if (a.headings !== b.headings)
      fail(`${file}: headings differ from the English page`)
    if (a.blocks !== b.blocks)
      fail(`${file}: generated blocks differ from the English page`)
    if (JSON.stringify(a.links) !== JSON.stringify(b.links))
      fail(`${file}: link targets differ from the English page`)
    if (JSON.stringify(a.code) !== JSON.stringify(b.code))
      fail(`${file}: code blocks differ from the English page`)
  }
}

for (const note of notes) console.log('note: ' + note)
if (errors.length) {
  for (const error of errors) console.error('error: ' + error)
  process.exit(1)
}
console.log(
  `Translations checked: ${translations.map(({ code }) => code).join(', ')}`
)
