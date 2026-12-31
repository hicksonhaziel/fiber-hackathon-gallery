// The interface uses a small, purpose-drawn set. Brand marks are separate project assets.
const paths = {
  up: '<path d="M12 20V4m-7 7 7-7 7 7"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  sun: '<circle cx="12" cy="12" r="4.25"/><path d="M12 1.8v2.25m0 15.9v2.25M1.8 12h2.25m15.9 0h2.25M4.8 4.8l1.6 1.6m11.2 11.2 1.6 1.6M4.8 19.2l1.6-1.6M17.6 6.4l1.6-1.6"/>',
  moon: '<path d="M20.8 14.9A9.1 9.1 0 0 1 8.9 3 9.35 9.35 0 1 0 20.8 14.9Z"/><path d="m17.4 3.3.55 2.17L20.1 6l-2.15.55-.55 2.15-.55-2.15L14.7 6l2.15-.53Z" fill="currentColor" stroke-width=".9"/>',
  search: '<circle cx="10.6" cy="10.6" r="7.3"/><path d="m16 16 5.25 5.25"/>',
  close: '<path d="M5.75 5.75 18.25 18.25M5.75 18.25 18.25 5.75"/>',
  filter:
    '<path d="M2.75 7.1h5m4.8 0h8.7m-18.5 9.8h8.7m4.8 0h5"/><circle cx="10.15" cy="7.1" r="2.4"/><circle cx="13.85" cy="16.9" r="2.4"/>',
  chevron: '<path d="m6.5 9.5 5.5 5.4 5.5-5.4"/>',
  shuffle:
    '<path d="M2.3 6h2.45c2.7 0 3.9 1.7 5 3.35m4.55 5.5c1.3 2.1 2.65 3.15 4.95 3.15h2.15M2.3 18h2.45c6.6 0 7.9-12 14.5-12h2.15"/><path d="M18.3 2.9 21.4 6l-3.1 3.1m0 5.8 3.1 3.1-3.1 3.1"/>',
  grid: '<g fill="currentColor" stroke="none"><rect x="2.6" y="2.6" width="8.1" height="8.1" rx="2.1"/><rect x="13.3" y="2.6" width="8.1" height="8.1" rx="2.1"/><rect x="2.6" y="13.3" width="8.1" height="8.1" rx="2.1"/><rect x="13.3" y="13.3" width="8.1" height="8.1" rx="2.1"/></g>',
  list: '<path stroke-width="2" d="M9 5.25h12M9 12h12M9 18.75h12"/><g fill="currentColor" stroke="none"><circle cx="3.8" cy="5.25" r="1.6"/><circle cx="3.8" cy="12" r="1.6"/><circle cx="3.8" cy="18.75" r="1.6"/></g>',
  play: '<path fill="currentColor" stroke="none" d="M6.25 4.5c0-1.46 1.62-2.33 2.84-1.54l11.2 7.5a1.84 1.84 0 0 1 0 3.08l-11.2 7.5c-1.22.79-2.84-.08-2.84-1.54Z"/>',
  globe:
    '<circle cx="12" cy="12" r="9.25"/><path d="M2.8 12h18.4M12 2.75c2.2 2.3 3.7 5.55 3.7 9.25s-1.5 6.95-3.7 9.25C9.8 19 8.3 15.7 8.3 12S9.8 5.05 12 2.75Z"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="4.3" cy="12" r="1.85"/><circle cx="12" cy="12" r="1.85"/><circle cx="19.7" cy="12" r="1.85"/></g>',
  check: '<path d="m4.4 12.2 5 5L20 6.7" stroke-width="2.25"/>',
  code: '<path d="m7.65 6.85-5.4 5.15 5.4 5.15m8.7-10.3 5.4 5.15-5.4 5.15M14.15 3.75l-4.3 16.5"/>',
  chain:
    '<path d="m9 15 6-6m-4.7-2.25 2.1-2.1a5.06 5.06 0 0 1 7.15 7.15l-2.1 2.1M13.7 17.25l-2.1 2.1a5.06 5.06 0 0 1-7.15-7.15l2.1-2.1"/>',
  copy: '<path d="M6.8 15.8H5.4A2.4 2.4 0 0 1 3 13.4v-8A2.4 2.4 0 0 1 5.4 3h8a2.4 2.4 0 0 1 2.4 2.4v1.4"/><rect x="8.2" y="8.2" width="12.8" height="12.8" rx="2.4"/>',
  x: '<path fill="currentColor" stroke="none" d="M2.3 3h6.18l5.01 6.67L19.25 3h2.41l-7.02 8.13L22 21h-6.2l-5.35-7.15L4.3 21H1.89l7.41-8.6Zm3.46 1.7L16.68 19.3h1.87L7.61 4.7Z"/>',
  folder:
    '<path d="M2.3 7V5.75A2.25 2.25 0 0 1 4.55 3.5H9l2.8 3H19a2.7 2.7 0 0 1 2.7 2.7v8.55A2.75 2.75 0 0 1 18.95 20H5.05a2.75 2.75 0 0 1-2.75-2.75ZM2.5 10h19"/>',
  image:
    '<rect x="2.4" y="4.25" width="19.2" height="15.5" rx="2.8"/><path d="m3.5 18.9 5.15-6.15 3.35 3.4 4.2-5.65 5.2 6.25"/><circle fill="currentColor" stroke="none" cx="8" cy="9" r="1.55"/>',
  discussion:
    '<path d="M11.9 3c5.35 0 9.65 3.7 9.65 8.4s-4.3 8.4-9.65 8.4c-1.3 0-2.9-.2-4.25-.7L3.2 21l1-4.7a7.5 7.5 0 0 1-1.85-4.9C2.35 6.7 6.65 3 11.9 3Z"/><path d="M7.8 10h8.4m-8.4 3.4h5.4"/>',
}
export type Icon = keyof typeof paths
export function icon(name: Icon): string {
  return (
    '<svg class="icon icon-' +
    name +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">' +
    paths[name] +
    '</svg>'
  )
}
