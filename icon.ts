/**
 * TODO launcher icon — single vector source on Android's 108dp adaptive grid.
 *  background : deep navy with a soft cyan under-glow
 *  foreground : frosted glass tile (white-blue top, light-blue → cyan flow),
 *               bold white check, specular gloss and rim light.
 *               Kept inside the 66dp safe zone so every OEM mask works.
 *  monochrome : single-colour check + tile outline for Android 13 themed icons.
 * Composites (square / round) scale the foreground up for small-size legibility.
 */
export type IconVariant = 'square' | 'round' | 'foreground' | 'background' | 'monochrome' | 'adaptive'

const defs = (p: string) => `
<defs>
  <linearGradient id="${p}bg" x1="0" y1="0" x2="0.35" y2="1">
    <stop offset="0" stop-color="#173a7d"/><stop offset="0.55" stop-color="#0d2457"/><stop offset="1" stop-color="#060f2b"/>
  </linearGradient>
  <radialGradient id="${p}glow" cx="0.5" cy="0.68" r="0.55">
    <stop offset="0" stop-color="#38bdf8" stop-opacity="0.55"/><stop offset="0.55" stop-color="#2563eb" stop-opacity="0.18"/><stop offset="1" stop-color="#1e3a8a" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="${p}top" cx="0.3" cy="0" r="0.8">
    <stop offset="0" stop-color="#93c5fd" stop-opacity="0.28"/><stop offset="1" stop-color="#93c5fd" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="${p}tile" x1="0" y1="0" x2="0.25" y2="1">
    <stop offset="0" stop-color="#f5faff"/><stop offset="0.3" stop-color="#d3e8ff"/><stop offset="0.62" stop-color="#7fbfff"/><stop offset="1" stop-color="#2d78ee"/>
  </linearGradient>
  <linearGradient id="${p}wave" x1="0" y1="0" x2="1" y2="0.4">
    <stop offset="0" stop-color="#8ef0ff"/><stop offset="0.5" stop-color="#4fb4ff"/><stop offset="1" stop-color="#2a6fe8"/>
  </linearGradient>
  <linearGradient id="${p}ribbon" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity="0.65"/><stop offset="1" stop-color="#e0f7ff" stop-opacity="0.15"/>
  </linearGradient>
  <linearGradient id="${p}gloss" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${p}rim" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.25"/><stop offset="1" stop-color="#bff4ff" stop-opacity="0.7"/>
  </linearGradient>
  <filter id="${p}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>
  <filter id="${p}chk" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.3" stdDeviation="1.3" flood-color="#0b3a8f" flood-opacity="0.5"/></filter>
  <clipPath id="${p}tc"><rect x="28" y="28" width="52" height="52" rx="15"/></clipPath>
</defs>`

const background = (p: string) => `
<rect width="108" height="108" fill="url(#${p}bg)"/>
<rect width="108" height="108" fill="url(#${p}top)"/>
<rect width="108" height="108" fill="url(#${p}glow)"/>`

const foreground = (p: string) => `
<ellipse cx="54" cy="83" rx="23" ry="4.5" fill="#020817" opacity="0.55" filter="url(#${p}soft)"/>
<ellipse cx="54" cy="80" rx="26" ry="9" fill="#38bdf8" opacity="0.35" filter="url(#${p}soft)"/>
<g clip-path="url(#${p}tc)">
  <rect x="28" y="28" width="52" height="52" fill="url(#${p}tile)"/>
  <path d="M28 64 C38 56 46 70 57 63 C66 57 72 56 80 60 V80 H28 Z" fill="url(#${p}wave)" opacity="0.92"/>
  <path d="M28 59 C39 51 47 65 58 58 C67 52.5 73 52 80 55.5 V60 C72 56.5 66 57.5 57.5 63 C46 70 38 57 28 65 Z" fill="url(#${p}ribbon)"/>
  <path d="M28 28 H80 V47 C66 41 44 42 28 50 Z" fill="url(#${p}gloss)" opacity="0.75"/>
  <path d="M33 76.5 H75" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.8" stroke-linecap="round"/>
</g>
<rect x="28.4" y="28.4" width="51.2" height="51.2" rx="14.6" fill="none" stroke="url(#${p}rim)" stroke-width="0.9"/>
<rect x="27.6" y="27.6" width="52.8" height="52.8" rx="15.4" fill="none" stroke="#020c2b" stroke-opacity="0.35" stroke-width="0.6"/>
<path d="M41.5 54.5 L50 63 L67 45.5" fill="none" stroke="#ffffff" stroke-width="6.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#${p}chk)"/>`

const monochrome = () => `
<rect x="29" y="29" width="50" height="50" rx="14.5" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M41.5 54.5 L50 63 L67 45.5" fill="none" stroke="#fff" stroke-width="6.6" stroke-linecap="round" stroke-linejoin="round"/>`

const scaled = (inner: string, k: number) => `<g transform="translate(54 54) scale(${k}) translate(-54 -54)">${inner}</g>`

export function iconSvg(variant: IconVariant, p = 'i', size?: number) {
  const wh = size ? ` width="${size}" height="${size}"` : ''
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"${wh}>`
  switch (variant) {
    case 'background':
      return `${open}${defs(p)}${background(p)}</svg>`
    case 'foreground':
      return `${open}${defs(p)}${scaled(foreground(p), 1.1)}</svg>`
    case 'monochrome':
      return `${open}${scaled(monochrome(), 1.1)}</svg>`
    case 'adaptive':
      return `${open}${defs(p)}${background(p)}${scaled(foreground(p), 1.1)}</svg>`
    case 'round':
      return `${open}${defs(p)}<clipPath id="${p}rc"><circle cx="54" cy="54" r="54"/></clipPath><g clip-path="url(#${p}rc)">${background(p)}${scaled(foreground(p), 1.3)}</g><circle cx="54" cy="54" r="53.4" fill="none" stroke="#9cc8ff" stroke-opacity="0.22" stroke-width="1.2"/></svg>`
    case 'square':
    default:
      return `${open}${defs(p)}<clipPath id="${p}sc"><rect width="108" height="108" rx="25"/></clipPath><g clip-path="url(#${p}sc)">${background(p)}${scaled(foreground(p), 1.36)}</g><rect x="0.6" y="0.6" width="106.8" height="106.8" rx="24.4" fill="none" stroke="#9cc8ff" stroke-opacity="0.22" stroke-width="1.2"/></svg>`
  }
}
