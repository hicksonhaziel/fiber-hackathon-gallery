import { readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { load } from 'cheerio'

const source = 'https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-roundup/11600'
const { values } = parseArgs({ options: { input: { type: 'string' }, extract: { type: 'string' } } })
const directory = JSON.parse(await readFile(new URL('../public/projects.json', import.meta.url), 'utf8'))
const file = values.input
const topic = file
  ? JSON.parse(await readFile(file, 'utf8'))
  : await fetch(source + '.json', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    }).then((r) => {
      if (!r.ok) throw Error('Roundup request failed (HTTP ' + r.status + ')')
      return r.json()
    })
const original = topic.post_stream.posts.find((p) => p.post_number === 1)
if (!original?.cooked) throw Error('Missing first post in the Discourse response')
const $ = load(original.cooked)
const rows = []
// Preserve document order and all duplicates. A bold name without an anchor
// is a submission too. Replies and the participation overview are excluded.
$('h3').each((_, heading) => {
  const category = $(heading).text().trim()
  const list = $(heading).nextUntil('h1, h2, h3', 'ul').first()
  list.children('li').each((_, element) => {
    const item = $(element)
    const label = item.find('strong').first()
    const name = label.text().trim()
    const demoUrl = label.find('a').first().attr('href') || item.find('a').first().attr('href') || null
    const description = item
      .text()
      .trim()
      .slice(name.length)
      .replace(/^\s*[:–—-]\s*/, '')
      .trim()
    if (!name || !description)
      throw Error('Unexpected item under ' + category + ' at row ' + (rows.length + 1))
    rows.push({ name, description, category, demoUrl })
  })
})
if (!rows.length) throw Error('No submissions found')
const summary = original.cooked.match(/(\d+) project submissions/)?.[1]
console.log('Nervos Talk overview count', summary || 'unavailable')
console.log('Extracted listings', rows.length)
for (const [category, group] of Object.entries(Object.groupBy(rows, (r) => r.category)))
  console.log(group.length, category)
console.log(
  'Without a link',
  rows
    .filter((r) => !r.demoUrl)
    .map((r) => r.name)
    .join(', '),
)
if (values.extract) await writeFile(values.extract, JSON.stringify(rows, null, 2) + '\n', { flag: 'wx' })
// The public one-line summaries are edited for readability. Only the three
// verbatim fields are expected to match the source word for word.
const issues = []
for (let i = 0; i < Math.max(rows.length, directory.length); i++) {
  for (const key of ['name', 'category', 'demoUrl']) {
    if (rows[i]?.[key] !== directory[i]?.[key])
      issues.push({ row: i + 1, key, roundup: rows[i]?.[key], gallery: directory[i]?.[key] })
  }
}
if (issues.length) {
  console.table(issues.slice(0, 18))
  console.error('Differences requiring review', issues.length)
  process.exitCode = 1
} else console.log('Every name, category and original URL matches, in source order.')
