import { motion, AnimatePresence } from 'motion/react'
import { ChevronRight, CloudRain, Coffee, Pause, Play, RotateCcw, SkipForward, Trees, VolumeX, Target } from 'lucide-react'
import { useStore, modeDuration, useFocusRemaining } from '../lib/store'
import { spring } from '../lib/motion'
import { Screen } from '../components/chrome'
import { Chip, Segmented, cx } from '../components/ui'
import type { FocusMode } from '../lib/types'

const MODE_LABEL: Record<FocusMode, string> = { focus: 'Deep focus', short: 'Short break', long: 'Long break' }

export function FocusScreen() {
  const { state, dispatch } = useStore()
  const f = state.focus
  const total = modeDuration(f.mode, state.settings)
  const remaining = useFocusRemaining()
  const progress = 1 - remaining / total
  const task = state.tasks.find((t) => t.id === f.taskId)
  const list = state.lists.find((l) => l.id === task?.listId)
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0')
  const ss = String(remaining % 60).padStart(2, '0')

  const S = 280
  const R = 124
  const C = 2 * Math.PI * R
  const ang = progress * 2 * Math.PI - Math.PI / 2
  const kx = S / 2 + R * Math.cos(ang)
  const ky = S / 2 + R * Math.sin(ang)

  return (
    <Screen title="Focus" eyebrow={`Session ${(f.sessions % 4) + 1} of 4`}>
      <div className="px-4">
        <Segmented
          value={f.mode}
          onChange={(m) => dispatch({ type: 'focusMode', mode: m })}
          options={[
            { value: 'focus', label: 'Focus' },
            { value: 'short', label: 'Short break' },
            { value: 'long', label: 'Long break' },
          ]}
        />

        <div className="relative mx-auto mt-8 grid place-items-center" style={{ width: S, height: S }}>
          <motion.div
            className="absolute inset-8 rounded-full"
            style={{ background: 'radial-gradient(circle, var(--ambient-1), transparent 70%)' }}
            initial={false}
            animate={{ opacity: f.running ? 1 : 0.4, scale: f.running ? 1.08 : 0.95 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
          <div className="surface absolute inset-[26px] rounded-full" />
          <svg width={S} height={S} className="absolute inset-0 overflow-visible">
            <defs>
              <linearGradient id="fg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: 'var(--ring-a)' }} />
                <stop offset="0.55" style={{ stopColor: 'var(--ring-b)' }} />
                <stop offset="1" style={{ stopColor: 'var(--ring-c)' }} />
              </linearGradient>
            </defs>
            <circle cx={S / 2} cy={S / 2} r={R} fill="none" stroke="var(--hairline-2)" strokeWidth={8} />
            <motion.circle
              cx={S / 2}
              cy={S / 2}
              r={R}
              fill="none"
              stroke="url(#fg)"
              strokeWidth={8}
              strokeLinecap="round"
              strokeDasharray={C}
              transform={`rotate(-90 ${S / 2} ${S / 2})`}
              initial={false}
              animate={{ strokeDashoffset: C * (1 - Math.max(0.0015, progress)) }}
              transition={f.running ? { duration: 1, ease: 'linear' } : spring.gentle}
            />
            <motion.circle r={7} fill="var(--surface)" stroke="var(--accent)" strokeWidth={3} initial={false} animate={{ cx: kx, cy: ky }} transition={f.running ? { duration: 1, ease: 'linear' } : spring.gentle} />
          </svg>
          <div className="relative text-center">
            <div className="text-[13px] font-semibold text-accent-ink">{MODE_LABEL[f.mode]}</div>
            <div className="tnum mt-1 text-[60px] font-bold leading-none tracking-[-0.04em] text-ink">
              {mm}:{ss}
            </div>
            <div className="mt-3 flex justify-center gap-1.5" aria-label={`Session ${(f.sessions % 4) + 1} of 4`}>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cx('size-1.5 rounded-full transition-colors duration-300', i < f.sessions % 4 ? 'bg-accent' : i === f.sessions % 4 ? 'bg-accent/40' : 'bg-ink-4/60')} />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-6">
          <motion.button whileTap={{ scale: 0.9 }} transition={spring.snappy} onClick={() => dispatch({ type: 'focus', patch: { running: false, remaining: total } })} className="glass grid size-14 place-items-center rounded-full text-ink-2" aria-label="Reset">
            <RotateCcw size={21} strokeWidth={1.8} />
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            transition={spring.snappy}
            onClick={() => dispatch({ type: 'focus', patch: { running: !f.running } })}
            className="accent-fill relative grid size-[76px] place-items-center rounded-full"
            aria-label={f.running ? 'Pause' : 'Start'}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={f.running ? 'p' : 's'} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.16 }}>
                {f.running ? <Pause size={28} strokeWidth={0} fill="currentColor" /> : <Play size={28} strokeWidth={0} fill="currentColor" className="translate-x-[2px]" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <motion.button whileTap={{ scale: 0.9 }} transition={spring.snappy} onClick={() => dispatch({ type: 'focus', patch: { remaining: 1, running: true } })} className="glass grid size-14 place-items-center rounded-full text-ink-2" aria-label="Skip">
            <SkipForward size={21} strokeWidth={1.8} />
          </motion.button>
        </div>

        <motion.button whileTap={{ scale: 0.985 }} transition={{ duration: 0.12 }} onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'focus-task' } } })} className="surface mt-8 flex w-full items-center gap-3 rounded-[18px] px-4 py-3.5 text-left">
          <Target size={20} strokeWidth={1.8} className="shrink-0 text-accent-strong" />
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold text-ink-3">Working on</div>
            <div className="truncate text-[15px] font-semibold text-ink">{task?.title ?? 'Choose a task'}</div>
          </div>
          {list && <span className="size-2 rounded-full" style={{ background: list.color }} />}
          <ChevronRight size={18} strokeWidth={2} className="text-ink-4" />
        </motion.button>

        <div className="mb-2.5 mt-6 px-1 text-[13px] font-semibold text-ink-3">Ambient sound</div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {(
            [
              { v: 'none', l: 'Silence', i: VolumeX },
              { v: 'rain', l: 'Rain', i: CloudRain },
              { v: 'forest', l: 'Forest', i: Trees },
              { v: 'cafe', l: 'Café', i: Coffee },
            ] as const
          ).map((o) => (
            <Chip key={o.v} group="sound" icon={o.i} selected={f.sound === o.v} onClick={() => dispatch({ type: 'focus', patch: { sound: o.v } })}>
              {o.l}
            </Chip>
          ))}
        </div>

        <div className="surface mt-6 grid grid-cols-3 divide-x divide-hairline rounded-[18px] py-4">
          {[
            { l: 'Sessions', v: String(f.sessions) },
            { l: 'Focused', v: `${f.sessions * state.settings.focusMinutes}m` },
            { l: 'Daily goal', v: '4' },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <div className="tnum text-[20px] font-bold tracking-[-0.025em] text-ink">{s.v}</div>
              <div className="text-[12.5px] font-medium text-ink-3">{s.l}</div>
            </div>
          ))}
        </div>
      </div>
    </Screen>
  )
}
