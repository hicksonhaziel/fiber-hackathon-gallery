export type Platform = 'YouTube' | 'Vimeo' | 'Loom' | 'Wistia' | 'Google Drive' | 'X'
export type Watch =
  | { kind: 'embed'; platform: Platform; url: string; id: string }
  | { kind: 'file' | 'external' | 'folder'; platform: string; url: string }
export type Project = {
  id: string
  name: string
  category: string
  description: string
  demoUrl: string | null
  websiteUrl: string | null
  repositoryUrl: string | null
  logo: string | null
  logoSource: string | null
  logoStyle?: 'onLight' | 'onDark'
  watch: Watch | null
  note?: string
  links: { label: string; url: string }[]
}

export function shuffled<T>(source: T[], random = Math.random): T[] {
  const order = source.slice()
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function normalized(value: string) {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
}

export function initials(name: string): string {
  const short = name.split(' (')[0].replace(/([a-z])([A-Z])/g, '$1 $2')
  const parts = short.match(/[a-z0-9]+/gi) || []
  if (parts.length > 1) return (parts[0]!.charAt(0) + parts[1]!.charAt(0)).toUpperCase()
  return short.toUpperCase().slice(0, 2)
}

export const categoryColors = new Map<string, string>([
  ['AI and Agents', 'violet'],
  ['Business Finance and Payroll', 'aqua'],
  ['Community and Fundraising', 'pink'],
  ['Compute and Developer Services', 'sky'],
  ['Cross-border Payments', 'mint'],
  ['Education and Expert Services', 'apricot'],
  ['Escrow and Secure Transactions', 'sky'],
  ['Events and Ticketing', 'apricot'],
  ['Gaming and Entertainment', 'pink'],
  ['Group Payments and Savings', 'aqua'],
  ['Health and Fitness', 'mint'],
  ['Infrastructure and Governance', 'violet'],
  ['Insurance and Lending', 'sky'],
  ['Marketplaces and Commerce', 'gold'],
  ['Media and Creator Economy', 'pink'],
  ['Merchant Payments and POS', 'mint'],
  ['SaaS and Business Tools', 'violet'],
  ['Travel and Mobility', 'sky'],
  ['Utilities and Connectivity', 'gold'],
  ['Wallets and Personal Finance', 'aqua'],
])

export function playerUrl(watch: Watch): string | null {
  if (watch.kind !== 'embed') return null
  const id = watch.id
  if (!/^[\w-]+$/.test(id)) return null
  switch (watch.platform) {
    case 'YouTube':
      return 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0'
    case 'Google Drive':
      return 'https://drive.google.com/file/d/' + id + '/preview'
    case 'Vimeo':
      return 'https://player.vimeo.com/video/' + id + '?autoplay=1&dnt=1'
    case 'Loom':
      return 'https://www.loom.com/embed/' + id + '?autoplay=1'
    case 'Wistia':
      return 'https://fast.wistia.net/embed/iframe/' + id + '?autoPlay=true'
    case 'X':
      return null
  }
}

// Match short words on token boundaries so that "AI" doesn't find "paid".
// Preserve source order within relevance groups, including namesakes.
export function searchWords(value: string) {
  return value
    .replace(/([a-z])([A-Z])(?=[a-z])/g, '$1 $2')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}
export function searchProjects(order: Project[], raw: string): Project[] {
  const q = normalized(raw)
  if (!q) return raw.trim() ? [] : order
  const parts = searchWords(raw.toLowerCase())
  // A split project name is still one query. "Fiber-Gate" must not pick
  // up a project with "Fiber" in its title and "gateway" in its description.
  const hasExactName =
    parts.length > 1 && order.some((p) => normalized(p.name) === q || normalized(p.name.split(' (')[0]) === q)
  const words = hasExactName ? [q] : parts.filter((w) => w !== 'and' || parts.length === 1)
  const groups: Project[][] = [[], [], [], []]
  for (const p of order) {
    const name = normalized(p.name)
    const base = normalized(p.name.split(' (')[0])
    if (q === name || q === base) {
      groups[0].push(p)
      continue
    }
    const tokens = searchWords(p.name)
    const sections = [
      ...tokens,
      name,
      ...searchWords(p.category),
      ...searchWords(p.description),
      ...searchWords(p.description.toLowerCase()),
    ]
    const match = (term: string, word: string) =>
      ['ai', 'pos'].includes(term)
        ? word === term
        : term.length <= 2
          ? word.startsWith(term)
          : word.includes(term)
    if ((!['ai', 'pos'].includes(q) && name.startsWith(q)) || tokens.includes(q)) {
      groups[1].push(p)
      continue
    }
    if (q.length > 2 && ((q !== 'pos' && name.includes(q)) || normalized(p.category) === q)) {
      groups[2].push(p)
      continue
    }
    if (words.length && words.every((term) => sections.some((word) => match(term, word)))) {
      groups[words.every((term) => tokens.some((word) => match(term, word))) ? 2 : 3].push(p)
    }
  }
  return groups.flat()
}
