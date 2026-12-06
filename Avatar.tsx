import { useEffect, useRef, useState } from 'react'
import { Cloud, Flame, Flower2, Heart, Moon, MountainSnow, Orbit, Snowflake, Sparkles, Star, Sun, Wind, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react'
import type { AvatarRef } from '../lib/types'

/** Built-in avatars: calm two-tone gradients with a single refined glyph. */
export const AVATARS: { id: string; name: string; from: string; to: string; icon: LucideIcon }[] = [
  { id: 'sky', name: 'Sky', from: '#a9d0ff', to: '#3d82f0', icon: Cloud },
  { id: 'breeze', name: 'Breeze', from: '#a5f0ff', to: '#1597d6', icon: Wind },
  { id: 'dusk', name: 'Dusk', from: '#cdbcff', to: '#6d4ae0', icon: Moon },
  { id: 'sunrise', name: 'Sunrise', from: '#ffd2a1', to: '#f07a2a', icon: Sun },
  { id: 'blossom', name: 'Blossom', from: '#ffc2dd', to: '#d4457e', icon: Flower2 },
  { id: 'summit', name: 'Summit', from: '#d4dce8', to: '#4f5d73', icon: MountainSnow },
  { id: 'coral', name: 'Coral', from: '#ffb3ae', to: '#dc3b52', icon: Heart },
  { id: 'gold', name: 'Gold', from: '#ffe7a3', to: '#d58a12', icon: Star },
  { id: 'lilac', name: 'Lilac', from: '#e6dcff', to: '#8e66ef', icon: Sparkles },
  { id: 'midnight', name: 'Midnight', from: '#7f86ff', to: '#1f1b5c', icon: Orbit },
  { id: 'frost', name: 'Frost', from: '#e6f3ff', to: '#6aa9f5', icon: Snowflake },
  { id: 'ember', name: 'Ember', from: '#ffb37a', to: '#b8322a', icon: Flame },
]

export function Avatar({ avatar, size = 40, className = '' }: { avatar: AvatarRef; size?: number; className?: string }) {
  if (avatar.kind === 'custom')
    return <img src={avatar.dataUrl} alt="Profile photo" width={size} height={size} className={`shrink-0 rounded-full object-cover shadow-[0_0_0_1px_var(--hairline)] ${className}`} style={{ width: size, height: size }} />
  const a = AVATARS.find((x) => x.id === avatar.id) ?? AVATARS[0]
  return (
    <span
      role="img"
      aria-label={`${a.name} avatar`}
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full text-white ${className}`}
      style={{ width: size, height: size, background: `linear-gradient(150deg, ${a.from}, ${a.to})`, boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.35)' }}
    >
      <span className="absolute inset-0" style={{ background: 'radial-gradient(120% 70% at 30% 0%, rgba(255,255,255,0.45), transparent 60%)' }} />
      <a.icon size={Math.round(size * 0.46)} strokeWidth={size > 56 ? 1.6 : 1.9} className="relative drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)]" />
    </span>
  )
}

/**
 * Circular crop: drag to position, zoom with the slider. Outputs a 320px
 * JPEG data URL (~20–40 KB) so it stays light in local storage.
 */
export function AvatarCropper({ src, onCancel, onDone }: { src: string; onCancel: () => void; onDone: (dataUrl: string) => void }) {
  const BOX = 260
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)

  useEffect(() => {
    const i = new Image()
    i.onload = () => setImg(i)
    i.src = src
  }, [src])

  // base scale: cover the circle
  const base = img ? BOX / Math.min(img.width, img.height) : 1
  const s = base * zoom
  const w = (img?.width ?? 0) * s
  const h = (img?.height ?? 0) * s
  const clamp = (p: { x: number; y: number }) => ({ x: Math.min((w - BOX) / 2, Math.max(-(w - BOX) / 2, p.x)), y: Math.min((h - BOX) / 2, Math.max(-(h - BOX) / 2, p.y)) })
  const cp = clamp(pos)

  const done = () => {
    if (!img) return
    const OUT = 320
    const c = document.createElement('canvas')
    c.width = c.height = OUT
    const ctx = c.getContext('2d')!
    const k = OUT / BOX
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, (BOX / 2 - w / 2 + cp.x) * k, (BOX / 2 - h / 2 + cp.y) * k, w * k, h * k)
    onDone(c.toDataURL('image/jpeg', 0.86))
  }

  return (
    <div className="flex flex-col items-center px-5 pb-5">
      <div className="mb-4 flex w-full items-center justify-between">
        <button onClick={onCancel} className="text-[16px] text-accent-ink">
          Cancel
        </button>
        <span className="text-[16px] font-semibold text-ink">Move and Scale</span>
        <button onClick={done} disabled={!img} className="text-[16px] font-semibold text-accent-ink disabled:opacity-40">
          Use
        </button>
      </div>
      <div
        className="relative touch-none overflow-hidden rounded-[20px] bg-black"
        style={{ width: BOX + 40, height: BOX + 40, cursor: 'grab' }}
        onPointerDown={(e) => {
          ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY, px: cp.x, py: cp.y }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (d) setPos(clamp({ x: d.px + (e.clientX - d.x), y: d.py + (e.clientY - d.y) }))
        }}
        onPointerUp={() => (drag.current = null)}
      >
        {img && <img src={src} alt="" draggable={false} className="pointer-events-none absolute max-w-none select-none" style={{ width: w, height: h, left: (BOX + 40) / 2 - w / 2 + cp.x, top: (BOX + 40) / 2 - h / 2 + cp.y }} />}
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at center, transparent ${BOX / 2}px, rgba(0,0,0,0.55) ${BOX / 2 + 0.5}px)` }} />
        <div className="pointer-events-none absolute rounded-full border border-white/70" style={{ inset: 20 }} />
      </div>
      <div className="mt-5 flex w-full items-center gap-3 px-2 text-ink-3">
        <ZoomOut size={18} strokeWidth={1.8} />
        <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(+e.target.value)} aria-label="Zoom" className="flex-1 accent-[var(--accent)]" />
        <ZoomIn size={18} strokeWidth={1.8} />
      </div>
    </div>
  )
}
