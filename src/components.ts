import { icon, type Icon } from './icons'
import { categoryColors, initials, type Project } from './model'

export const ROUNDUP =
  'https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-roundup/11600'
export const CONTACT = 'https://t.me/devhickson'

const esc: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const text = (s: string) => s.replace(/[&<>"']/g, (c) => esc[c])
export const color = (category: string) => categoryColors.get(category) || 'violet'

export function logo(p: Project) {
  const fallback = '<span class="initials">' + text(initials(p.name)) + '</span>'
  const img = p.logo
    ? '<img width="52" height="52" src="' + text(p.logo) + '" loading="lazy" decoding="async" alt="">'
    : ''
  return (
    '<div class="logo ' +
    (p.logo ? 'has-logo ' : '') +
    (p.logoStyle || '') +
    '" aria-hidden="true">' +
    fallback +
    img +
    '</div>'
  )
}

export function external(href: string, label: string, symbol: Icon, style: string, hint?: string) {
  if (!href.startsWith('https://')) return ''
  return (
    '<a class="' +
    style +
    '" target="_blank" rel="noopener noreferrer" href="' +
    text(href) +
    '"' +
    (hint ? ' title="' + text(hint) + '"' : '') +
    '>' +
    icon(symbol) +
    '<span>' +
    text(label) +
    '</span></a>'
  )
}

function mainAction(p: Project) {
  const w = p.watch
  if (!w) return ''
  if (w.kind === 'embed')
    return (
      '<button class="action watch" data-action="watch" aria-label="Watch demo for ' +
      text(p.name) +
      '" aria-haspopup="dialog">' +
      icon('play') +
      '<span>Watch demo</span></button>'
    )
  const folder = w.kind === 'folder'
  const hint = folder
    ? 'Open demo folder on Google Drive'
    : w.kind === 'file'
      ? 'Open video file in a new tab. Your browser may download it.'
      : 'Open demo in a new tab'
  return external(
    w.url,
    folder ? 'Open folder' : 'Watch demo',
    folder ? 'folder' : 'play',
    'action watch',
    hint,
  )
}

export function card(p: Project) {
  const title = text(p.name)
  const name = title.replace(' (', ' <span class="qualifier">(') + (title.includes(' (') ? '</span>' : '')
  const detailLabel = 'Links and details for ' + title
  const links = [mainAction(p)]
  if (p.websiteUrl) links.push(external(p.websiteUrl, 'Visit site', 'globe', 'action visit'))
  if ((!p.watch || !p.websiteUrl) && p.repositoryUrl)
    links.push(external(p.repositoryUrl, 'GitHub', 'code', 'action visit'))
  if (!links.some(Boolean) && p.links.some((l) => l.label === 'Nervos Talk discussion')) {
    links.push(
      external(
        p.links.find((l) => l.label === 'Nervos Talk discussion')!.url,
        'Read discussion',
        'discussion',
        'action visit',
      ),
    )
  }
  if (!links.some(Boolean)) {
    links.push('<span class="no-demo">' + (!p.demoUrl ? 'No demo linked' : 'No confirmed demo') + '</span>')
    if (p.links.length)
      links.push(
        '<button class="action visit" data-action="details" aria-haspopup="dialog">' +
          icon('chain') +
          'Details</button>',
      )
    else links.push(external(CONTACT, 'Suggest a link', 'chain', 'action visit'))
  }
  return (
    '<article role="listitem" class="card" data-id="' +
    p.id +
    '" data-tone="' +
    color(p.category) +
    '">' +
    '<div class="card-head">' +
    logo(p) +
    '<div class="card-info"><h3><button data-action="details" aria-haspopup="dialog" title="' +
    detailLabel +
    '">' +
    name +
    '</button></h3>' +
    '<button class="category-tag" data-action="category" title="Filter by ' +
    text(p.category) +
    '">' +
    text(p.category) +
    '</button></div>' +
    '<button class="plain-icon details" data-action="details" aria-label="' +
    detailLabel +
    '" aria-haspopup="dialog" title="Project links">' +
    icon('more') +
    '</button>' +
    '</div><p class="description">' +
    text(p.description) +
    '</p><div class="actions">' +
    links.join('') +
    '</div></article>'
  )
}

export function infoHeader(p: Project) {
  return (
    logo(p) +
    '<div><h2 id="dialog-title">' +
    text(p.name) +
    '</h2><p class="dialog-category">' +
    text(p.category) +
    '</p></div>'
  )
}

export function platformLabel(p: Project) {
  const w = p.watch
  if (!w) return ''
  if (w.kind === 'file') return 'Open video file'
  if (w.kind === 'folder') return 'Open Google Drive folder'
  if (w.platform === 'Project') return 'Open demo'
  return 'Watch on ' + w.platform
}

function getLinkIcon(label: string): Icon {
  if (label.endsWith(' X')) return 'x'
  if (label.startsWith('Uploader on ') || label.includes('video on YouTube')) return 'play'
  if (label.includes('GitHub') || label === 'Source code') return 'code'
  if (label.includes('Talk') || label.includes('Telegram')) return 'discussion'
  return 'chain'
}

export function details(p: Project) {
  const actions = []
  if (p.watch?.kind === 'embed') {
    actions.push('<button class="action watch" data-action="watch">' + icon('play') + 'Watch demo</button>')
  }
  if (p.websiteUrl) actions.push(external(p.websiteUrl, 'Visit site', 'globe', 'action visit'))
  const items = []
  if (p.watch)
    items.push(
      external(p.watch.url, platformLabel(p), p.watch.kind === 'folder' ? 'folder' : 'play', 'out-link'),
    )
  if (p.repositoryUrl) items.push(external(p.repositoryUrl, 'GitHub repository', 'code', 'out-link'))
  for (const link of p.links) items.push(external(link.url, link.label, getLinkIcon(link.label), 'out-link'))
  items.push(external(ROUNDUP, 'Nervos Talk roundup', 'discussion', 'out-link'))
  items.push(
    '<button class="out-link" data-action="copy">' + icon('copy') + '<span>Copy project link</span></button>',
  )
  return (
    '<div class="project-body"><p class="detail-summary">' +
    text(p.description) +
    '</p>' +
    (p.note ? '<p class="note">' + text(p.note) + '</p>' : '') +
    (actions.length ? '<div class="actions">' + actions.join('') + '</div>' : '') +
    '<div class="link-list">' +
    items.join('') +
    '</div>' +
    external(CONTACT, 'Add or fix your project', 'plus', 'edit-link') +
    '</div>'
  )
}
