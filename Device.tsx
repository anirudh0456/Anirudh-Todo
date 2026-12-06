import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export const SCREEN_W = 412
export const SCREEN_H = 892
const BEZEL = 11

/** Pixel-class Android device frame (412×892dp viewport) */
export function Device({ children, scale = 1 }: { children: ReactNode; scale?: number }) {
  const W = SCREEN_W + BEZEL * 2
  const H = SCREEN_H + BEZEL * 2
  return (
    <div style={{ width: W * scale, height: H * scale }} className="relative shrink-0">
      <div
        style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left', padding: BEZEL }}
        className="absolute left-0 top-0 rounded-[60px] bg-[#0c0e0d] shadow-[0_0_0_1.5px_#2c312e,0_0_0_3px_#0a0b0a,0_50px_100px_-30px_rgba(0,0,0,0.55),0_30px_60px_-30px_rgba(52,120,229,0.22)]"
      >
        <span className="absolute -right-[3px] top-[180px] h-[64px] w-[3px] rounded-r bg-[#26302b]" />
        <span className="absolute -right-[3px] top-[270px] h-[110px] w-[3px] rounded-r bg-[#26302b]" />
        <div className="relative h-full w-full overflow-hidden rounded-[50px]" style={{ transform: 'translateZ(0)' }}>
          {children}
          <span className="pointer-events-none absolute left-1/2 top-[11px] z-[90] size-[13px] -translate-x-1/2 rounded-full bg-black ring-[1.5px] ring-[#1a1d1b]" />
        </div>
      </div>
    </div>
  )
}

/** Scale the device to fit its container */
export function useFitScale(pad = 32) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.8)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const h = el.clientHeight - pad
      const w = el.clientWidth - pad
      setScale(Math.max(0.4, Math.min(1, h / (SCREEN_H + 22), w / (SCREEN_W + 22))))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [pad])
  return { ref, scale }
}
