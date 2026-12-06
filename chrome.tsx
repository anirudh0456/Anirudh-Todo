import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform, type MotionValue } from 'motion/react'
import { BatteryFull, ChevronLeft, Signal, Wifi, Check, Trash2, Info } from 'lucide-react'
import { useStore } from '../lib/store'
import { spring, ease } from '../lib/motion'
import { IconButton, cx } from './ui'

/* Shared scroll value for subtle ambient parallax */
export const ScrollCtx = createContext<MotionValue<number> | null>(null)

export function StatusBar() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[60] flex h-9 items-center justify-between px-6 text-[13px] font-semibold text-ink">
      <span className="tnum">9:41</span>
      <span className="flex items-center gap-1.5">
        <Signal size={14} strokeWidth={2.4} />
        <Wifi size={14} strokeWidth={2.4} />
        <BatteryFull size={18} strokeWidth={2} />
      </span>
    </div>
  )
}

export function GestureBar() {
  return <div className="pointer-events-none absolute bottom-[6px] left-1/2 z-[80] h-[4px] w-[108px] -translate-x-1/2 rounded-full bg-ink/60" />
}

/** Quiet ambient light — one soft sky glow at the top, slow parallax on scroll */
export function Ambient({ glow = 1 }: { glow?: number }) {
  const scroll = useContext(ScrollCtx)
  const fallback = useMotionValue(0)
  const y = useTransform(scroll ?? fallback, (v) => -Math.min(v, 400) * 0.15)
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-bg">
      <motion.div style={{ y }} className="absolute inset-0">
        <div
          className="absolute -top-[18%] left-1/2 h-[46%] w-[140%] -translate-x-1/2 rounded-[50%] transition-opacity duration-700"
          style={{ background: 'radial-gradient(closest-side, var(--ambient-1), transparent)', opacity: glow }}
        />
        <div className="absolute -right-[30%] top-[4%] h-[30%] w-[80%] rounded-[50%]" style={{ background: 'radial-gradient(closest-side, var(--ambient-2), transparent)' }} />
      </motion.div>
    </div>
  )
}

/**
 * Screen scaffold: scroll container + large title that collapses into a
 * compact glass top bar. Compose: LargeTopAppBar + exitUntilCollapsed.
 */
export function Screen({
  title,
  eyebrow,
  back,
  actions,
  children,
  header,
  bottomPad,
  className,
}: {
  title?: string
  eyebrow?: ReactNode
  back?: boolean
  actions?: ReactNode
  children: ReactNode
  header?: ReactNode
  bottomPad?: number | string
  className?: string
}) {
  const { dispatch } = useStore()
  const parallax = useContext(ScrollCtx)
  const local = useMotionValue(0)
  const barOpacity = useTransform(local, [8, 48], [0, 1])
  const titleOpacity = useTransform(local, [40, 72], [0, 1])

  useEffect(() => {
    parallax?.set(0)
  }, [parallax])

  return (
    <div className="absolute inset-0">
      <div
        onScroll={(e) => {
          const v = (e.target as HTMLDivElement).scrollTop
          local.set(v)
          parallax?.set(v)
        }}
        className={cx('no-scrollbar absolute inset-0 overflow-y-auto overscroll-contain', className)}
        style={{ paddingBottom: bottomPad ?? 'calc(var(--inset-bottom) + 118px)' }}
      >
        <div style={{ height: 'calc(var(--inset-top) + 56px)' }} />
        {header ??
          (title && (
            <div className="px-5 pb-5">
              {eyebrow && <div className="mb-1 text-[13px] font-semibold text-ink-3">{eyebrow}</div>}
              <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-ink">{title}</h1>
            </div>
          ))}
        {children}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-30" style={{ height: 'calc(var(--inset-top) + 56px)' }}>
        <motion.div style={{ opacity: barOpacity }} className="absolute inset-0 border-b border-hairline bg-[var(--glass-2)] backdrop-blur-[28px] backdrop-saturate-[1.8]" />
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex h-14 items-center gap-2 px-4">
          {back && <IconButton icon={ChevronLeft} label="Back" onClick={() => dispatch({ type: 'pop' })} />}
          <motion.div style={{ opacity: titleOpacity }} className={cx('min-w-0 flex-1 truncate text-[16px] font-semibold tracking-[-0.01em] text-ink', back ? 'text-center' : 'pl-1')}>
            {title}
          </motion.div>
          <div className="flex items-center gap-2">{actions}</div>
          {back && !actions && <div className="w-10" />}
        </div>
      </div>
    </div>
  )
}

export function BottomSheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-[70]">
          <motion.div className="absolute inset-0" style={{ background: 'var(--scrim)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-label={title}
            className="glass-3 absolute inset-x-2 flex max-h-[88%] flex-col rounded-[30px]"
            style={{ bottom: 'max(8px, calc(var(--inset-bottom) - 6px))' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.24, ease } }}
            transition={spring.sheet}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.02, bottom: 0.5 }}
            onDragEnd={(_, i) => {
              if (i.offset.y > 100 || i.velocity.y > 500) onClose()
            }}
          >
            <div className="flex cursor-grab justify-center pb-1 pt-2.5 active:cursor-grabbing">
              <div className="h-[5px] w-9 rounded-full bg-ink-4/70" />
            </div>
            <div
              className="no-scrollbar overflow-y-auto"
              onPointerDownCapture={(e) => e.stopPropagation()}
              onFocusCapture={(e) => {
                // keep focused fields clear of the on-screen keyboard
                const el = e.target as HTMLElement
                if (el.matches('input, textarea')) setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 280)
              }}
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function DialogShell({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-[75] grid place-items-center p-8">
          <motion.div className="absolute inset-0" style={{ background: 'var(--scrim)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} />
          <motion.div
            role="alertdialog"
            className="glass-3 relative w-full rounded-[26px] p-6"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14, ease } }}
            transition={spring.sheet}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function Toast({ lifted }: { lifted: boolean }) {
  const { state, dispatch } = useStore()
  const t = state.toast
  const Icon = t?.icon === 'trash' ? Trash2 : t?.icon === 'info' ? Info : Check
  return (
    <div className="pointer-events-none absolute inset-x-4 z-[65] flex justify-center" style={{ bottom: lifted ? 'calc(var(--inset-bottom) + 82px)' : 'calc(var(--inset-bottom) + 10px)', transition: 'bottom .25s' }}>
      <AnimatePresence mode="popLayout">
        {t && (
          <motion.div
            key={t.id}
            className="glass-3 pointer-events-auto flex h-11 items-center gap-2.5 rounded-full pl-3.5 pr-1.5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6, transition: { duration: 0.16 } }}
            transition={spring.smooth}
          >
            <Icon size={16} strokeWidth={2.2} className={t.icon === 'trash' ? 'text-danger' : 'text-accent-strong'} />
            <span className="pr-1 text-[14px] font-semibold text-ink">{t.message}</span>
            {t.undoTask ? (
              <button onClick={() => dispatch({ type: 'restoreTask', task: t.undoTask!, spawnedId: t.spawnedId })} className="h-8 rounded-full px-3 text-[13.5px] font-semibold text-accent-ink">
                Undo
              </button>
            ) : (
              <span className="w-1.5" />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
