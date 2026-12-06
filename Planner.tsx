import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { CalendarDays, ChevronLeft, ChevronRight, Plus, X, CalendarX2, Cake } from 'lucide-react'
import { useStore, useH24 } from '../lib/store'
import { dateFromOffset, fmt, nextBirthday, offsetFromDate, PRIORITY_META, smartSort, timeLabel, today } from '../lib/data'
import { spring, ease } from '../lib/motion'
import { Screen } from '../components/chrome'
import { TaskCard } from '../components/TaskCard'
import { Button, EmptyState, IconButton, cx } from '../components/ui'
import type { Birthday, Task } from '../lib/types'

function DayDots({ tasks, onAccent }: { tasks: Task[]; onAccent?: boolean }) {
  const pending = tasks.filter((t) => !t.done).sort(smartSort).slice(0, 3)
  return (
    <span className="flex h-1 items-center justify-center gap-[3px]">
      {pending.map((t) => (
        <span key={t.id} className="size-1 rounded-full" style={{ background: onAccent ? 'var(--on-accent)' : t.priority === 'none' ? 'var(--ink-4)' : PRIORITY_META[t.priority].color }} />
      ))}
    </span>
  )
}

export function UpcomingScreen() {
  const { state, dispatch } = useStore()
  const [sel, setSel] = useState<number | null>(null)
  const future = state.tasks.filter((t) => t.due !== null && t.due >= 1)
  const days = Array.from({ length: 7 }, (_, i) => i)
  const filtered = sel === null ? future : state.tasks.filter((t) => t.due === sel)

  // Birthdays in the next two weeks appear quietly inside their day
  const bds = new Map<number, { b: Birthday; turns?: number }[]>()
  if (state.settings.birthdayReminders)
    state.birthdays.forEach((b) => {
      const n = nextBirthday(b)
      if (n.inDays >= 1 && n.inDays <= 13 && (sel === null || sel === n.inDays)) bds.set(n.inDays, [...(bds.get(n.inDays) ?? []), { b, turns: n.turns }])
    })
  const groups: { key: string; title: string; sub: string; tasks: Task[]; bds: { b: Birthday; turns?: number }[] }[] = []
  const byDay = new Map<number, Task[]>()
  filtered.forEach((t) => byDay.set(t.due!, [...(byDay.get(t.due!) ?? []), t]))
  bds.forEach((_, d) => !byDay.has(d) && byDay.set(d, []))
  const later: Task[] = []
  ;[...byDay.keys()]
    .sort((a, b) => a - b)
    .forEach((d) => {
      const ts = byDay.get(d)!.sort(smartSort)
      if (d >= 7 && sel === null) return later.push(...ts)
      const date = dateFromOffset(d)
      groups.push({ key: String(d), title: d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : fmt(date, { weekday: 'long' }), sub: fmt(date, { month: 'short', day: 'numeric' }), tasks: ts, bds: bds.get(d) ?? [] })
    })
  const laterBds = [...bds.entries()].filter(([d]) => d >= 7 && sel === null).flatMap(([, v]) => v)
  if (later.length || laterBds.length) groups.push({ key: 'later', title: 'Later', sub: 'Beyond this week', tasks: later, bds: laterBds })

  return (
    <Screen title="Upcoming" eyebrow={`${future.filter((t) => !t.done).length} tasks ahead`} actions={<IconButton icon={CalendarDays} label="Open calendar" onClick={() => dispatch({ type: 'push', route: { name: 'calendar' } })} />}>
      <div className="px-4">
        <div className="surface relative grid grid-cols-7 rounded-[20px] p-1.5">
          {sel !== null && (
            <motion.span
              aria-hidden
              className="absolute bottom-1.5 left-1.5 top-1.5 rounded-[15px] bg-accent"
              style={{ width: 'calc((100% - 12px) / 7)' }}
              initial={{ x: `${sel * 100}%`, opacity: 0 }}
              animate={{ x: `${sel * 100}%`, opacity: 1 }}
              transition={spring.tab}
            />
          )}
          {days.map((d) => {
            const date = dateFromOffset(d)
            const active = sel === d
            const ts = state.tasks.filter((t) => t.due === d)
            return (
              <button key={d} onClick={() => setSel(active ? null : d)} className="relative z-[1] flex flex-col items-center gap-1 py-2" aria-pressed={active}>
                <span className={cx('text-[11px] font-semibold uppercase transition-colors duration-200', active ? 'text-on-accent/80' : 'text-ink-3')}>{fmt(date, { weekday: 'narrow' })}</span>
                <span className={cx('tnum text-[17px] font-semibold transition-colors duration-200', active ? 'text-on-accent' : d === 0 ? 'text-accent-strong' : 'text-ink')}>{date.getDate()}</span>
                <DayDots tasks={ts} onAccent={active} />
              </button>
            )
          })}
        </div>

        <AnimatePresence initial={false}>
          {sel !== null && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22, ease }} className="overflow-hidden">
              <div className="flex items-center justify-between px-1 pt-4">
                <span className="text-[13.5px] font-medium text-ink-2">
                  Showing <b className="font-semibold text-ink">{fmt(dateFromOffset(sel), { weekday: 'long', month: 'short', day: 'numeric' })}</b>
                </span>
                <button onClick={() => setSel(null)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-ink">
                  <X size={13} strokeWidth={2.4} /> Clear
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-6 space-y-7">
          {groups.length === 0 && (
            <div className="surface rounded-[22px]">
              <EmptyState icon={CalendarX2} title="Nothing scheduled" body="This day is wide open. Plan something or keep it free." action="Add task" onAction={() => dispatch({ type: 'set', patch: { sheet: { type: 'create', due: sel ?? 1 } } })} />
            </div>
          )}
          {groups.map((g) => (
            <section key={g.key}>
              <div className="mb-2.5 flex items-baseline gap-2 px-1">
                <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">{g.title}</h2>
                <span className="text-[13px] font-medium text-ink-3">{g.sub}</span>
              </div>
              <div className="-mb-2.5">
                {g.bds.map(({ b, turns }) => (
                  <div key={b.id} className="pb-2.5">
                    <button onClick={() => dispatch({ type: 'push', route: { name: 'birthdays' } })} className="flex w-full items-center gap-3 rounded-[18px] bg-accent-softer px-4 py-3 text-left shadow-[0_0_0_1px_var(--hairline)]">
                      <Cake size={18} strokeWidth={1.8} className="shrink-0 text-accent-strong" />
                      <span className="min-w-0 flex-1 truncate text-[14.5px] text-ink">
                        <b className="font-semibold">{b.name}</b>’s birthday{turns ? ` · turns ${turns}` : ''}
                      </span>
                      {g.key === 'later' && <span className="text-[12.5px] text-ink-3">{fmt(nextBirthday(b).date, { month: 'short', day: 'numeric' })}</span>}
                    </button>
                  </div>
                ))}
                <AnimatePresence initial={false}>
                  {g.tasks.map((t) => (
                    <TaskCard key={t.id} task={t} showDate={g.key === 'later'} />
                  ))}
                </AnimatePresence>
              </div>
            </section>
          ))}
        </div>
      </div>
    </Screen>
  )
}

export function CalendarScreen() {
  const { state, dispatch } = useStore()
  const h24 = useH24()
  const [month, setMonth] = useState(0)
  const [dir, setDir] = useState(0)
  const [sel, setSel] = useState(0)
  const mondayFirst = state.settings.weekStart === 'monday'
  const t0 = today()
  const first = new Date(t0.getFullYear(), t0.getMonth() + month, 1)
  const startPad = mondayFirst ? (first.getDay() + 6) % 7 : first.getDay()
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((startPad + daysInMonth) / 7) * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i - startPad + 1))
  const heads = mondayFirst ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const selTasks = state.tasks.filter((t) => t.due === sel).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
  const timed = selTasks.filter((t) => t.time)
  const untimed = selTasks.filter((t) => !t.time)
  const shift = (d: number) => {
    setDir(d)
    setMonth((m) => m + d)
  }

  return (
    <Screen back title="Calendar">
      <div className="px-4">
        <div className="surface overflow-hidden rounded-[22px] px-3 pb-3 pt-3">
          <div className="mb-2 flex items-center justify-between pl-2">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={month} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2, ease }} className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
                {fmt(first, { month: 'long', year: 'numeric' })}
              </motion.span>
            </AnimatePresence>
            <div className="flex items-center">
              {month !== 0 && (
                <button onClick={() => (setDir(month > 0 ? -1 : 1), setMonth(0))} className="mr-1 h-8 rounded-full px-3 text-[13.5px] font-semibold text-accent-ink">
                  Today
                </button>
              )}
              <button onClick={() => shift(-1)} aria-label="Previous month" className="grid size-9 place-items-center rounded-full text-accent-strong active:bg-hairline">
                <ChevronLeft size={21} strokeWidth={2} />
              </button>
              <button onClick={() => shift(1)} aria-label="Next month" className="grid size-9 place-items-center rounded-full text-accent-strong active:bg-hairline">
                <ChevronRight size={21} strokeWidth={2} />
              </button>
            </div>
          </div>
          <div className="mb-1 grid grid-cols-7 text-center text-[11.5px] font-semibold text-ink-3">
            {heads.map((d, i) => (
              <span key={i} className="py-1">
                {d}
              </span>
            ))}
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={month}
              initial={{ opacity: 0, x: dir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -24 }}
              transition={{ duration: 0.26, ease }}
              className="grid grid-cols-7"
            >
              {cells.map((d) => {
                const off = offsetFromDate(d)
                const inMonth = d.getMonth() === first.getMonth()
                const isSel = off === sel
                const isToday = off === 0
                const ts = state.tasks.filter((t) => t.due === off)
                return (
                  <button key={d.toISOString()} onClick={() => setSel(off)} className="relative flex h-[48px] flex-col items-center justify-center gap-1" aria-pressed={isSel} aria-label={fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}>
                    <motion.span
                      className="absolute left-1/2 top-1/2 size-[42px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
                      initial={false}
                      animate={{ opacity: isSel ? 1 : 0, scale: isSel ? 1 : 0.7 }}
                      transition={spring.smooth}
                    />
                    <span className={cx('tnum relative text-[15px] font-semibold transition-colors duration-200', isSel ? 'text-on-accent' : !inMonth ? 'text-ink-4' : isToday ? 'text-accent-strong' : 'text-ink')}>{d.getDate()}</span>
                    <span className={cx('relative', !inMonth && 'opacity-40')}>
                      <DayDots tasks={ts} onAccent={isSel} />
                    </span>
                  </button>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-7">
          <div className="mb-3 flex items-end justify-between px-1">
            <div>
              <div className="text-[13px] font-semibold text-ink-3">{sel === 0 ? 'Today' : sel === 1 ? 'Tomorrow' : fmt(dateFromOffset(sel), { weekday: 'long' })}</div>
              <h2 className="text-[20px] font-bold tracking-[-0.025em] text-ink">{fmt(dateFromOffset(sel), { month: 'long', day: 'numeric' })}</h2>
            </div>
            <Button size="sm" variant="soft" icon={Plus} onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'create', due: sel } } })}>
              Add
            </Button>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={sel} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              {selTasks.length === 0 ? (
                <div className="surface rounded-[22px]">
                  <EmptyState icon={CalendarX2} title="A free day" body="No tasks scheduled. Tap Add to plan something." />
                </div>
              ) : (
                <>
                  {timed.map((t) => (
                    <div key={t.id} className="flex gap-3">
                      <div className="w-[60px] shrink-0 pt-[15px] text-right">
                        <span className="tnum whitespace-nowrap text-[12.5px] font-semibold text-ink-2">{timeLabel(t.time, h24)}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <TaskCard task={t} compact />
                      </div>
                    </div>
                  ))}
                  {untimed.length > 0 && (
                    <div className="mt-2">
                      <div className="mb-2 px-1 text-[13px] font-semibold text-ink-3">Any time</div>
                      {untimed.map((t) => (
                        <TaskCard key={t.id} task={t} compact />
                      ))}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Screen>
  )
}
