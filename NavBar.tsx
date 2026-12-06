import { motion, AnimatePresence } from 'motion/react'
import { Plus } from 'lucide-react'
import { useStore } from '../lib/store'
import { spring, ease } from '../lib/motion'
import type { Tab } from '../lib/types'
import { NavIcon } from './NavIcons'
import { cx } from './ui'

export const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'focus', label: 'Focus' },
  { id: 'settings', label: 'Settings' },
]

/**
 * Floating glass tab bar + quick-add button.
 * Layout is fixed: five equal cells and a 56dp add button that is always
 * present, so nothing reflows between tabs. The selection pill is a single
 * element translated by whole multiples of its own width — no measurement,
 * so it can't jump, overshoot or desync from the tabs.
 * Compose: Box + Modifier.offset { IntOffset(animateIntAsState(index * cellWidth)) }.
 */
export function NavBar({ visible }: { visible: boolean }) {
  const { state, dispatch } = useStore()
  const idx = TABS.findIndex((t) => t.id === state.tab)

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          className="absolute inset-x-3 z-40 flex items-center gap-2 @min-[400px]:inset-x-4 @min-[400px]:gap-2.5"
          style={{ bottom: 'calc(var(--inset-bottom) + 6px)' }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.22, ease }}
        >
          <nav className="glass-2 specular relative flex h-[62px] min-w-0 flex-1 rounded-full p-1" aria-label="Primary">
            <motion.span
              aria-hidden
              className="absolute bottom-1 left-1 top-1 rounded-full bg-accent-soft"
              style={{ width: 'calc((100% - 8px) / 5)', boxShadow: 'inset 0 1px 0 var(--glass-hi), inset 0 0 0 0.5px color-mix(in srgb, var(--accent) 30%, transparent)' }}
              initial={false}
              animate={{ x: `${idx * 100}%` }}
              transition={state.settings.reduceMotion ? { duration: 0 } : spring.tab}
            />
            {TABS.map((t) => {
              const active = state.tab === t.id
              const running = t.id === 'focus' && state.focus.running && !active
              return (
                <button
                  key={t.id}
                  onClick={() => dispatch({ type: 'tab', tab: t.id })}
                  aria-current={active ? 'page' : undefined}
                  className={cx('relative z-[1] flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] outline-none transition-colors duration-200', active ? 'text-accent-strong' : 'text-ink-3 active:text-ink-2')}
                >
                  <span className="relative">
                    <NavIcon name={t.id} active={active} size={23} />
                    {running && <span className="absolute -right-0.5 top-0 size-[7px] rounded-full bg-accent ring-2 ring-[var(--glass-3)]" />}
                  </span>
                  <span className="text-[10px] font-semibold leading-none tracking-[0.005em]">{t.label}</span>
                </button>
              )
            })}
          </nav>
          <motion.button
            aria-label="New task"
            onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'create', due: state.tab === 'upcoming' ? 1 : 0 } } })}
            whileTap={{ scale: 0.92 }}
            transition={spring.snappy}
            className="accent-fill specular relative grid size-[52px] shrink-0 place-items-center rounded-full @min-[400px]:size-[56px]"
          >
            <Plus size={24} strokeWidth={2.2} />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
