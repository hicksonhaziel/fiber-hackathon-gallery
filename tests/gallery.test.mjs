import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { categoryColors, initials, normalized, playerUrl, searchProjects, shuffled } from '../src/model.ts'

const json = (name) => JSON.parse(readFileSync(new URL('../' + name, import.meta.url), 'utf8'))
const data = json('public/projects.json')
const evidence = json('sources.json')
const counts = [16, 13, 5, 4, 12, 15, 27, 13, 11, 15, 2, 5, 7, 10, 32, 15, 16, 4, 9, 9]
const withoutLinks = [
  'Fiber Sandbox',
  'MinuteSettle',
  'DiCoBa',
  'FiberGate (API Payments)',
  'TipJar Reads',
  'DropPay',
]

test('All 240 submissions have one row and a unique share ID', () => {
  assert.equal(data.length, 240)
  assert.equal(evidence.length, data.length)
  assert.equal(new Set(data.map((p) => p.id)).size, data.length)
  for (const [i, p] of data.entries()) {
    assert.match(p.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.equal(p.id, evidence[i].id)
    assert.equal(evidence[i].listing, i + 1)
    assert.ok(p.name && p.description && p.category)
    assert.doesNotMatch(p.description, /[\n\r]/)
    assert.ok(evidence[i].sources[0].startsWith('https://talk.nervos.org/t/'))
    if (p.demoUrl) assert.ok(evidence[i].sources.includes(p.demoUrl))
  }
})
test('Category totals and unlinked listings match the published roundup', () => {
  const groups = Object.groupBy(data, (p) => p.category)
  assert.deepEqual(Object.keys(groups), Array.from(categoryColors.keys()))
  assert.deepEqual(
    Object.values(groups).map((a) => a.length),
    counts,
  )
  assert.deepEqual(
    data.filter((p) => p.demoUrl === null).map((p) => p.name),
    withoutLinks,
  )
  for (const p of data.filter((p) => !p.demoUrl)) assert.equal(p.watch, null)
})
test('Same-name variants keep their own cards and source URLs', () => {
  const families = Object.groupBy(data, (p) => p.name.split(' (')[0])
  assert.equal(Object.values(families).filter((f) => f.length > 1).length, 11)
  assert.equal(families.PulseDesk.length, 2)
  assert.notEqual(families.PulseDesk[0].demoUrl, families.PulseDesk[1].demoUrl)
  assert.equal(families.FiberGate.filter((p) => p.demoUrl === null).length, 1)
})
test('External links are HTTPS and traceable to the corresponding row', () => {
  for (const [index, p] of data.entries()) {
    const urls = [
      p.demoUrl,
      p.websiteUrl,
      p.repositoryUrl,
      p.watch?.url,
      ...p.links.map((l) => l.url),
    ].filter(Boolean)
    for (const url of urls) {
      const link = new URL(url)
      assert.equal(link.protocol, 'https:')
      assert.equal(link.username + link.password, '')
      assert.ok(evidence[index].sources.includes(url), p.id + ' ' + url)
    }
    assert.equal(new Set(p.links.map((l) => l.url)).size, p.links.length)
  }
})
test('Every logo exists locally and carries a first-party source, with initials available for every project', () => {
  const files = readdirSync(new URL('../public/logos/', import.meta.url))
  assert.equal(files.length, data.filter((p) => p.logo).length)
  for (const [i, p] of data.entries()) {
    assert.match(initials(p.name), /^[A-Z0-9]{1,2}$/)
    if (!p.logo) {
      assert.equal(p.logoSource, null)
      continue
    }
    assert.equal(p.logo, '/logos/' + (i + 1) + '.webp')
    assert.match(p.logoSource, /^https:\/\//)
    const bytes = readFileSync(new URL('../public' + p.logo, import.meta.url))
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  }
})
test('Only known provider players have an iframe URL. X uses its own official widget.', () => {
  const origins = {
    YouTube: 'www.youtube-nocookie.com',
    Vimeo: 'player.vimeo.com',
    Loom: 'www.loom.com',
    Wistia: 'fast.wistia.net',
    'Google Drive': 'drive.google.com',
  }
  for (const { watch } of data) {
    if (!watch) continue
    const src = playerUrl(watch)
    if (watch.kind !== 'embed') {
      assert.equal(src, null)
      continue
    }
    if (watch.platform === 'X') {
      assert.equal(src, null)
      assert.match(watch.id, /^\d+$/)
      assert.equal(watch.url.split('/').pop(), watch.id)
      continue
    }
    const u = new URL(src)
    assert.equal(u.protocol, 'https:')
    assert.equal(u.hostname, origins[watch.platform])
    assert.ok(u.pathname.includes(watch.id))
    if (watch.platform === 'YouTube') assert.match(watch.id, /^[a-zA-Z0-9_-]{11}$/)
  }
  assert.equal(playerUrl({ kind: 'embed', platform: 'YouTube', id: 'untrusted?x=y' }), null)
})
test('Search is accent and punctuation insensitive', () => {
  assert.equal(normalized('  SAWER-fiber  '), 'sawerfiber')
  assert.equal(normalized('Cafés'), 'cafes')
  assert.equal(normalized('I’m In If'), 'iminif')
  assert.equal(initials('FiberGate (API Payments)'), 'FG')
  assert.equal(initials('MinuteSettle'), 'MS')
})
test('The same shuffle can put any project first without mutating source order', () => {
  const ids = data.map((p) => p.id)
  const firsts = new Set()
  for (let j = 0; j < ids.length; j++) {
    let k = ids.length
    const result = shuffled(ids, () => {
      const n = k--
      return n === j + 1 ? 0 : 1 - 0.5 / n
    })
    firsts.add(result[0])
    assert.equal(new Set(result).size, ids.length)
  }
  assert.equal(firsts.size, ids.length)
  assert.deepEqual(
    ids,
    data.map((p) => p.id),
  )
  assert.deepEqual(shuffled([]), [])
})

test('Search handles separated words, title variants, initials and short tokens', () => {
  const ids = (query) => searchProjects(data, query).map((p) => p.id)
  assert.deepEqual(ids('pULSE desk'), ['pulsedesk', 'pulsedesk-quiet-ledger'])
  assert.deepEqual(ids('FIBERGATE'), ['fibergate-api-payments', 'fibergate-paid-links'])
  assert.deepEqual(ids('Fiber-Gate'), ids('FIBERGATE'))
  assert.deepEqual(ids('Fiber Gate'), ids('FIBERGATE'))
  assert.deepEqual(ids('Show Up'), ids('ShowUp'))
  assert.deepEqual(ids('Clink!'), ['clink-quiz-game', 'clink-merchant-pos'])
  assert.deepEqual(ids('  sawer-Fiber '), [
    'sawerfiber-creator-tips',
    'sawerfiber-non-custodial-streaming-tips',
  ])
  assert.deepEqual(ids('Hasp'), ['hasp'])
  assert.ok(ids('ai').includes('kobo'))
  for (const [query, category] of [
    ['saas', 'SaaS and Business Tools'],
    ['pos', 'Merchant Payments and POS'],
    ['ai', 'AI and Agents'],
  ]) {
    const results = ids(query)
    for (const p of data.filter((p) => p.category === category)) assert.ok(results.includes(p.id), p.name)
  }
  assert.ok(!ids('pos').includes('showup-workshop-deposits'))
  assert.deepEqual(
    searchProjects([{ ...data[0], name: 'Airtime', category: 'Mobile', description: 'A prepaid SIM' }], 'ai'),
    [],
  )
  assert.equal(ids('   ').length, 240)
  assert.deepEqual(ids('impossible nonexistent term'), [])
})
