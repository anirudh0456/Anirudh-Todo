import { motion, AnimatePresence } from 'motion/react'
import { Cake, CheckCircle2, ChevronRight, Flame, Heart, Pencil, Plus, Timer, TrendingUp } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmt, nextBirthday } from '../lib/data'
import { QUOTES } from '../lib/quotes'
import { fmtMinutes, streak, totalDone, totalFocus, weekStats } from '../lib/stats'
import { spring, ease } from '../lib/motion'
import { Screen } from '../components/chrome'
import { AVATARS, Avatar } from '../components/Avatar'
import { Button, EmptyState, IconButton, cx } from '../components/ui'

export function ProfileScreen() {
  const { state, dispatch } = useStore()
  const p = state.profile
  const wk = weekStats(state.history)
  const max = Math.max(1, ...wk.days)
  const saved = state.favQuotes.map((id) => QUOTES.find((q) => q.id === id)).filter(Boolean) as typeof QUOTES
  const stats = [
    { icon: CheckCircle2, label: 'Tasks completed', value: String(totalDone(state.history)) },
    { icon: Flame, label: 'Day streak', value: String(streak(state.history)) },
    { icon: Timer, label: 'Focus time', value: fmtMinutes(totalFocus(state.history)) },
    { icon: TrendingUp, label: 'This week', value: `${wk.done}`, sub: wk.trend ? `${wk.trend > 0 ? '+' : ''}${wk.trend}%` : undefined },
  ]

  return (
    <Screen
      back
      title={p.name || 'Profile'}
      header={
        <div className="flex flex-col items-center px-5 pb-6 text-center">
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, ease }}>
            <Avatar avatar={p.avatar} size={96} />
          </motion.div>
          {p.name ? (
            <h1 className="mt-3.5 text-[26px] font-bold tracking-[-0.03em] text-ink">{p.name}</h1>
          ) : (
            <button onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'edit-profile' } } })} className="mt-3.5 text-[22px] font-semibold tracking-[-0.02em] text-ink-3">
              Add your name
            </button>
          )}
          <p className="mt-0.5 text-[13.5px] text-ink-3">Member since {fmt(new Date(p.joined), { month: 'long', year: 'numeric' })}</p>
          <Button size="sm" variant="soft" icon={Pencil} className="mt-4" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'edit-profile' } } })}>
            Edit Profile
          </Button>
        </div>
      }
    >
      <div className="space-y-6 px-4">
        <div className="grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="surface rounded-[18px] p-4">
              <s.icon size={19} strokeWidth={1.8} className="text-accent-strong" />
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="tnum text-[22px] font-bold tracking-[-0.03em] text-ink">{s.value}</span>
                {s.sub && <span className="text-[12.5px] font-semibold text-accent-ink">{s.sub}</span>}
              </div>
              <div className="text-[12.5px] font-medium text-ink-3">{s.label}</div>
            </div>
          ))}
        </div>

        <section className="surface rounded-[20px] p-5">
          <div className="flex items-baseline justify-between">
            <span className="text-[15px] font-semibold text-ink">Last 7 days</span>
            <span className="tnum text-[13px] text-ink-3">{wk.avg.toFixed(1)} per day</span>
          </div>
          <div className="mt-4 flex h-[84px] items-end gap-2">
            {wk.days.map((v, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <motion.span className={cx('w-full rounded-[6px]', i === 6 ? 'bg-accent' : 'bg-accent-soft')} initial={{ height: 0 }} animate={{ height: `${Math.max(4, (v / max) * 70)}%` }} transition={{ ...spring.gentle, delay: i * 0.03 }} />
                <span className="text-[11px] font-semibold text-ink-3">{wk.labels[i]}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-2 px-4 text-[13px] font-semibold text-ink-3">Saved quotes</div>
          {saved.length === 0 ? (
            <div className="surface rounded-[18px] px-5 py-6 text-center text-[14px] leading-relaxed text-ink-3">Tap the heart on Today’s quote to keep it here.</div>
          ) : (
            <div className="surface overflow-hidden rounded-[18px]">
              <AnimatePresence initial={false}>
                {saved.map((q) => (
                  <motion.div key={q.id} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden border-b border-hairline last:border-0">
                    <div className="flex gap-3 px-4 py-3.5">
                      <div className="flex-1">
                        <p className="text-[14.5px] leading-snug text-ink">“{q.text}”</p>
                        <p className="mt-1 text-[12.5px] text-ink-3">— {q.author}</p>
                      </div>
                      <button onClick={() => dispatch({ type: 'toggleQuote', id: q.id })} aria-label="Remove from saved" className="self-start pt-0.5 text-accent-strong">
                        <Heart size={18} strokeWidth={1.9} fill="currentColor" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        <section className="surface overflow-hidden rounded-[18px]">
          <button onClick={() => dispatch({ type: 'push', route: { name: 'birthdays' } })} className="flex min-h-[52px] w-full items-center gap-3.5 px-4 text-left active:bg-hairline">
            <Cake size={20} strokeWidth={1.75} className="text-ink-2" />
            <span className="flex-1 text-[15.5px] text-ink">Birthdays</span>
            <span className="text-[14px] text-ink-3">{state.birthdays.length}</span>
            <ChevronRight size={17} strokeWidth={2} className="text-ink-4" />
          </button>
        </section>
      </div>
    </Screen>
  )
}

/** Person initials on a gradient chosen from the avatar palette */
export function PersonBadge({ name, size = 40 }: { name: string; size?: number }) {
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0)
  const a = AVATARS[h % AVATARS.length]
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
  return (
    <span className="grid shrink-0 place-items-center rounded-full font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(150deg, ${a.from}, ${a.to})` }}>
      {initials || '?'}
    </span>
  )
}

export function BirthdaysScreen() {
  const { state, dispatch } = useStore()
  const list = state.birthdays.map((b) => ({ b, n: nextBirthday(b) })).sort((x, y) => x.n.inDays - y.n.inDays)
  const add = () => dispatch({ type: 'set', patch: { sheet: { type: 'birthday' } } })
  return (
    <Screen back title="Birthdays" eyebrow={`${state.birthdays.length} people`} actions={<IconButton icon={Plus} label="Add birthday" onClick={add} />}>
      <div className="space-y-4 px-4">
        {!state.settings.birthdayReminders && (
          <div className="flex items-center gap-3 rounded-[14px] bg-accent-soft px-4 py-3 text-[14px] text-ink-2">
            <span className="flex-1">Birthday notifications are off.</span>
            <button onClick={() => dispatch({ type: 'settings', patch: { birthdayReminders: true } })} className="font-semibold text-accent-ink">
              Turn On
            </button>
          </div>
        )}
        {list.length === 0 ? (
          <div className="surface rounded-[22px]">
            <EmptyState icon={Cake} title="No birthdays yet" body="Add the people you care about and TODO will remind you — privately, on this device." action="Add Birthday" onAction={add} />
          </div>
        ) : (
          <div className="surface overflow-hidden rounded-[18px]">
            {list.map(({ b, n }, i) => (
              <motion.button
                key={b.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, delay: i * 0.02 }}
                onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'birthday', id: b.id } } })}
                className="flex w-full items-center gap-3 pl-4 text-left active:bg-hairline"
              >
                <PersonBadge name={b.name} />
                <div className={cx('flex min-h-[62px] flex-1 items-center gap-3 py-2.5 pr-4', i < list.length - 1 && 'border-b border-hairline')}>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15.5px] font-medium text-ink">{b.name}</div>
                    <div className="text-[12.5px] text-ink-3">
                      {fmt(n.date, { month: 'long', day: 'numeric' })}
                      {n.turns ? ` · turns ${n.turns}` : ''}
                    </div>
                  </div>
                  <span className={cx('text-[13.5px] font-semibold', n.inDays === 0 ? 'rounded-full bg-accent px-2.5 py-1 text-on-accent' : n.inDays <= 7 ? 'text-accent-ink' : 'text-ink-3')}>
                    {n.inDays === 0 ? 'Today' : n.inDays === 1 ? 'Tomorrow' : `${n.inDays} days`}
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </Screen>
  )
}
