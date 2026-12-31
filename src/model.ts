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
