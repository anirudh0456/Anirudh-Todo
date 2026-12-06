import type { Transition } from 'motion/react'

/**
 * TODO motion tokens — critically damped, no overshoot.
 * Compose equivalents (dampingRatio, stiffness):
 *  snappy → spring(1.0f, 1400f)  press, toggles, checks          ~180ms
 *  tab    → spring(1.0f, 900f)   tab indicator, segmented        ~260ms
 *  smooth → spring(1.0f, 700f)   cards, selections               ~300ms
 *  gentle → spring(1.0f, 200f)   progress rings, charts          ~600ms
 *  sheet  → spring(1.0f, 750f)   bottom sheets, dialogs          ~320ms
 */
export const spring = {
  snappy: { type: 'spring', stiffness: 700, damping: 52 } as Transition,
  tab: { type: 'spring', stiffness: 520, damping: 46, mass: 1 } as Transition,
  smooth: { type: 'spring', stiffness: 420, damping: 41 } as Transition,
  gentle: { type: 'spring', stiffness: 140, damping: 26 } as Transition,
  sheet: { type: 'spring', stiffness: 460, damping: 44 } as Transition,
}

/** iOS-style ease-out */
export const ease = [0.32, 0.72, 0, 1] as const

export const dur = { xs: 0.12, sm: 0.18, md: 0.26, lg: 0.4 }
