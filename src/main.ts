import { animate } from 'motion/mini'
import { card, color, text } from './components'
import { icon, type Icon } from './icons'
import { isOpen, openDetails, openWatch } from './overlay'
import { normalized, shuffled, type Project } from './model'

const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const root = document.documentElement
const search = get<HTMLInputElement>('#search')
const filter = get<HTMLButtonElement>('#filter')
const categories = get('#categories')
const shade = get('#category-backdrop')
const catList = get('#category-list')
const shuffle = get<HTMLButtonElement>('#shuffle')
const results = get('#results')
const switches = document.querySelectorAll<HTMLButtonElement>('[data-layout]')
const more = get<HTMLButtonElement>('#more')
const reset = get<HTMLButtonElement>('#reset')
const theme = get<HTMLButtonElement>('#theme')
const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
const mobile = () => matchMedia('(max-width: 680px)').matches
const PAGE = 24
const byId = new Map<string, Project>()
const categoriesMap = new Map<string, number>()
const terms = new Map<Project, string>()
const startingUrl = new URL(location.href)
let order: Project[] = []
let matches: Project[] = []
let category = ''
let limit = PAGE
let loaded = false

for (const el of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  el.outerHTML = icon(el.dataset.icon as Icon)
}

function save(key: string, value: string) {
  try {
    localStorage.setItem('fhg:' + key, value)
  } catch {
    /* Storage can be disabled. */
  }
}

function updateTheme() {
  const dark = root.dataset.theme === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  theme.setAttribute('aria-label', label)
  theme.title = label
  get<HTMLMetaElement>('meta[name="theme-color"]').content = dark ? '#090a0e' : '#f8f9fc'
}

theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  updateTheme()
  save('theme', root.dataset.theme)
  if (motionOK())
    animate(
      theme.querySelectorAll('svg'),
      { transform: ['rotate(-42deg)', 'rotate(0deg)'] },
      { duration: 0.35 },
    )
})
updateTheme()

function setLayout(layout: 'grid' | 'list') {
  results.className = layout
  switches.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.layout === layout)))
}
try {
  if (localStorage.getItem('fhg:layout') === 'list') setLayout('list')
} catch {}
switches.forEach((button) =>
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    const choice = button.dataset.layout === 'list' ? 'list' : 'grid'
    setLayout(choice)
    save('layout', choice)
    if (motionOK())
      animate(
        results,
        { opacity: [0.65, 1], transform: ['translateY(3px)', 'translateY(0px)'] },
        { duration: 0.23 },
      )
  }),
)

function writeFilters() {
  const url = new URL(location.href)
  const q = search.value.trim()
  for (const [key, value] of [
    ['q', q],
    ['category', category],
  ]) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  if (url.href !== location.href) history.replaceState(null, '', url)
}

function animateCards(from: number, shuffleMode = false) {
  if (!motionOK()) return
  const cards = Array.from(results.children).slice(from, from + 9) as HTMLElement[]
  cards.forEach((el, i) => {
    animate(
      el,
      {
        opacity: [0.14, 1],
        transform: [
          shuffleMode ? 'translateY(14px) scale(.978)' : 'translateY(6px)',
          'translateY(0px) scale(1)',
        ],
      },
      {
        duration: shuffleMode ? 0.38 : 0.23,
        delay: i * (shuffleMode ? 0.029 : 0.013),
        ease: [0.21, 0.72, 0.25, 1],
      },
    )
  })
}

function render(mode: 'start' | 'filter' | 'shuffle' | 'more' | 'search') {
  if (!loaded) return
  const append = mode === 'more'
  const from = append ? results.children.length : 0
  const q = search.value.toLowerCase().trim().split(/\s+/).map(normalized).filter(Boolean)
  matches = order.filter(
    (p) => (!category || p.category === category) && q.every((t) => terms.get(p)!.includes(t)),
  )
  const count = matches.length
  const visible = Math.min(limit, count)
  const markup = matches.slice(from, visible).map(card).join('')
  if (!append) results.innerHTML = markup
  else results.insertAdjacentHTML('beforeend', markup)
  results.setAttribute('aria-busy', 'false')
  get('#count').textContent = String(count)
  get('#empty').hidden = !!count
  get('#clear').hidden = !search.value
  get('kbd').hidden = !!search.value
  get('#current-category').textContent = category || 'All categories'
  filter.title = category || 'All categories'
  filter.classList.toggle('selected', !!category)
  shuffle.disabled = count < 2
  get('#pagination').hidden = visible >= count
  get('#progress').textContent = 'Showing ' + visible + ' of ' + count + ' projects'
  get('.meter span').style.width = (count ? (visible / count) * 100 : 0) + '%'
  get('#all').hidden = count - visible <= PAGE
  get('#announcement').textContent =
    (mode === 'shuffle' ? 'Order shuffled. ' : '') +
    count +
    (count === 1 ? ' project' : ' projects') +
    (category ? ' in ' + category : '') +
    '. Showing ' +
    visible +
    '.'
  if (mode !== 'start' && mode !== 'search') animateCards(from, mode === 'shuffle')
  if (append) {
    const first = results.children[from] as HTMLElement
    first?.querySelector('button')?.focus({ preventScroll: true })
  }
  if (mode !== 'start') writeFilters()
}

function buildCategories() {
  const all = [['', order.length], ...Array.from(categoriesMap)] as [string, number][]
  catList.innerHTML = all
    .map(
      ([name, count]) =>
        '<button data-category="' +
        text(name) +
        '" data-tone="' +
        color(name) +
        '" aria-pressed="' +
        (category === name) +
        '">' +
        '<span class="cat-text">' +
        (name ? text(name) : 'All categories') +
        '</span><span class="cat-count">' +
        count +
        '</span>' +
        icon('check') +
        '</button>',
    )
    .join('')
}

function showCategories() {
  if (!loaded) return
  categories.hidden = false
  shade.hidden = false
  filter.setAttribute('aria-expanded', 'true')
  root.classList.add('choosing')
  // Keep the filter and its first choices visible even on short screens.
  if (!mobile()) {
    const box = filter.getBoundingClientRect()
    const below = window.innerHeight - box.bottom
    categories.classList.toggle('above', below < 310 && box.top > below)
    const room = categories.classList.contains('above') ? box.top : below
    categories.style.setProperty('--available', Math.max(160, room - 22) + 'px')
  }
  const active = get<HTMLButtonElement>('#category-list [aria-pressed=true]')
  catList.scrollTop = Math.max(0, active.offsetTop - catList.clientHeight / 2)
  active.focus({ preventScroll: true })
}

function hideCategories(refocus = false) {
  categories.hidden = true
  shade.hidden = true
  filter.setAttribute('aria-expanded', 'false')
  root.classList.remove('choosing')
  if (refocus) filter.focus({ preventScroll: true })
}
function selectCategory(name: string, fromCard = false) {
  category = name
  limit = PAGE
  hideCategories(true)
  buildCategories()
  render('filter')
  if (fromCard)
    get('#controls').scrollIntoView({ behavior: motionOK() ? 'smooth' : 'instant', block: 'start' })
}
filter.addEventListener('click', () => (categories.hidden ? showCategories() : hideCategories(true)))
get('#category-close').addEventListener('click', () => hideCategories(true))
shade.addEventListener('click', () => hideCategories(true))
catList.addEventListener('click', (event) => {
  const btn = (event.target as Element).closest<HTMLElement>('[data-category]')
  if (btn) selectCategory(btn.dataset.category!)
})
document.addEventListener('keydown', (e) => {
  if (isOpen()) return
  if (!categories.hidden) {
    const choices = Array.from(catList.querySelectorAll<HTMLButtonElement>('button'))
    const pos = choices.indexOf(document.activeElement as HTMLButtonElement)
    const last = choices.length - 1
    if (e.key === 'Escape') {
      e.preventDefault()
      hideCategories(true)
    } else if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      e.preventDefault()
      const key = e.key
      const next =
        key === 'Home'
          ? 0
          : key === 'End'
            ? last
            : key === 'ArrowDown'
              ? (pos + 1) % choices.length
              : pos < 1
                ? last
                : pos - 1
      choices[next].focus()
    } else if (e.key === 'Tab') {
      const close = get<HTMLButtonElement>('#category-close')
      if (e.shiftKey && (document.activeElement === close || (pos === 0 && !mobile()))) {
        e.preventDefault()
        choices[last].focus()
      } else if (!e.shiftKey && pos === last) {
        e.preventDefault()
        ;(mobile() ? close : choices[0]).focus()
      }
    }
    return
  }
  if (e.key === '/' && document.activeElement !== search && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    search.focus()
    search.select()
  }
})
window.addEventListener('resize', () => {
  if (!categories.hidden && !mobile()) hideCategories()
})
function refreshSearch() {
  limit = PAGE
  render('search')
}
search.addEventListener('input', refreshSearch)
get('#clear').addEventListener('click', () => {
  search.value = ''
  refreshSearch()
  search.focus()
})
reset.addEventListener('click', () => {
  search.value = ''
  selectCategory('')
  search.focus()
})
shuffle.addEventListener('click', () => {
  if (matches.length < 2) return
  const before = matches[0]
  // A click should visibly move the first card, even with just two matches.
  const after = shuffled(order)
  const firstIndex = after.findIndex((p) => matches.includes(p))
  if (after[firstIndex] === before) {
    const other = after.findIndex((p, i) => i > firstIndex && matches.includes(p))
    ;[after[firstIndex], after[other]] = [after[other], after[firstIndex]]
  }
  order = after
  render('shuffle')
  if (motionOK())
    animate(
      shuffle.querySelector('svg')!,
      { transform: ['rotate(0deg)', 'rotate(180deg)'] },
      { duration: 0.37, ease: 'easeOut' },
    )
})
more.addEventListener('click', () => {
  limit += PAGE
  render('more')
})
get('#all').addEventListener('click', () => {
  limit = order.length
  render('more')
})
results.addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLElement>('[data-action]')
  if (!button) return
  const project = byId.get(button.closest<HTMLElement>('[data-id]')!.dataset.id!)!
  if (button.dataset.action === 'category')
    selectCategory(category === project.category ? '' : project.category, true)
  if (button.dataset.action === 'watch') openWatch(project)
  if (button.dataset.action === 'details') openDetails(project)
})
document.addEventListener(
  'error',
  (event) => {
    const img = event.target
    if (img instanceof HTMLImageElement && img.closest('.logo')) {
      img.parentElement!.className = 'logo'
      img.remove()
    }
  },
  true,
)

async function start() {
  get('#failed').hidden = true
  try {
    const res = await fetch('/projects.json')
    if (!res.ok) throw Error('Directory ' + res.status)
    const data: Project[] = await res.json()
    for (const p of data) {
      byId.set(p.id, p)
      terms.set(p, [p.name, p.description, p.category].map(normalized).join(' '))
      categoriesMap.set(p.category, (categoriesMap.get(p.category) || 0) + 1)
    }
    order = shuffled(data)
    const cat = startingUrl.searchParams.get('category') || ''
    if (categoriesMap.has(cat)) category = cat
    if (!search.value) search.value = startingUrl.searchParams.get('q') || ''
    loaded = true
    buildCategories()
    render('start')
    const p = byId.get(startingUrl.searchParams.get('project') || '')
    if (p) openDetails(p)
  } catch (error) {
    console.error('Gallery could not start', error)
    get('#failed').hidden = false
    results.setAttribute('aria-busy', 'false')
  }
}
get('#reload').addEventListener('click', () => location.reload())
void start()

const back = get<HTMLButtonElement>('#back-up')
const controls = get('#controls')
const observer = new IntersectionObserver(
  ([entry]) => {
    back.hidden = entry.isIntersecting || entry.boundingClientRect.bottom > 0
  },
  { rootMargin: '360px 0px 0px 0px' },
)
observer.observe(controls)
back.addEventListener('click', () => {
  controls.scrollIntoView({ block: 'start', behavior: motionOK() ? 'smooth' : 'instant' })
  filter.focus({ preventScroll: true })
})
