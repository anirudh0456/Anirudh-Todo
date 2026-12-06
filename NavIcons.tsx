import { useId } from 'react'

/**
 * Tab icons — custom 24dp vectors drawn on the same grid as Lucide
 * (1.75 stroke, round caps). Each has an outline and a filled state;
 * the filled state reuses the outline strokes plus a masked fill, so
 * both states share identical optical bounds and never shift.
 */
export type NavIconName = 'today' | 'upcoming' | 'tasks' | 'focus' | 'settings'

const GEAR =
  'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915'

function Outline({ name }: { name: NavIconName }) {
  switch (name) {
    case 'today':
      return (
        <>
          <circle cx="12" cy="12" r="4" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4
            return <line key={i} x1={12 + 7 * Math.cos(a)} y1={12 + 7 * Math.sin(a)} x2={12 + 9 * Math.cos(a)} y2={12 + 9 * Math.sin(a)} />
          })}
        </>
      )
    case 'upcoming':
      return (
        <>
          <rect x="3.5" y="4.75" width="17" height="15.75" rx="3.75" />
          <path d="M3.5 9.75h17M8 3v3.25M16 3v3.25" />
        </>
      )
    case 'tasks':
      return (
        <>
          <circle cx="5.75" cy="6.5" r="2" />
          <circle cx="5.75" cy="12" r="2" />
          <circle cx="5.75" cy="17.5" r="2" />
          <path d="M10.75 6.5H20M10.75 12H20M10.75 17.5H20" />
        </>
      )
    case 'focus':
      return (
        <>
          <circle cx="12" cy="13.25" r="7.75" />
          <path d="M12 9.25v4.25M9.75 2.75h4.5" />
        </>
      )
    case 'settings':
      return (
        <>
          <path d={GEAR} />
          <circle cx="12" cy="12" r="3" />
        </>
      )
  }
}

function Fill({ name, m }: { name: NavIconName; m: string }) {
  const mask = `url(#${m})`
  switch (name) {
    case 'today':
      return <circle cx="12" cy="12" r="4.6" fill="currentColor" stroke="none" />
    case 'upcoming':
      return (
        <>
          <mask id={m}>
            <rect x="3.5" y="4.75" width="17" height="15.75" rx="3.75" fill="#fff" />
            {[
              [8, 13.6],
              [12, 13.6],
              [16, 13.6],
              [8, 17.1],
              [12, 17.1],
            ].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="1.15" fill="#000" />
            ))}
          </mask>
          <rect x="3.5" y="4.75" width="17" height="15.75" rx="3.75" fill="currentColor" stroke="none" mask={mask} />
        </>
      )
    case 'tasks':
      return (
        <>
          {[6.5, 12, 17.5].map((y) => (
            <circle key={y} cx="5.75" cy={y} r="2.6" fill="currentColor" stroke="none" />
          ))}
        </>
      )
    case 'focus':
      return (
        <>
          <mask id={m}>
            <circle cx="12" cy="13.25" r="7.75" fill="#fff" />
            <path d="M12 9.25v4.25" stroke="#000" strokeWidth="2" strokeLinecap="round" />
          </mask>
          <circle cx="12" cy="13.25" r="7.75" fill="currentColor" stroke="none" mask={mask} />
        </>
      )
    case 'settings':
      return (
        <>
          <mask id={m}>
            <path d={GEAR} fill="#fff" />
            <circle cx="12" cy="12" r="3" fill="#000" />
          </mask>
          <path d={GEAR} fill="currentColor" stroke="none" mask={mask} />
        </>
      )
  }
}

export function NavIcon({ name, active, size = 24 }: { name: NavIconName; active: boolean; size?: number }) {
  const m = `m${useId().replace(/:/g, '')}`
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g style={{ opacity: active ? 1 : 0, transition: 'opacity 200ms ease' }}>
        <Fill name={name} m={m} />
      </g>
      <Outline name={name} />
    </svg>
  )
}
