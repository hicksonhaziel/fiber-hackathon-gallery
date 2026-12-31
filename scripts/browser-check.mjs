import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import { preview } from 'vite'
import assert from 'node:assert/strict'
// Exercise the same static bundle that goes to Vercel. Official player URLs
// are tested at the network boundary without sending test traffic to hosts.
const entries = JSON.parse(readFileSync(new URL('../public/projects.json', import.meta.url)))
mkdirSync('test-results', { recursive: true })
const server = process.env.TEST_URL
  ? undefined
  : await preview({ preview: { port: 4182, host: '127.0.0.1' } })
const base = new URL('/', process.env.TEST_URL || server.resolvedUrls.local[0]).href
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  headless: true,
  args: ['--disable-gpu', '--disable-dev-shm-usage'],
})
let errors = []
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' })
const ext = []
page.on('request', (req) => {
  if (!req.url().startsWith(base) && !req.url().startsWith('data:')) ext.push(req.url())
})
page.on('pageerror', (err) => errors.push(err.message))
const loc = (s) => page.locator(s)
const click = async (s) => loc(s).first().click()
const visible = async (selector) => loc(selector).first().waitFor({ state: 'visible' })
const count = async () => +(await loc('#count').textContent())
const ids = () => loc('article').evaluateAll((els) => els.map((e) => e.dataset.id))
const visit = async (path = '') => {
  await page.goto(base + path)
  await visible('article')
  await page.evaluate(() => document.fonts.ready)
}
const size = async (width, height = 860) => {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(80)
}
const measure = async (ctx = '') => {
  const state = await page.evaluate(() => {
    const w = document.documentElement.clientWidth
    const issues = Array.from(
      document.querySelectorAll(
        'nav,.nav-actions,.suggest,.controls,.searchbox,.view-switch,.hero,article,.card-info,.card-head,.actions,.description,.action,h3 button,.category-tag,.dialog-head,.dialog-title,.player-actions,.project-body,.out-link,.credits,.foot',
      ),
    )
      .filter((el) => {
        if (!el.clientWidth) return false
        const r = el.getBoundingClientRect()
        // Icon hit areas extend into the container padding by up to 11px.
        const bound = el.closest('article')?.getBoundingClientRect()
        const bleed = el.matches('nav,.nav-actions,.card-head') ? 12 : 2
        return (
          r.right > w + 1 ||
          r.left < -1 ||
          el.scrollWidth > el.clientWidth + bleed ||
          (bound && (r.left < bound.left - 1 || r.right > bound.right + 1))
        )
      })
      .map((e) => [
        e.tagName,
        e.className,
        e.closest('[data-id]')?.dataset.id,
        e.scrollWidth - e.clientWidth,
        e.innerText.slice(0, 22),
      ])
    return {
      width: w,
      scroll: document.documentElement.scrollWidth,
      issues: issues.slice(0, 3),
      n: issues.length,
    }
  })
  if (state.scroll > state.width || state.n) errors.push([ctx, state])
}
const axe = async (ctx) => {
  if (!(await page.evaluate(() => !!window.axe)))
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const checks = await page.evaluate(async () => {
    const r = await axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return r.violations.map((v) => [v.id, v.nodes.length, v.nodes[0].target, v.nodes[0].failureSummary])
  })
  console.log('Accessibility', ctx, JSON.stringify(checks))
  if (checks.length) errors.push([ctx, checks])
}
page.setDefaultTimeout(15000)
try {
  await visit()
  assert.equal(await count(), 240)
  assert.equal(await loc('.brand img, .brand svg, link[rel~="icon"], link[rel="apple-touch-icon"]').count(), 0)
  assert.equal(await page.getByRole('link', { name: 'Fiber Hackathon Gallery home', exact: true }).count(), 1)
  assert.equal((await ids()).length, 24)
  assert.equal(await loc('iframe').count(), 0)
  const first = await ids()
  await visit()
  assert.notDeepEqual(await ids(), first)
  const old = await ids()
  await click('#shuffle')
  assert.notEqual((await ids())[0], old[0])
  assert.equal(await loc('html').getAttribute('data-theme'), 'light')
  await axe('desktop default light')
  await click('#theme')
  await page.waitForTimeout(200)
  await axe('desktop dark')
  await click('#filter')
  await axe('desktop categories')
  assert.equal(await loc('[data-category]').count(), 21)
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  assert.equal(await count(), 9)
  assert.equal(new URL(page.url()).searchParams.get('category'), 'Wallets and Personal Finance')
  await click('#filter')
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  assert.equal(await count(), 240)
  await click('#filter')
  await loc('#category-search').fill('payroll')
  assert.equal(await loc('#category-list button:visible').count(), 1)
  await page.keyboard.press('Enter')
  assert.equal(await count(), 13)
  await loc('#search').fill('hasp')
  assert.equal(await count(), 0)
  await click('#show-everywhere')
  assert.equal(await count(), 1)
  assert.equal(await loc('#search').inputValue(), 'hasp')
  await click('#filter')
  assert.equal(await loc('[data-category="Events and Ticketing"] .cat-count').textContent(), '1')
  assert.equal(await loc('[data-category="AI and Agents"] .cat-count').textContent(), '0')
  await click('[data-category="Events and Ticketing"]')
  await click('#clear-category')
  assert.equal(await loc('#search').inputValue(), 'hasp')
  await click('#reset-filters')
  assert.equal(await count(), 240)
  await click('#filter')
  await loc('#category-search').fill('media creator')
  assert.equal(await loc('#category-list button:visible').count(), 1)
  await page.keyboard.press('Escape')
  await page.keyboard.press('/')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'search')
  await loc('#search').fill('Fiber-Gate')
  assert.equal(await count(), 2)
  assert.deepEqual((await ids()).sort(), ['fibergate-api-payments', 'fibergate-paid-links'])
  await loc('#search').fill('pulsedesk')
  assert.equal(await count(), 2)
  const pulse = await ids()
  await click('#shuffle')
  assert.deepEqual((await ids()).reverse(), pulse)
  await loc('#search').fill('zzz-no-such-project')
  await visible('#empty')
  await click('#reset')
  assert.equal(await count(), 240)
  await click('article .category-tag')
  const cat = await loc('#current-category').textContent()
  assert.equal(await count(), entries.filter((p) => p.category === cat).length)
  await click('article .category-tag')
  assert.equal(await count(), 240)
  await click('#more')
  assert.equal((await ids()).length, 48)
  await click('#all')
  assert.equal(new Set(await ids()).size, 240)
  assert.deepEqual((await ids()).sort(), entries.map((p) => p.id).sort())
  await visible('#back-up')
  await click('#back-up')
  assert.ok(await loc('#controls').evaluate((el) => el.getBoundingClientRect().top < 50))
  assert.equal(await loc('a.suggest').getAttribute('href'), 'https://t.me/devhickson')
  const checks = await loc('article').evaluateAll((nodes) =>
    nodes.map((el) => ({
      id: el.dataset.id,
      hasButton: !!el.querySelector('[data-action="watch"]'),
      link: el.querySelector('.watch[href]')?.getAttribute('href') || null,
      site: el.querySelector('.visit[href] .icon-globe')?.closest('a')?.getAttribute('href') || null,
      logo: el.querySelector('.logo img')?.getAttribute('src') || null,
    })),
  )
  for (const item of checks) {
    const p = entries.find((e) => e.id === item.id)
    assert.equal(item.hasButton, p.watch?.kind === 'embed', p.name)
    assert.equal(item.link, p.watch && p.watch.kind !== 'embed' ? p.watch.url : null, p.name)
    assert.equal(item.site, p.websiteUrl, p.name)
    assert.equal(item.logo, p.logo, p.name)
  }
  await page.evaluate(() => scrollTo(0, 0))
  console.log('Search, category, keyboard, shuffle, pagination and 240 IDs OK')
  await click('[data-layout=list]')
  await visit()
  assert.equal(await loc('html').getAttribute('data-theme'), 'dark')
  assert.equal(await loc('#results').getAttribute('class'), 'list')
  await click('#all')
  await page.evaluate(() => scrollTo(0, 0))
  for (const view of ['list', 'grid']) {
    await click('[data-layout=' + view + ']')
    for (const w of [
      320, 345, 360, 375, 380, 390, 414, 450, 451, 550, 680, 681, 720, 760, 761, 768, 820, 880, 881, 900, 990,
      1001, 1024, 1121, 1180, 1250, 1280, 1440, 1920,
    ]) {
      await size(w)
      await measure(view + ' ' + w)
    }
  }
  console.log('Checked 240 cards at 29 breakpoints in each layout', JSON.stringify(errors.slice(0, 5)))
  await size(390, 840)
  await visit()
  assert.equal(await page.getByRole('link', { name: 'Fiber Gallery home', exact: true }).count(), 1)
  await click('#filter')
  await page.screenshot({ path: 'test-results/qa-filter.png' })
  await axe('mobile categories')
  await click('[data-category="Escrow and Secure Transactions"]')
  assert.equal(await count(), 27)
  await measure('mobile category')
  await click('article .details')
  await measure('details mobile')
  await axe('mobile details')
  await page.screenshot({ path: 'test-results/qa-details.png' })
  await page.keyboard.press('Escape')
  await click('footer [data-show-poster]')
  await visible('#overlay .poster')
  await page.waitForFunction(() => document.querySelector('.poster').naturalWidth === 1920)
  assert.match(await loc('.poster-credit').textContent(), /neon\.bit/)
  assert.equal(await loc('.poster-credit a').getAttribute('href'), 'https://creativecommons.org/licenses/by-nc-sa/3.0/')
  await axe('mobile poster')
  await measure('poster mobile')
  const download = page.waitForEvent('download')
  await click('[download="fiber-hackathon-poster.jpeg"]')
  assert.equal((await download).suggestedFilename(), 'fiber-hackathon-poster.jpeg')
  await click('.close')
  await visit('?project=hasp')
  await visible('#dialog-title')
  assert.equal(await loc('#dialog-title').textContent(), 'Hasp')
  assert.equal(await loc('iframe').count(), 0)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !location.search.includes('project='))
  await click('#theme')
  await axe('mobile light')
  await visit('?q=Handoff')
  assert.equal(
    await count(),
    entries.filter((p) => [p.description, p.name, p.category].join(' ').toLowerCase().includes('handoff'))
      .length,
  )
  await click('#clear')
  await visit('?project=sawerfiber-non-custodial-streaming-tips')
  for (const [w, h] of [
    [320, 590],
    [390, 810],
    [640, 340],
    [820, 390],
  ]) {
    await size(w, h)
    await measure('details ' + w)
  }
  await page.keyboard.press('Escape')
  await size(390)
  await visit('?q=blitz')
  console.log('Third-party requests before click', ext.slice(0, 5))
  assert.equal(ext.length, 0)
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<p>Test</p>' }),
  )
  await click('article [data-action=watch]')
  assert.equal(await loc('iframe').count(), 1)
  assert.match(await loc('iframe').getAttribute('src'), /^https:\/\/www.youtube-nocookie.com\/embed\//)
  assert.equal(
    await loc('.player-actions a').getAttribute('href'),
    entries.find((p) => p.id === 'blitz').demoUrl,
  )
  for (const [w, h] of [
    [320, 590],
    [360, 640],
    [390, 810],
    [640, 340],
    [820, 390],
  ]) {
    await size(w, h)
    await measure('player ' + w)
  }
  await click('.player-actions button')
  assert.equal(await loc('iframe').count(), 0)
  await click('dialog [data-action=watch]')
  await click('.close')
  assert.equal(await loc('iframe').count(), 0)
  await size(390)
  await visit('?project=araknet')
  await click('dialog [data-action=copy]')
  await page.waitForFunction(
    () =>
      document.querySelector('dialog [data-action=copy]')?.textContent.includes('copied') ||
      document.querySelector('.share-field')?.value.endsWith('?project=araknet'),
  )
  await click('.close')
  await visit('?project=synelavo')
  assert.equal(await loc('iframe').count(), 0)
  const synelavo = entries.find((p) => p.id === 'synelavo')
  assert.ok(await loc('dialog a[href*="/drive/folders/"]').isVisible())
  await page.route('https://drive.google.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<p>Drive preview</p>' }),
  )
  await click('dialog [data-action=watch]')
  assert.equal(
    await loc('#player iframe').getAttribute('src'),
    'https://drive.google.com/file/d/1FDfAVBfKti8xmGMA4BVetgjbCRyGonYL/preview',
  )
  assert.equal(await loc('.player-actions a').getAttribute('href'), synelavo.watch.url)
  await click('.close')
  assert.equal(await loc('iframe').count(), 0)
  await visit('?project=unsigned')
  assert.equal(await loc('dialog [data-action=watch]').count(), 0)
  assert.ok(await loc('dialog a[href="https://vimeo.com/1242378881"]').isVisible())
  await click('.close')
  await page.route('https://player.vimeo.com/**', (route) =>
    route.fulfill({ status: 401, contentType: 'text/html', body: 'Verification required' }),
  )
  await visit('?project=agentix')
  await click('dialog [data-action=watch]')
  await visible('.video-hint')
  assert.match(await loc('dialog .player-actions a').getAttribute('href'), /^https:\/\/vimeo.com\//)
  await click('.close')
  await page.waitForFunction(() => !document.querySelector('iframe'))
  console.log('Mobile, deep links, poster download, official iframe gating and unloading OK')
} catch (e) {
  console.error(e)
  errors.push(String(e))
  await page.screenshot({ path: 'test-results/qa-error.png' })
} finally {
  await browser.close()
  await server?.close()
}
console.log('All issues', JSON.stringify(errors))
if (errors.length) process.exitCode = 1
