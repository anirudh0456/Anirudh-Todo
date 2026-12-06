import { motion, AnimatePresence } from 'motion/react'
import { useEffect } from 'react'
import { useStore } from '../lib/store'
import { spring } from '../lib/motion'
import { LogoMark } from './Logo'

/** Heads-up notification (in-app). Tap to act, swipe up or wait to dismiss. */
export function NotificationBanner() {
  const { state, dispatch } = useStore()
  const b = state.banner
  const close = () => dispatch({ type: 'set', patch: { banner: null } })

  useEffect(() => {
    if (!b || state.isStatic) return
    const t = setTimeout(close, 7000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b?.id, state.isStatic])

  const open = () => {
    if (!b) return
    close()
    if (b.kind === 'eod') dispatch({ type: 'set', patch: { sheet: { type: 'eod-review' } } })
    else if (b.kind === 'birthday') dispatch({ type: 'push', route: { name: 'birthdays' } })
    else if (b.taskId) dispatch({ type: 'push', route: { name: 'task', id: b.taskId } })
  }
  const cta = b?.kind === 'eod' ? 'Review' : b?.kind === 'birthday' ? 'View' : b?.taskId ? 'Open' : null

  return (
    <div className="pointer-events-none absolute inset-x-2 z-[85]" style={{ top: 'calc(var(--inset-top) + 4px)' }}>
      <AnimatePresence>
        {b && (
          <motion.div
            key={b.id}
            role="status"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.6, bottom: 0.05 }}
            onDragEnd={(_, i) => (i.offset.y < -30 || i.velocity.y < -300) && close()}
            initial={{ y: -90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -90, opacity: 0, transition: { duration: 0.22 } }}
            transition={spring.sheet}
            className="glass-3 pointer-events-auto flex items-start gap-3 rounded-[22px] p-3.5"
          >
            <LogoMark size={36} className="shrink-0 rounded-[9px]" />
            <button onClick={open} className="min-w-0 flex-1 text-left">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink-3">
                TODO <span>·</span> now
              </div>
              <div className="mt-0.5 truncate text-[14.5px] font-semibold text-ink">{b.title}</div>
              <div className="text-[13.5px] leading-snug text-ink-2">{b.body}</div>
            </button>
            {cta && (
              <button onClick={open} className="mt-4 h-8 shrink-0 rounded-full bg-accent-soft px-3 text-[13px] font-semibold text-accent-ink">
                {cta}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
