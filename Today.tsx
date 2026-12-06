import { motion, AnimatePresence } from 'motion/react'
import { ChevronRight, Flame, Search, Sparkles, Timer, TrendingUp, Bell, Clock, Heart, Cake, Lightbulb, X, Play, Plus } from 'lucide-react'
import { useStore, useH24 } from '../lib/store'
import { dayKey, fmt, greeting, nextBirthday, smartSort, timeLabel, today } from '../lib/data'
import { quoteOfDay } from '../lib/quotes'
import { suggestNext } from '../lib/suggest'
import { fmtMinutes, streak, weekStats } from '../lib/stats'
import { Avatar } from '../components/Avatar'
import { useStableOrder } from '../lib/hooks'
import { ease } from '../lib/motion'
import { Screen } from '../components/chrome'
import { TaskCard } from '../components/TaskCard'
import { Button, EmptyState, IconButton, Pressable, ProgressRing, SectionHeader, cx } from '../components/ui'
import { LogoMark } from '../components/Logo'
import type { Task } from '../lib/types'

function relTime(t: Task) {
  if (t.due === 1) return 'Tomorrow'
  if (!t.time) return ''
  const [h, m] = t.time.split(':').map(Number)
  const now = new Date()
  const diff = h * 60 + m - (now.getHours() * 60 + now.getMinutes())
  if (diff <= 0) return 'Earlier'
  if (diff < 60) return `in ${diff} min`
  return `in ${Math.floor(diff / 60)}h${diff % 60 ? ` ${diff % 60}m` : ''}`
}

const fadeUp = (i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease, delay: 0.03 * i } })

export function TodayScreen() {
  const { state, dispatch } = useStore()
  const h24 = useH24()
  const todays = state.tasks.filter((t) => t.due === 0)
  const overdue = state.tasks.filter((t) => !t.done && t.due !== null && t.due < 0)
  const done = todays.filter((t) => t.done).length
  const total = todays.length
  const remaining = total - done
  const pct = total ? done / total : 0
  const allDone = total > 0 && remaining === 0 && overdue.length === 0

  const listed = [...state.tasks.filter((t) => t.due !== null && t.due < 0 && !t.done), ...todays].sort(smartSort)
  const order = useStableOrder(listed.map((t) => t.id))
  const byId = new Map(listed.map((t) => [t.id, t]))

  const firstUse = state.tasks.length === 0
  const hasActivity = Object.values(state.history.done).some((v) => v > 0) || Object.values(state.history.focus).some((v) => v > 0)
  const bdToday = state.settings.birthdayReminders ? state.birthdays.map((b) => ({ b, n: nextBirthday(b) })).filter((x) => x.n.inDays === 0) : []

  const upNext = state.tasks
    .filter((t) => !t.done && t.time && (t.due === 0 || t.due === 1))
    .sort((a, b) => (a.due! - b.due!) * 10000 + a.time!.localeCompare(b.time!))
    .slice(0, 4)

  const header = (
    <div className="px-5 pb-6">
      <motion.div {...fadeUp(0)} className="text-[13px] font-semibold text-ink-3">
        {fmt(today(), { weekday: 'long', month: 'long', day: 'numeric' })}
      </motion.div>
      <motion.h1 {...fadeUp(1)} className="mt-1 text-[30px] font-bold leading-[1.15] tracking-[-0.03em] text-ink">
        {state.profile.name.trim() ? `${greeting()}, ${state.profile.name.trim().split(' ')[0]}` : greeting()}
      </motion.h1>
      <motion.p {...fadeUp(2)} className="mt-1.5 text-[15px] text-ink-2">
        {allDone ? 'Everything’s done. Enjoy your day.' : total === 0 && overdue.length === 0 ? (firstUse ? 'Let’s make today count.' : 'Nothing planned for today.') : `${remaining + overdue.length} ${remaining + overdue.length === 1 ? 'task' : 'tasks'} left today`}
      </motion.p>
    </div>
  )

  return (
    <Screen
      title="Today"
      header={header}
      actions={
        <>
          <IconButton icon={Search} label="Search" onClick={() => dispatch({ type: 'push', route: { name: 'search' } })} />
          <Pressable aria-label="Profile" onClick={() => dispatch({ type: 'push', route: { name: 'profile' } })} className="rounded-full shadow-[0_0_0_1px_var(--glass-edge)]">
            <Avatar avatar={state.profile.avatar} size={40} />
          </Pressable>
        </>
      }
    >
      <div className="space-y-7 px-4">
        {state.settings.dailyQuote && <DailyQuote />}
        {/* Progress — or a welcoming first step when there is nothing yet */}
        {total === 0 && overdue.length === 0 ? (
          <motion.section {...fadeUp(3)} className="surface overflow-hidden rounded-[24px] p-5">
            <div className="flex items-start gap-4">
              <LogoMark size={48} />
              <div className="min-w-0 flex-1">
                <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink">{firstUse ? 'Your day is a blank page' : 'A clear day'}</h2>
                <p className="mt-1 text-[14px] leading-snug text-ink-3">{firstUse ? 'Add your first task — TODO will help you plan it, focus on it and follow through.' : 'Nothing is planned for today. Add something meaningful or enjoy the space.'}</p>
              </div>
            </div>
            <Button size="md" icon={Plus} className="mt-4 w-full" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'create', due: 0 } } })}>
              {firstUse ? 'Add Your First Task' : 'Add a Task'}
            </Button>
          </motion.section>
        ) : (
        <motion.section {...fadeUp(3)} className="surface flex items-center gap-5 rounded-[22px] p-5">
          <ProgressRing value={pct} size={92} stroke={9}>
            <div className="tnum text-center text-[22px] font-bold tracking-[-0.03em] text-ink">
              {Math.round(pct * 100)}
              <span className="text-[13px] font-semibold text-ink-3">%</span>
            </div>
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-ink-3">Daily progress</div>
            <div className="tnum mt-0.5 text-[22px] font-bold tracking-[-0.025em] text-ink">
              {done} of {total} done
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] font-medium text-ink-2 [&>span]:whitespace-nowrap">
              <span className="tnum inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-accent" />
                {done} completed
              </span>
              <span className="tnum inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-ink-4" />
                {remaining} remaining
              </span>
            </div>
          </div>
        </motion.section>
        )}

        <SmartNext />

        {bdToday.length > 0 && (
          <motion.button {...fadeUp(4)} onClick={() => dispatch({ type: 'push', route: { name: 'birthdays' } })} className="surface flex w-full items-center gap-3 rounded-[18px] px-4 py-3.5 text-left">
            <Cake size={20} strokeWidth={1.8} className="shrink-0 text-accent-strong" />
            <span className="min-w-0 flex-1 text-[14.5px] text-ink">
              <b className="font-semibold">{bdToday.map((x) => x.b.name.split(' ')[0]).join(' & ')}</b>
              {bdToday.length === 1 && bdToday[0].n.turns ? ` turns ${bdToday[0].n.turns} today` : ' — birthday today'}
            </span>
            <ChevronRight size={17} strokeWidth={2} className="text-ink-4" />
          </motion.button>
        )}

        {/* Up next */}
        {upNext.length > 0 && (
          <motion.section {...fadeUp(4)}>
            <SectionHeader title="Up next" action="Calendar" onAction={() => dispatch({ type: 'push', route: { name: 'calendar' } })} />
            <div className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-2 pt-px">
              {upNext.map((t, i) => {
                const l = state.lists.find((x) => x.id === t.listId)
                const lead = i === 0
                return (
                  <motion.button
                    key={t.id}
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.12 }}
                    onClick={() => dispatch({ type: 'push', route: { name: 'task', id: t.id } })}
                    className={cx('w-[164px] shrink-0 snap-start rounded-[18px] p-4 text-left', lead ? 'bg-accent-soft shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_25%,transparent)]' : 'surface')}
                  >
                    <div className={cx('flex items-center gap-1.5 text-[12px] font-semibold', lead ? 'text-accent-ink' : 'text-ink-3')}>
                      {t.reminder ? <Bell size={13} strokeWidth={2} /> : <Clock size={13} strokeWidth={2} />}
                      {relTime(t)}
                    </div>
                    <div className="tnum mt-3 text-[20px] font-bold tracking-[-0.025em] text-ink">{timeLabel(t.time, h24)}</div>
                    <div className="mt-0.5 truncate text-[13.5px] font-medium text-ink-2">{t.title}</div>
                    <div className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-ink-3">
                      <span className="size-[7px] rounded-full" style={{ background: l?.color }} />
                      {l?.name}
                    </div>
                  </motion.button>
                )
              })}
            </div>
          </motion.section>
        )}

        {/* Tasks */}
        {listed.length > 0 && (
        <motion.section {...fadeUp(5)}>
          <SectionHeader title="Today’s tasks" count={remaining + overdue.length} action="See all" onAction={() => dispatch({ type: 'tab', tab: 'tasks' })} />
          {listed.length === 0 ? (
            <div className="surface rounded-[22px]">
              <EmptyState icon={Sparkles} title="A clear day" body="Nothing planned for today. Add a task or enjoy the space." action="Add a task" onAction={() => dispatch({ type: 'set', patch: { sheet: { type: 'create', due: 0 } } })} />
            </div>
          ) : (
            <div className="-mb-2.5">
              <AnimatePresence initial={false}>
                {order.map((id) => (
                  <TaskCard key={id} task={byId.get(id)!} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.section>
        )}

        {/* Productivity summary — appears once there is real activity */}
        {hasActivity && (
        <motion.section {...fadeUp(6)}>
          <SectionHeader title="Productivity" />
          <motion.button whileTap={{ scale: 0.985 }} transition={{ duration: 0.12 }} onClick={() => dispatch({ type: 'push', route: { name: 'analytics' } })} className="surface w-full rounded-[22px] p-5 text-left">
            <div className="grid grid-cols-3">
              {[
                { icon: Timer, label: 'Focus today', value: fmtMinutes(state.history.focus[dayKey()] ?? 0) },
                { icon: Flame, label: 'Day streak', value: String(streak(state.history)) },
                { icon: TrendingUp, label: 'Done this week', value: String(weekStats(state.history).done) },
              ].map((s, i) => (
                <div key={s.label} className={cx(i > 0 && 'border-l border-hairline pl-4')}>
                  <s.icon size={17} strokeWidth={1.9} className="text-accent-strong" />
                  <div className="tnum mt-2 text-[20px] font-bold tracking-[-0.025em] text-ink">{s.value}</div>
                  <div className="text-[12.5px] font-medium text-ink-3">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3.5 text-[14px] font-semibold text-accent-ink">
              View insights
              <ChevronRight size={17} strokeWidth={2} />
            </div>
          </motion.button>
        </motion.section>
        )}
      </div>
    </Screen>
  )
}

/** One quote per day, bundled offline. Quiet by design: no banner, no image. */
function DailyQuote() {
  const { state, dispatch } = useStore()
  const q = quoteOfDay()
  const saved = state.favQuotes.includes(q.id)
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.figure key={q.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }} className="-mt-3 flex gap-3 border-l-2 border-accent/60 py-0.5 pl-3.5 pr-1">
        <div className="min-w-0 flex-1">
          <blockquote className="text-[14.5px] leading-[1.45] text-ink-2">“{q.text}”</blockquote>
          <figcaption className="mt-1 text-[12.5px] font-medium text-ink-3">{q.author}</figcaption>
        </div>
        <motion.button whileTap={{ scale: 0.85 }} transition={{ duration: 0.12 }} onClick={() => dispatch({ type: 'toggleQuote', id: q.id })} aria-label={saved ? 'Remove from saved quotes' : 'Save quote'} aria-pressed={saved} className="grid size-9 shrink-0 place-items-center self-start rounded-full text-ink-3">
          <motion.span key={String(saved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 30 }} className={saved ? 'text-accent-strong' : ''}>
            <Heart size={18} strokeWidth={1.9} fill={saved ? 'currentColor' : 'none'} />
          </motion.span>
        </motion.button>
      </motion.figure>
    </AnimatePresence>
  )
}

/** Smart Next — best task right now, with the reason, dismissable. */
function SmartNext() {
  const { state, dispatch } = useStore()
  const ids = state.suggestDismissed.day === dayKey() ? state.suggestDismissed.ids : []
  const s = suggestNext(state.tasks, ids)
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {s && (
        <motion.section key={s.task.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }} className="surface rounded-[20px] p-4" aria-label="Suggested next task">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-accent-ink">
            <Lightbulb size={15} strokeWidth={2} />
            Suggested next
            <button onClick={() => dispatch({ type: 'dismissSuggestion', id: s.task.id })} aria-label="Dismiss suggestion" className="-mr-1.5 ml-auto grid size-8 place-items-center rounded-full text-ink-3">
              <X size={16} strokeWidth={2} />
            </button>
          </div>
          <button onClick={() => dispatch({ type: 'push', route: { name: 'task', id: s.task.id } })} className="-mt-1 block w-full text-left">
            <div className="text-[16.5px] font-semibold tracking-[-0.015em] text-ink">{s.task.title}</div>
            <div className="mt-0.5 text-[13px] text-ink-3">{s.reason}</div>
          </button>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                dispatch({ type: 'focus', patch: { taskId: s.task.id } })
                dispatch({ type: 'tab', tab: 'focus' })
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-[13px] font-semibold text-accent-ink"
            >
              <Play size={12} strokeWidth={0} fill="currentColor" /> Focus
            </button>
            <button onClick={() => dispatch({ type: 'toggleTask', id: s.task.id })} className="h-8 rounded-full bg-hairline px-3 text-[13px] font-semibold text-ink-2">
              Mark done
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
