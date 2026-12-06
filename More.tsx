import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Bell,
  BellRing,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Code,
  ExternalLink,
  Flame,
  FolderKanban,
  Heart,
  Inbox,
  LayoutGrid,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  Vibrate,
  WifiOff,
  CircleCheck,
  Zap,
  ChartColumn,
  TriangleAlert,
  Layers,
  Search,
  Accessibility,
  Scale,
  TrendingDown,
  CalendarCheck,
  Cake,
  Moon,
  Quote,
  Smartphone,
  BellOff,
  Sunrise,
  Mail,
  Cloud,
  CloudOff,
  KeyRound,
  LogOut,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { bestWeekday, fmtMinutes, focusSeries, heat, monthStats, mostPostponed, totalDone, weekStats } from '../lib/stats'
import { notifyPermission, requestNotify, type NotifyPermission } from '../lib/notify'
import { Avatar } from '../components/Avatar'
import { useAuth, sendReset, friendly } from '../lib/auth'
import { useCloud, type SyncStatus } from '../lib/cloud'
import { spring } from '../lib/motion'
import { Screen } from '../components/chrome'
import { TaskSkeleton } from '../components/TaskCard'
import { Chip, EmptyState, Segmented, Select, Toggle, cx } from '../components/ui'
import { LogoMark, Wordmark } from '../components/Logo'
import type { ThemeMode } from '../lib/types'

export const APP_VERSION = '1.1.0'

/* ---------------------------------------------------------------- Analytics */
/* Every number below is derived from the local activity log (history) and tasks. */

function Heatmap({ values }: { values: number[] }) {
  const max = Math.max(1, ...values)
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-[4px]">
      {values.map((v, i) => {
        const l = v === 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4))
        return <span key={i} title={`${v} done`} className="aspect-square rounded-[3px]" style={{ background: l === 0 ? 'var(--hairline-2)' : `color-mix(in srgb, var(--accent) ${[0, 25, 50, 75, 100][l]}%, transparent)` }} />
      })}
    </div>
  )
}

function Donut() {
  const { state } = useStore()
  const data = state.lists.map((l) => ({ ...l, v: state.tasks.filter((t) => t.listId === l.id).length })).filter((d) => d.v)
  const total = data.reduce((a, d) => a + d.v, 0) || 1
  let acc = 0
  const R = 52
  return (
    <div className="flex items-center gap-6">
      <div className="relative size-[116px] shrink-0">
        <svg viewBox="0 0 132 132" className="-rotate-90">
          <circle cx="66" cy="66" r={R} fill="none" stroke="var(--hairline-2)" strokeWidth="14" />
          {data.map((d, i) => {
            const frac = d.v / total
            const start = acc
            acc += frac
            return (
              <motion.circle key={d.id} cx="66" cy="66" r={R} fill="none" stroke={d.color} strokeWidth="14" pathLength={1} initial={{ strokeDasharray: `0 1`, strokeDashoffset: -start }} animate={{ strokeDasharray: `${Math.max(0, frac - 0.012)} 1`, strokeDashoffset: -start }} transition={{ ...spring.gentle, delay: 0.1 + i * 0.05 }} />
            )
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="tnum text-[20px] font-bold tracking-[-0.03em] text-ink">{total}</div>
            <div className="text-[11.5px] font-medium text-ink-3">tasks</div>
          </div>
        </div>
      </div>
      <div className="flex-1 space-y-2">
        {data.map((d) => (
          <div key={d.id} className="flex items-center gap-2 text-[13.5px]">
            <span className="size-2 rounded-full" style={{ background: d.color }} />
            <span className="flex-1 font-medium text-ink-2">{d.name}</span>
            <span className="tnum font-semibold text-ink">{Math.round((d.v / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Trend({ v }: { v: number }) {
  if (!v) return <span className="text-[13px] font-medium text-ink-3">same as last week</span>
  const up = v > 0
  return (
    <span className={cx('inline-flex items-center gap-1 text-[13px] font-semibold', up ? 'text-accent-ink' : 'text-ink-3')}>
      {up ? <TrendingUp size={14} strokeWidth={2.2} /> : <TrendingDown size={14} strokeWidth={2.2} />}
      {Math.abs(v)}% vs last week
    </span>
  )
}

export function AnalyticsScreen() {
  const { state, dispatch } = useStore()
  const [range, setRange] = useState<'week' | 'month'>('week')
  const [selBar, setSelBar] = useState<number | null>(null)
  const h = state.history
  const wk = useMemo(() => weekStats(h), [h])
  const mo = useMemo(() => monthStats(h), [h])
  const best = useMemo(() => bestWeekday(h), [h])
  const fs = useMemo(() => focusSeries(h, 14), [h])
  const postponed = mostPostponed(state.tasks)
  const hasData = totalDone(h) > 0 || Object.values(h.focus).some((v) => v > 0)
  const data = range === 'week' ? wk.days : mo.weeks
  const labels = range === 'week' ? wk.labels : ['3 wk ago', '2 wk ago', 'Last wk', 'This wk']
  const max = Math.max(1, ...data)
  const sel = selBar ?? data.length - 1
  const fMax = Math.max(1, ...fs)
  const lastF = fs.slice(7).reduce((a, b) => a + b, 0)
  const prevF = fs.slice(0, 7).reduce((a, b) => a + b, 0)

  return (
    <Screen back title="Insights">
      <div className="space-y-4 px-4">
        <Segmented
          value={range}
          onChange={(v) => {
            setRange(v)
            setSelBar(null)
          }}
          options={[
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
          ]}
        />

        {!hasData ? (
          <div className="surface rounded-[22px]">
            <EmptyState icon={ChartColumn} title="Insights appear as you go" body="Complete tasks and finish focus sessions — your trends, best days and habits will show up here." />
          </div>
        ) : (
        <>
        <motion.div key={range} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="space-y-4">
          <div className="surface rounded-[22px] p-5">
            <div className="text-[13px] font-semibold text-ink-3">{range === 'week' ? 'Completed in the last 7 days' : 'Completed in the last 4 weeks'}</div>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="tnum text-[38px] font-bold leading-none tracking-[-0.04em] text-ink">{range === 'week' ? wk.done : mo.done}</span>
              {range === 'week' && <Trend v={wk.trend} />}
            </div>
            <div className="mt-6 flex h-[140px] items-end gap-2.5">
              {data.map((v, i) => {
                const active = i === sel
                return (
                  <button key={i} onClick={() => setSelBar(i)} className="flex h-full flex-1 flex-col items-center justify-end gap-2" aria-label={`${labels[i]}: ${v} completed`}>
                    <span className={cx('tnum text-[11.5px] font-semibold transition-opacity duration-200', active ? 'text-ink opacity-100' : 'opacity-0')}>{v}</span>
                    <motion.span className={cx('w-full rounded-[8px] transition-colors duration-200', active ? 'bg-accent' : 'bg-accent-soft')} initial={{ height: 0 }} animate={{ height: `${Math.max(3, (v / max) * 72)}%` }} transition={{ ...spring.gentle, delay: i * 0.03 }} />
                    <span className={cx('whitespace-nowrap text-[11px] font-semibold', active ? 'text-ink' : 'text-ink-3')}>{labels[i]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="surface rounded-[18px] p-4">
              <CalendarCheck size={19} strokeWidth={1.8} className="text-accent-strong" />
              <div className="tnum mt-3 text-[20px] font-bold tracking-[-0.025em] text-ink">{(range === 'week' ? wk.avg : mo.avg).toFixed(1)}</div>
              <div className="text-[12.5px] font-medium text-ink-3">Average per day</div>
            </div>
            <div className="surface rounded-[18px] p-4">
              <Zap size={19} strokeWidth={1.8} className="text-accent-strong" />
              <div className="mt-3 text-[20px] font-bold tracking-[-0.025em] text-ink">{best.name}</div>
              <div className="text-[12.5px] font-medium text-ink-3">Most productive day</div>
            </div>
          </div>
        </motion.div>

        <div className="surface rounded-[22px] p-5">
          <div className="flex items-baseline justify-between">
            <span className="text-[15px] font-semibold text-ink">Focus time</span>
            <span className="tnum text-[13px] text-ink-3">{fmtMinutes(lastF)} this week</span>
          </div>
          <div className="mt-4 flex h-[56px] items-end gap-[5px]">
            {fs.map((v, i) => (
              <motion.span key={i} className={cx('flex-1 rounded-[4px]', i >= 7 ? 'bg-accent' : 'bg-accent-soft')} initial={{ height: 0 }} animate={{ height: `${Math.max(4, (v / fMax) * 100)}%` }} transition={{ ...spring.gentle, delay: i * 0.015 }} />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] font-medium text-ink-3">
            <span>Previous week</span>
            <span>This week</span>
          </div>
          <p className="mt-3 text-[13.5px] leading-snug text-ink-2">
            {(() => {
              if (prevF === 0) return lastF ? 'Your first focus week — a great start.' : 'Start a focus session to see your trend.'
              const pct = Math.round(((lastF - prevF) / prevF) * 100)
              if (Math.abs(pct) < 5) return 'About the same as last week — nice and steady.'
              return pct > 0 ? `Up ${pct}% on last week — your focus is building.` : `Down ${-pct}% on last week. One short session today keeps the habit alive.`
            })()}
          </p>
        </div>

        <div className="surface rounded-[22px] p-5">
          <div className="mb-1 text-[15px] font-semibold text-ink">Most postponed</div>
          {postponed.length === 0 ? (
            <p className="py-2 text-[13.5px] text-ink-3">Nothing keeps slipping. Nice.</p>
          ) : (
            <>
              <p className="mb-2 text-[13px] text-ink-3">Consider breaking these down or letting them go.</p>
              {postponed.map((t, i) => (
                <button key={t.id} onClick={() => dispatch({ type: 'push', route: { name: 'task', id: t.id } })} className={cx('flex w-full items-center gap-3 py-2.5 text-left', i && 'border-t border-hairline')}>
                  <span className="min-w-0 flex-1 truncate text-[14.5px] text-ink">{t.title}</span>
                  <span className="tnum shrink-0 text-[13px] font-semibold text-p-med">{t.postponed}×</span>
                  <ChevronRight size={16} strokeWidth={2} className="text-ink-4" />
                </button>
              ))}
            </>
          )}
        </div>

        <div className="surface rounded-[22px] p-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[15px] font-semibold text-ink">Consistency</span>
            <span className="text-[12.5px] font-medium text-ink-3">Last 12 weeks</span>
          </div>
          <Heatmap values={heat(h)} />
        </div>

        <div className="surface rounded-[22px] p-5">
          <div className="mb-4 text-[15px] font-semibold text-ink">By list</div>
          <Donut />
        </div>

        {best.lift > 5 && totalDone(h) >= 20 && (
          <div className="flex gap-3 rounded-[18px] bg-accent-soft p-4">
            <Sparkles size={19} strokeWidth={1.8} className="mt-0.5 shrink-0 text-accent-strong" />
            <p className="text-[14px] leading-relaxed text-ink-2">
              On <b className="font-semibold text-ink">{best.name}s</b> you complete about {best.lift}% more than average. Plan your most important work there.
            </p>
          </div>
        )}
        </>
        )}
      </div>
    </Screen>
  )
}

/* ---------------------------------------------------------------- Settings */

export function Group({ title, footer, children }: { title?: string; footer?: string; children: React.ReactNode }) {
  return (
    <section>
      {title && <div className="mb-2 px-4 text-[13px] font-semibold text-ink-3">{title}</div>}
      <div className="surface overflow-hidden rounded-[18px]">{children}</div>
      {footer && <p className="mt-2 px-4 text-[12.5px] leading-snug text-ink-3">{footer}</p>}
    </section>
  )
}

export function SRow({ icon: Icon, label, sub, children, onClick, last, danger }: { icon: typeof Bell; label: string; sub?: string; children?: React.ReactNode; onClick?: () => void; last?: boolean; danger?: boolean }) {
  const C = onClick ? 'button' : 'div'
  return (
    <C onClick={onClick} className={cx('flex min-h-[52px] w-full items-center gap-3.5 pl-4 text-left', onClick && 'active:bg-hairline')}>
      <Icon size={20} strokeWidth={1.75} className={cx('shrink-0', danger ? 'text-danger' : 'text-ink-2')} />
      <div className={cx('flex min-h-[52px] min-w-0 flex-1 items-center gap-3 py-2.5 pr-4', !last && 'border-b border-hairline')}>
        <div className="min-w-0 flex-1">
          <div className={cx('text-[15.5px]', danger ? 'font-medium text-danger' : 'text-ink')}>{label}</div>
          {sub && <div className="text-[12.5px] text-ink-3">{sub}</div>}
        </div>
        {children ?? (onClick && <ChevronRight size={17} strokeWidth={2} className="text-ink-4" />)}
      </div>
    </C>
  )
}

function ThemePreview({ mode }: { mode: 'light' | 'dark' }) {
  return (
    <div data-theme={mode} className="h-full w-full bg-bg p-2">
      <div className="mb-1.5 h-1.5 w-8 rounded-full bg-ink/70" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mb-1 flex items-center gap-1.5 rounded-[5px] bg-surface px-1.5 py-1.5 shadow-[0_0_0_0.5px_var(--hairline)]">
          <span className={cx('size-2 shrink-0 rounded-full', i === 0 ? 'bg-accent' : 'border border-ink-4')} />
          <div className="h-1 flex-1 rounded-full bg-ink/15" />
        </div>
      ))}
    </div>
  )
}

export function SettingsScreen() {
  const { state, dispatch, setThemeMode } = useStore()
  const s = state.settings
  const set = (patch: Partial<typeof s>) => dispatch({ type: 'settings', patch })
  const push = (name: 'lists' | 'analytics' | 'calendar' | 'states' | 'profile' | 'birthdays') => dispatch({ type: 'push', route: { name } as never })
  const [perm, setPerm] = useState<NotifyPermission>(notifyPermission)
  const off = !s.notifications
  const modes: { v: ThemeMode; l: string }[] = [
    { v: 'light', l: 'Light' },
    { v: 'dark', l: 'Dark' },
    { v: 'system', l: 'System' },
  ]

  return (
    <Screen title="Settings">
      <div className="space-y-7 px-4">
        <motion.button whileTap={{ scale: 0.985 }} transition={{ duration: 0.12 }} onClick={() => push('profile')} className="surface flex w-full items-center gap-3.5 rounded-[18px] p-3.5 pr-4 text-left">
          <Avatar avatar={state.profile.avatar} size={54} />
          <div className="min-w-0 flex-1">
            <div className={cx('truncate text-[17px] font-semibold tracking-[-0.015em]', state.profile.name ? 'text-ink' : 'text-ink-3')}>{state.profile.name || 'Set up your profile'}</div>
            <div className="text-[13px] text-ink-3">Profile, avatar & progress</div>
          </div>
          <ChevronRight size={17} strokeWidth={2} className="text-ink-4" />
        </motion.button>

        <AccountGroup />

        <Group title="Appearance">
          <div className="grid grid-cols-3 gap-3 p-4">
            {modes.map((m) => {
              const active = s.themeMode === m.v
              return (
                <button key={m.v} onClick={(e) => setThemeMode(m.v, { x: e.clientX, y: e.clientY })} className="flex flex-col items-center gap-2" aria-pressed={active}>
                  <span className={cx('relative block h-[92px] w-full overflow-hidden rounded-[12px] transition-shadow duration-200', active ? 'shadow-[0_0_0_2px_var(--accent)]' : 'shadow-[0_0_0_1px_var(--hairline-2)]')}>
                    {m.v === 'system' ? (
                      <span className="absolute inset-0 flex">
                        <span className="h-full w-1/2 overflow-hidden">
                          <span className="block h-full w-[200%]">
                            <ThemePreview mode="light" />
                          </span>
                        </span>
                        <span className="relative h-full w-1/2 overflow-hidden">
                          <span className="absolute right-0 block h-full w-[200%]">
                            <ThemePreview mode="dark" />
                          </span>
                        </span>
                      </span>
                    ) : (
                      <ThemePreview mode={m.v} />
                    )}
                  </span>
                  <span className={cx('text-[13.5px] font-medium', active ? 'text-ink' : 'text-ink-3')}>{m.l}</span>
                  <span className={cx('grid size-5 place-items-center rounded-full border-[1.6px] transition-colors duration-200', active ? 'border-accent bg-accent' : 'border-ink-4')}>
                    <motion.span initial={false} animate={{ scale: active ? 1 : 0 }} transition={spring.snappy} className="size-2 rounded-full bg-on-accent" />
                  </span>
                </button>
              )
            })}
          </div>
        </Group>

        <Group title="Notifications" footer={off ? 'All reminders are paused. Your tasks and birthdays are kept.' : 'Reminders fire once and are skipped for tasks you complete, delete or reschedule.'}>
          <SRow icon={off ? BellOff : Bell} label="Allow notifications">
            <Toggle on={s.notifications} onChange={(v) => set({ notifications: v })} label="Allow notifications" />
          </SRow>
          <div className={cx('transition-opacity duration-200', off && 'pointer-events-none opacity-40')}>
          <SRow icon={Smartphone} label="System notifications" sub={perm === 'granted' ? 'Allowed — shown when TODO is in the background' : perm === 'denied' ? 'Blocked in system settings — in-app alerts still work' : perm === 'unsupported' ? 'Not available here — in-app alerts still work' : 'Show alerts even when TODO is closed'}>
            {perm === 'default' ? (
              <button onClick={async () => setPerm(await requestNotify())} className="h-8 shrink-0 rounded-full bg-accent-soft px-3 text-[13px] font-semibold text-accent-ink">
                Allow
              </button>
            ) : (
              <span className={cx('shrink-0 text-[14px]', perm === 'granted' ? 'text-accent-ink' : 'text-ink-3')}>{perm === 'granted' ? 'On' : 'Off'}</span>
            )}
          </SRow>
          <SRow icon={BellRing} label="Default reminder">
            <Select
              label="Default reminder"
              value={s.reminderOffset}
              onChange={(v) => set({ reminderOffset: v })}
              options={[
                { v: 0, l: 'At time' },
                { v: 5, l: '5 min before' },
                { v: 15, l: '15 min before' },
                { v: 30, l: '30 min before' },
                { v: 60, l: '1 hour before' },
              ]}
            />
          </SRow>
          <SRow icon={Moon} label="Evening check-in" sub="Gently review unfinished tasks">
            <Toggle on={s.eodReminder} onChange={(v) => set({ eodReminder: v })} label="Evening check-in" />
          </SRow>
          {s.eodReminder && (
            <SRow icon={Clock} label="Check-in time">
              <Select label="Check-in time" value={s.eodTime} onChange={(v) => set({ eodTime: v })} options={['18:00', '19:00', '20:00', '21:00', '22:00'].map((t) => ({ v: t, l: s.timeFormat === '24h' ? t : `${+t.slice(0, 2) - 12}:00 PM` }))} />
            </SRow>
          )}
          <SRow icon={Cake} label="Birthday reminders">
            <Toggle on={s.birthdayReminders} onChange={(v) => set({ birthdayReminders: v })} label="Birthday reminders" />
          </SRow>
          <SRow icon={Sunrise} label="Daily summary" sub="A morning overview of your day" last>
            <Toggle on={s.dailySummary} onChange={(v) => set({ dailySummary: v })} label="Daily summary" />
          </SRow>
          </div>
        </Group>

        <Group title="Date & Time">
          <SRow icon={CalendarRange} label="Week starts on">
            <Select
              label="Week starts on"
              value={s.weekStart}
              onChange={(v) => set({ weekStart: v })}
              options={[
                { v: 'monday', l: 'Monday' },
                { v: 'sunday', l: 'Sunday' },
              ]}
            />
          </SRow>
          <SRow icon={Clock} label="Time format" last>
            <Select
              label="Time format"
              value={s.timeFormat}
              onChange={(v) => set({ timeFormat: v })}
              options={[
                { v: '12h', l: '12-hour' },
                { v: '24h', l: '24-hour' },
              ]}
            />
          </SRow>
        </Group>

        <Group title="General">
          <SRow icon={Quote} label="Daily quote" sub="One short line of motivation on Today">
            <Toggle on={s.dailyQuote} onChange={(v) => set({ dailyQuote: v })} label="Daily quote" />
          </SRow>
          <SRow icon={Vibrate} label="Haptic feedback">
            <Toggle on={s.haptics} onChange={(v) => set({ haptics: v })} label="Haptic feedback" />
          </SRow>
          <SRow icon={Accessibility} label="Reduce motion" sub="Minimise animations" last>
            <Toggle on={s.reduceMotion} onChange={(v) => set({ reduceMotion: v })} label="Reduce motion" />
          </SRow>
        </Group>

        <Group title="Productivity">
          <SRow icon={Target} label="Daily goal">
            <div className="flex items-center rounded-full bg-hairline">
              <button onClick={() => set({ dailyGoal: Math.max(1, s.dailyGoal - 1) })} className="grid size-8 place-items-center text-ink-2" aria-label="Decrease goal">
                <Minus size={15} strokeWidth={2.2} />
              </button>
              <span className="tnum w-6 text-center text-[15px] font-semibold text-ink">{s.dailyGoal}</span>
              <button onClick={() => set({ dailyGoal: Math.min(20, s.dailyGoal + 1) })} className="grid size-8 place-items-center text-ink-2" aria-label="Increase goal">
                <Plus size={15} strokeWidth={2.2} />
              </button>
            </div>
          </SRow>
          <div className="flex items-center gap-3.5 py-3 pl-4">
            <Timer size={20} strokeWidth={1.75} className="shrink-0 text-ink-2" />
            <div className="min-w-0 flex-1 pr-4">
              <div className="mb-2 text-[15.5px] text-ink">Focus length</div>
              <div className="flex gap-2">
                {[15, 25, 45, 60].map((m) => (
                  <Chip key={m} selected={s.focusMinutes === m} onClick={() => set({ focusMinutes: m })}>
                    {m} min
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </Group>

        <Group>
          <SRow icon={FolderKanban} label="Lists" onClick={() => push('lists')} />
          <SRow icon={Cake} label="Birthdays" onClick={() => push('birthdays')} />
          <SRow icon={ChartColumn} label="Insights" onClick={() => push('analytics')} />
          <SRow icon={CalendarDays} label="Calendar" onClick={() => push('calendar')} />
          <SRow icon={LayoutGrid} label="States & feedback" onClick={() => push('states')} last />
        </Group>

        <Group title="About" footer="TODO is free and open-source software. No accounts, no ads, no subscriptions — your tasks stay on this device.">
          <div className="flex items-center gap-3.5 border-b border-hairline px-4 py-4">
            <LogoMark size={44} />
            <div className="flex-1">
              <Wordmark className="text-[17px] text-ink" />
              <div className="text-[13px] text-ink-3">Make Every Day Count.</div>
            </div>
          </div>
          <SRow icon={Code} label="Source code" sub="Free & open source">
            <ExternalLink size={16} strokeWidth={2} className="text-ink-4" />
          </SRow>
          <SRow icon={Scale} label="License">
            <span className="text-[15px] text-ink-3">MIT</span>
          </SRow>
          <SRow icon={Heart} label="Acknowledgements" sub="Plus Jakarta Sans · Lucide icons">
            <span />
          </SRow>
          <SRow icon={Sparkles} label="Version" last>
            <span className="tnum text-[15px] text-ink-3">{APP_VERSION}</span>
          </SRow>
        </Group>

        <Group footer="Erases all tasks, lists and settings on this device.">
          <SRow icon={RotateCcw} label="Reset App Data" danger last onClick={() => dispatch({ type: 'set', patch: { dialog: { type: 'reset' } } })}>
            <span />
          </SRow>
        </Group>
      </div>
    </Screen>
  )
}

/* ---------------------------------------------------------------- States */

export function StatesScreen() {
  const { dispatch, state } = useStore()
  const [retry, setRetry] = useState<'error' | 'loading' | 'ok'>('error')
  const doRetry = () => {
    setRetry('loading')
    setTimeout(() => setRetry('ok'), 1300)
    setTimeout(() => setRetry('error'), 4000)
  }
  const firstTask = state.tasks[0]

  return (
    <Screen back title="States & Feedback">
      <div className="space-y-7 px-4">
        <section>
          <div className="mb-2 px-4 text-[13px] font-semibold text-ink-3">Loading</div>
          <div className="space-y-2.5">
            <TaskSkeleton />
            <TaskSkeleton />
          </div>
        </section>

        <section>
          <div className="mb-2 px-4 text-[13px] font-semibold text-ink-3">Empty</div>
          <div className="surface rounded-[22px]">
            <EmptyState icon={Inbox} title="Nothing here yet" body="Tasks you add to this list will show up here." action="Add a task" onAction={() => dispatch({ type: 'set', patch: { sheet: { type: 'create' } } })} />
          </div>
        </section>

        <section>
          <div className="mb-2 px-4 text-[13px] font-semibold text-ink-3">Error</div>
          <div className="mb-3 flex items-center gap-3 rounded-[14px] bg-danger-soft px-4 py-3">
            <TriangleAlert size={18} strokeWidth={1.9} className="shrink-0 text-danger" />
            <span className="flex-1 text-[14px] font-medium text-ink">Couldn’t save — storage is full</span>
            <button onClick={doRetry} className="text-[14px] font-semibold text-danger">
              Retry
            </button>
          </div>
          <div className="surface rounded-[22px]">
            <AnimatePresence mode="wait" initial={false}>
              {retry === 'error' && (
                <motion.div key="e" exit={{ opacity: 0 }}>
                  <EmptyState icon={WifiOff} tone="danger" title="Couldn’t load" body="Something went wrong reading your tasks. Your data is safe — try again." action="Try again" onAction={doRetry} />
                </motion.div>
              )}
              {retry === 'loading' && (
                <motion.div key="l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-16">
                  <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }} className="text-accent-strong">
                    <RefreshCw size={26} strokeWidth={1.9} />
                  </motion.span>
                  <span className="mt-4 text-[14px] font-medium text-ink-2">Loading…</span>
                </motion.div>
              )}
              {retry === 'ok' && (
                <motion.div key="o" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <EmptyState icon={CircleCheck} title="All good" body="Your tasks loaded successfully." />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <Group title="Dialogs">
          <SRow icon={TriangleAlert} label="Delete confirmation" onClick={() => firstTask && dispatch({ type: 'set', patch: { dialog: { type: 'delete', taskId: firstTask.id } } })} />
          <SRow icon={Sparkles} label="Clear completed" onClick={() => dispatch({ type: 'set', patch: { dialog: { type: 'clear-completed' } } })} />
          <SRow icon={CircleCheck} label="Focus session complete" onClick={() => dispatch({ type: 'set', patch: { dialog: { type: 'focus-done' } } })} last />
        </Group>

        <Group title="Reminders & daily rituals" footer="Previews deliver exactly what the scheduler sends at the real time.">
          <SRow icon={BellRing} label="Task reminder" onClick={() => { const t = state.tasks.find((x) => !x.done && x.time && x.due === 0); if (t) dispatch({ type: 'set', patch: { banner: { id: String(Date.now()), kind: 'task', title: t.title, body: `Starts at ${t.time} · in ${state.settings.reminderOffset} min`, taskId: t.id } } }) }} />
          <SRow icon={Moon} label="Evening check-in" onClick={() => dispatch({ type: 'set', patch: { banner: { id: String(Date.now()), kind: 'eod', title: 'Wrap up your day', body: `${state.tasks.filter((x) => !x.done && x.due === 0).length} tasks are still open. Move them to tomorrow or pick a date.` } } })} />
          <SRow icon={Cake} label="Birthday notification" onClick={() => { const bd = state.birthdays[0]; dispatch({ type: 'set', patch: { banner: { id: String(Date.now()), kind: 'birthday', title: bd ? `It’s ${bd.name.split(' ')[0]}’s birthday` : 'Birthday today', body: 'Send a little love today.' } } }) }} />
          <SRow icon={Sunrise} label="Daily reset" sub="Morning review of unfinished tasks" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'daily-reset' } } })} last />
        </Group>

        <Group title="Bottom sheets & search">
          <SRow icon={Plus} label="Create task" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'create' } } })} />
          <SRow icon={Layers} label="Sort & filter" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'filter' } } })} />
          <SRow icon={FolderKanban} label="New list" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'new-list' } } })} />
          <SRow icon={Search} label="Search" onClick={() => dispatch({ type: 'push', route: { name: 'search' } })} last />
        </Group>
      </div>
    </Screen>
  )
}


/* ---------------------------------------------------------------- Account */

const SYNC_LABEL: Record<SyncStatus, string> = {
  connecting: 'Connecting…',
  synced: 'Up to date',
  saving: 'Saving…',
  offline: 'Offline — changes are saved on this device',
  unavailable: 'Sync server not deployed yet — changes are saved on this device',
  error: 'Couldn’t sync — will retry automatically',
}

function ago(t: number | null) {
  if (!t) return ''
  const s = Math.round((Date.now() - t) / 1000)
  return s < 45 ? ' · just now' : s < 3600 ? ` · ${Math.round(s / 60)} min ago` : ''
}

function AccountGroup() {
  const { user } = useAuth()
  const cloud = useCloud()
  const { dispatch } = useStore()
  if (!user) return null
  const provider = (user.app_metadata?.provider as string) ?? 'email'
  const ok = cloud?.status === 'synced' || cloud?.status === 'saving'
  const SyncIcon = cloud?.status === 'saving' || cloud?.status === 'connecting' ? RefreshCw : ok ? Cloud : CloudOff
  return (
    <Group title="Account">
      <SRow icon={Mail} label={user.email ?? 'Signed in'} sub={provider === 'google' ? 'Signed in with Google' : 'Signed in with email'}>
        <span />
      </SRow>
      <SRow icon={SyncIcon} label="Sync" sub={cloud ? SYNC_LABEL[cloud.status] + (cloud.status === 'synced' ? ago(cloud.lastSynced) : '') : undefined}>
        <span className={cx('size-2 shrink-0 rounded-full', ok ? 'bg-accent' : cloud?.status === 'connecting' ? 'bg-ink-4' : 'bg-p-med')} />
      </SRow>
      {provider === 'email' && (
        <SRow
          icon={KeyRound}
          label="Change password"
          sub="We’ll email you a secure link"
          onClick={async () => {
            try {
              await sendReset(user.email!)
              dispatch({ type: 'set', patch: { toast: { id: String(Date.now()), message: 'Reset link sent to your email', icon: 'check' } } })
            } catch (e) {
              dispatch({ type: 'set', patch: { toast: { id: String(Date.now()), message: friendly(e), icon: 'info' } } })
            }
          }}
        />
      )}
      <SRow icon={LogOut} label="Sign Out" danger last onClick={() => dispatch({ type: 'set', patch: { dialog: { type: 'sign-out' } } })}>
        <span />
      </SRow>
    </Group>
  )
}
