import { icon } from './icons'
import { details, external, infoHeader, platformLabel, color } from './components'
import { playerUrl, type Project } from './model'

const dialog = document.querySelector<HTMLDialogElement>('#overlay')!
const title = dialog.querySelector<HTMLElement>('#dialog-intro')!
const content = dialog.querySelector<HTMLElement>('#dialog-content')!
const close = dialog.querySelector<HTMLButtonElement>('.close')!
let current: Project | null = null
let releasePlayer: (() => void) | undefined

export const isOpen = () => dialog.open

function show(kind: string, intro: string, main: string, project: Project | null = null) {
  releasePlayer?.()
  releasePlayer = undefined
  current = project
  dialog.dataset.kind = kind
  dialog.dataset.tone = project ? color(project.category) : 'violet'
  title.innerHTML = intro
  content.innerHTML = main
  if (!dialog.open) dialog.showModal()
  close.focus({ preventScroll: true })
  content.scrollTop = 0
}

export function openDetails(project: Project) {
  show('details', infoHeader(project), details(project), project)
}

function showPoster() {
  show(
    'poster',
    '<h2 id="dialog-title">Event poster</h2>',
    '<img class="poster" width="1920" height="1081" src="/art/fiber-hackathon-poster.jpeg" alt="Show Me the Use Case! Fiber Network Product Hackathon. December 4–18, 2026. $20k prize pool.">' +
      '<p class="poster-credit">Posted by neon.bit on Nervos Talk. Poster and adapted previews · ' +
      '<a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 3.0</a>' +
      '<br>Previews are resized and cropped, with softer edges and reduced brightness.</p>' +
      '<div class="player-actions"><a href="/art/fiber-hackathon-poster.jpeg" download="fiber-hackathon-poster.jpeg" class="action visit">' +
      icon('image') +
      'Download poster</a>' +
      external(
        'https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371',
        'Event announcement',
        'discussion',
        'action visit',
      ) +
      '</div>',
  )
}

// Only the selected demo can create a frame. Nothing is loaded by scrolling,
// hovering, sharing a project or opening its links.
export function openWatch(p: Project) {
  const w = p.watch
  if (!w || w.kind !== 'embed') return
  const src = playerUrl(w)
  const isPost = w.platform === 'X'
  if (!src && !isPost) return
  show(
    isPost ? 'post' : 'video',
    infoHeader(p),
    '<div class="player" id="player"></div><div class="player-actions">' +
      external(w.url, platformLabel(p), 'play', 'action watch') +
      '<button class="action visit" data-action="details">' +
      icon('chain') +
      'Project links</button></div>',
    p,
  )
  const frame = document.createElement('iframe')
  frame.title = p.name + ' demo on ' + w.platform
  frame.referrerPolicy = 'strict-origin-when-cross-origin'
  frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; web-share'
  frame.allowFullscreen = true
  if (isPost) {
    // X's official oEmbed widget runs in its own document, on demand.
    const theme = document.documentElement.dataset.theme
    const id = /^\d+$/.test(w.id) ? w.id : ''
    if (!id) return
    // Keep the provider script's lifetime tied to this frame. The widget
    // needs a non-opaque origin for its own cross-origin API requests.
    const mode = theme === 'dark' ? 'dark' : 'light'
    frame.srcdoc = `<!doctype html><html lang="en"><head>
      <meta charset="utf-8"><meta name="viewport" content="width=device-width">
      <meta name="twitter:dnt" content="on">
      <style>:root{color-scheme:${mode}}body{margin:0;font:15px system-ui;background:${mode === 'dark' ? '#18191f' : '#ffffff'};color:${mode === 'dark' ? '#b9bac6' : '#515463'}}p{text-align:center;margin:3rem 1rem}a{color:inherit}</style>
      </head><body>
      <p id="status" role="status">Loading X post…</p><div id="post"></div>
      <script>
        const message = document.querySelector('#status')
        const fallback = () => { message.innerHTML = 'If the post is unavailable, <a rel="noopener noreferrer" target="_blank" href="https://x.com/i/status/${id}">open it on X</a>.' }
        const timer = setTimeout(fallback, 10000)
        const script = document.createElement('script')
        script.src = 'https://platform.twitter.com/widgets.js'
        script.async = true
        script.onerror = fallback
        script.onload = () => window.twttr.ready(api => {
          api.widgets.createTweet('${id}',document.getElementById('post'),{
            theme:'${mode}', dnt:true, conversation:'none', align:'center'
          }).then(el => { clearTimeout(timer); if (el) message.remove(); else fallback() }, fallback)
        })
        document.head.append(script)
      </script></body></html>`
  } else if (src) frame.src = src
  content.querySelector('#player')!.append(frame)
  if (w.platform === 'Vimeo') void trackVimeo(frame)
}

// Some connections get a provider challenge instead of a playable video.
// The original link is always available, even while waiting for the SDK.
async function trackVimeo(frame: HTMLIFrameElement) {
  const holder = frame.parentElement!
  const hint = document.createElement('p')
  hint.className = 'video-hint'
  hint.setAttribute('role', 'status')
  hint.textContent = 'If the player is stuck, open the demo on Vimeo using the link below.'
  const explain = () => {
    if (frame.isConnected) holder.after(hint)
  }
  const timer = window.setTimeout(explain, 10500)
  try {
    const { default: Vimeo } = await import('@vimeo/player')
    if (!frame.isConnected) return
    const player = new Vimeo(frame)
    releasePlayer = () => {
      window.clearTimeout(timer)
      void player.destroy().catch(() => {})
    }
    await player.ready()
    hint.remove()
  } catch {
    explain()
  } finally {
    window.clearTimeout(timer)
  }
}

async function copyLink(button: HTMLButtonElement, id: string) {
  const url = new URL('/', location.origin)
  url.searchParams.set('project', id)
  try {
    await navigator.clipboard.writeText(url.href)
    button.innerHTML = icon('check') + '<span>Project link copied</span>'
    setTimeout(() => {
      button.innerHTML = icon('copy') + '<span>Copy project link</span>'
    }, 2000)
  } catch {
    const field = document.createElement('input')
    field.readOnly = true
    field.value = url.href
    field.setAttribute('aria-label', 'Copy project link')
    field.className = 'share-field'
    button.replaceWith(field)
    field.select()
  }
}

document.querySelectorAll('[data-show-poster]').forEach((b) => b.addEventListener('click', showPoster))
dialog.addEventListener('click', (e) => {
  const target = e.target as HTMLElement
  if (target === dialog || target.closest('.close')) {
    dismiss()
    return
  }
  if (!current) return
  const button = target.closest<HTMLButtonElement>('button[data-action]')
  if (!button) return
  if (button.dataset.action === 'details') openDetails(current)
  if (button.dataset.action === 'watch') openWatch(current)
  if (button.dataset.action === 'copy') void copyLink(button, current.id)
})

// The native close event runs later. Remove the frame in the same action
// so the audio cannot continue while the user opens another project.
function dismiss() {
  dialog.close()
  releasePlayer?.()
  releasePlayer = undefined
  content.replaceChildren()
  title.replaceChildren()
  current = null
  const url = new URL(location.href)
  if (url.searchParams.has('project')) {
    url.searchParams.delete('project')
    history.replaceState(null, '', url)
  }
}

dialog.addEventListener('cancel', (event) => {
  event.preventDefault()
  dismiss()
})
