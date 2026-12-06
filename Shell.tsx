import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Moon, Sun, Play, RotateCcw, Smartphone, LayoutGrid, Palette, ChevronRight } from 'lucide-react'
import { useStore, type State } from '../lib/store'
import { useAuth } from '../lib/auth'
import { spring } from '../lib/motion'
import { LogoMark, Wordmark } from '../components/Logo'
import { Segmented, cx } from '../components/ui'
import { PhoneApp } from './PhoneApp'
import { Device, useFitScale } from './Device'
import { Gallery } from './Gallery'
import { DesignSystem } from './DesignSystem'
import { PRESETS, type Preset } from './presets'

type Mode = 'prototype' | 'screens' | 'system'

function currentId(s: State) {
  if (s.stage === 'splash') return 'splash'
  if (s.stage === 'welcome') return 'welcome'
  if (s.stage === 'auth') return s.authView ?? 'signin'
  if (s.sheet?.type === 'create') return 'create'
  if (s.sheet?.type === 'filter') return 'filter'
  if (s.sheet?.type === 'edit-profile') return 'edit-profile'
  if (s.sheet?.type === 'daily-reset') return 'daily-reset'
  if (s.sheet?.type === 'eod-review') return 'eod'
  if (s.dialog) return 'dialog'
  const top = s.stack[s.stack.length - 1]
  if (top) return top.name === 'task' ? 'detail' : top.name
  return s.tab
}

const FLOWS: { title: string; body: string; preset: string }[] = [
  { title: 'First launch', body: 'Splash and welcome, then sign in or create an account. Returning users open straight to Today.', preset: 'splash' },
  { title: 'Create a task', body: 'Tap the blue + button, type a title, choose priority, list and repeat.', preset: 'today' },
  { title: 'Complete a task', body: 'Tap a checkbox — the check draws and the ring updates. The card stays put.', preset: 'today' },
  { title: 'Edit your profile', body: 'Change your name, pick an avatar or upload and crop a photo.', preset: 'profile' },
  { title: 'Evening check-in', body: 'Review unfinished tasks: tomorrow, pick a date or dismiss.', preset: 'eod' },
  { title: 'Daily reset', body: 'Carry yesterday’s unfinished tasks forward, reschedule or remove.', preset: 'daily-reset' },
  { title: 'Open the calendar', body: 'From Upcoming tap the calendar icon, then pick days.', preset: 'upcoming' },
  { title: 'Start and pause Focus', body: 'Press play; the nav shows a live countdown on other tabs.', preset: 'focus' },
  { title: 'Switch theme', body: 'Use the top-bar toggle or Settings › Appearance.', preset: 'settings' },
]

function useIsMobile() {
  const q = '(max-width: 760px)'
  const [m, setM] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const mq = matchMedia(q)
    const fn = () => setM(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return m
}

export function Shell() {
  const { state, dispatch, setThemeMode } = useStore()
  const { user } = useAuth()
  const [mode, setMode] = useState<Mode>('prototype')
  const mobile = useIsMobile()
  const { ref, scale } = useFitScale(48)
  const active = currentId(state)

  const jump = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)
    if (!p) return
    if (p.init.stage === 'auth' && user) {
      // Signed in: show the auth screens in the gallery instead of signing out.
      dispatch({ type: 'set', patch: { toast: { id: String(Date.now()), message: 'Sign out to use the sign-in screens — previews are in All screens', icon: 'info' } } })
      return
    }
    // Live jumps only change navigation; point task-specific previews at real data.
    const first = state.tasks.find((t) => !t.done) ?? state.tasks[0]
    const init = { ...p.init }
    if (p.id === 'detail') Object.assign(init, first ? { stack: [{ name: 'task', id: first.id }] } : { stack: [], tab: 'tasks' })
    if (p.id === 'dialog') init.dialog = first ? { type: 'delete', taskId: first.id } : { type: 'clear-completed' }
    dispatch({ type: 'set', patch: { ...init, isStatic: false } })
    setMode('prototype')
  }
  const openPreset = (p: Preset) => jump(p.id)
  // Always confirm — this erases the signed-in account's data.
  const reset = () => dispatch({ type: 'set', patch: { stage: 'app', dialog: { type: 'reset' } } })

  if (mobile)
    return (
      <div className="h-dvh w-full">
        <PhoneApp framed={false} />
      </div>
    )

  const themeBtn = (
    <button
      onClick={(e) => setThemeMode(state.theme === 'light' ? 'dark' : 'light', { x: e.clientX, y: e.clientY })}
      className="glass flex h-10 items-center gap-2 rounded-full pl-1.5 pr-4 text-[13.5px] font-semibold text-ink"
      aria-label="Toggle theme"
    >
      <span className="relative grid size-7 place-items-center overflow-hidden rounded-full bg-accent-soft text-accent-strong">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={state.theme} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={spring.snappy}>
            {state.theme === 'light' ? <Sun size={16} strokeWidth={2.2} /> : <Moon size={16} strokeWidth={2.2} />}
          </motion.span>
        </AnimatePresence>
      </span>
      <span>{state.theme === 'light' ? 'Light' : 'Dark'}</span>
    </button>
  )

  return (
    <div data-theme={state.theme} className="relative flex h-dvh flex-col overflow-hidden bg-bg font-sans text-ink">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-[40%] left-1/2 h-[80%] w-[90%] -translate-x-1/2 rounded-[50%]" style={{ background: 'radial-gradient(closest-side, var(--ambient-1), transparent)' }} />
      </div>

      <header className="relative z-10 flex h-[76px] shrink-0 items-center gap-4 px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <LogoMark size={40} />
          <div className="leading-tight">
            <Wordmark className="text-[19px] text-ink" />
            <div className="hidden text-[12.5px] font-medium text-ink-3 lg:block">Make Every Day Count.</div>
          </div>
        </div>
        <Segmented
          className="w-[440px]"
          value={mode}
          onChange={(v) => setMode(v)}
          options={[
            { value: 'prototype', label: 'Prototype', icon: Smartphone },
            { value: 'screens', label: 'All screens', icon: LayoutGrid },
            { value: 'system', label: 'Design system', icon: Palette },
          ]}
        />
        <div className="flex flex-1 justify-end">{themeBtn}</div>
      </header>

      <main className="relative z-0 min-h-0 flex-1">
        <AnimatePresence mode="wait">
          {mode === 'prototype' && (
            <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="grid h-full grid-cols-1 lg:grid-cols-[260px_1fr] xl:grid-cols-[260px_1fr_300px]">
              <aside className="no-scrollbar hidden overflow-y-auto px-5 pb-8 pt-2 lg:block">
                {(['Intro', 'Core', 'Detail', 'Overlays & states'] as const).map((g) => (
                  <div key={g} className="mb-5">
                    <div className="mb-1.5 px-3 text-[11.5px] font-bold uppercase tracking-[0.12em] text-ink-3">{g}</div>
                    {PRESETS.filter((p) => p.group === g).map((p) => (
                      <button key={p.id} onClick={() => jump(p.id)} className={cx('relative flex h-9 w-full items-center rounded-xl px-3 text-left text-[13.5px] font-semibold transition-colors', active === p.id ? 'text-accent-ink' : 'text-ink-2 hover:text-ink')}>
                        {active === p.id && <motion.span layoutId="shell-nav" transition={spring.smooth} className="absolute inset-0 rounded-xl bg-accent-soft" />}
                        <span className="relative">{p.name}</span>
                      </button>
                    ))}
                  </div>
                ))}
                <button onClick={reset} className="mt-2 flex items-center gap-2 px-3 text-[12.5px] font-semibold text-ink-3 hover:text-ink">
                  <RotateCcw size={14} /> Reset app data…
                </button>
              </aside>

              <div ref={ref} className="flex min-h-0 flex-col items-center justify-center">
                <Device scale={scale}>
                  <PhoneApp />
                </Device>
                <p className="mt-3 text-[12px] font-medium text-ink-3">Android · 412 × 892 dp · tap, swipe and drag to interact</p>
              </div>

              <aside className="no-scrollbar hidden overflow-y-auto px-5 pb-8 pt-2 xl:block">
                <div className="mb-3 px-1 text-[11.5px] font-bold uppercase tracking-[0.12em] text-ink-3">Prototype flows</div>
                <div className="space-y-2">
                  {FLOWS.map((f, i) => (
                    <button key={f.title} onClick={() => jump(f.preset)} className="surface group flex w-full gap-3 rounded-[16px] p-3.5 text-left">
                      <span className="tnum grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[12px] font-semibold text-accent-ink">{i + 1}</span>
                      <span className="flex-1">
                        <span className="block text-[13.5px] font-bold text-ink">{f.title}</span>
                        <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-3">{f.body}</span>
                      </span>
                      <span className="mt-0.5 text-ink-4 transition-colors group-hover:text-accent-strong">
                        <Play size={14} fill="currentColor" />
                      </span>
                    </button>
                  ))}
                </div>
                <button onClick={() => setMode('system')} className="mt-4 flex w-full items-center gap-2 rounded-[20px] border border-dashed border-hairline-2 p-3.5 text-left text-[13px] font-semibold text-ink-2 hover:text-ink">
                  <Palette size={16} className="text-accent-strong" />
                  <span className="flex-1">Tokens, components & motion specs</span>
                  <ChevronRight size={16} />
                </button>
              </aside>
            </motion.div>
          )}
          {mode === 'screens' && (
            <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="no-scrollbar h-full overflow-y-auto">
              <Gallery onOpen={openPreset} />
            </motion.div>
          )}
          {mode === 'system' && (
            <motion.div key="d" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="no-scrollbar h-full overflow-y-auto">
              <DesignSystem />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
