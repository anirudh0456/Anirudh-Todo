import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { StoreProvider, previewState, type State, type Theme } from '../lib/store'
import { PhoneApp } from './PhoneApp'
import { Device } from './Device'
import { PRESETS, type Preset } from './presets'

function Lazy({ children, h }: { children: React.ReactNode; h: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} style={{ minHeight: h }}>
      {on ? children : <div className="skeleton rounded-[28px]" style={{ height: h }} />}
    </div>
  )
}

function Frame({ preset, theme, scale }: { preset: Preset; theme: Theme; scale: number }) {
  const base = previewState()
  const init: Partial<State> = {
    ...base,
    ...preset.init,
    ...preset.preview,
    theme,
    isStatic: true,
    ...(preset.id === 'focus' ? { focus: { ...base.focus!, remaining: 17 * 60 + 42 } } : {}),
  }
  return (
    <div className="pointer-events-none">
      <StoreProvider initial={init}>
        <Device scale={scale}>
          <PhoneApp />
        </Device>
      </StoreProvider>
    </div>
  )
}

export function Gallery({ onOpen }: { onOpen: (p: Preset) => void }) {
  const scale = 0.42
  const h = Math.round(914 * scale)
  const groups = ['Intro', 'Core', 'Detail', 'Overlays & states'] as const
  return (
    <div className="mx-auto max-w-[1600px] px-6 pb-24 pt-4 md:px-10">
      <div className="mb-10 max-w-2xl">
        <h2 className="text-[34px] font-extrabold tracking-[-0.04em] text-ink">Every screen, both themes.</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
          {PRESETS.length} screens and states rendered live from the same components as the prototype — light and dark side by side. Select any pair to open it in the interactive prototype.
        </p>
      </div>
      {groups.map((g) => (
        <section key={g} className="mb-14">
          <div className="mb-5 flex items-center gap-3">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-ink-3">{g}</h3>
            <span className="h-px flex-1 bg-hairline-2" />
          </div>
          <div className="grid gap-x-8 gap-y-10 [grid-template-columns:repeat(auto-fill,minmax(400px,1fr))]">
            {PRESETS.filter((p) => p.group === g).map((p) => (
              <div key={p.id} role="button" tabIndex={0} aria-label={`Open ${p.name} in prototype`} onClick={() => onOpen(p)} onKeyDown={(e) => e.key === 'Enter' && onOpen(p)} className="group cursor-pointer text-left outline-none">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-[15px] font-bold tracking-[-0.01em] text-ink">{p.name}</span>
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-3 opacity-0 transition-opacity group-hover:opacity-100">
                    Open <ArrowUpRight size={14} />
                  </span>
                </div>
                <div className="flex gap-4 rounded-[32px] p-3 transition-colors group-hover:bg-hairline">
                  <Lazy h={h}>
                    <Frame preset={p} theme="light" scale={scale} />
                  </Lazy>
                  <Lazy h={h}>
                    <Frame preset={p} theme="dark" scale={scale} />
                  </Lazy>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
