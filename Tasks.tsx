import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ChevronRight, Plus, Search, SearchX, SlidersHorizontal, CircleAlert, Flag, Bell, CircleCheck, Clock3, X, Inbox, ListPlus } from 'lucide-react'
import { useStore } from '../lib/store'
import { PRIORITY_META, smartSort } from '../lib/data'
import { Screen } from '../components/chrome'
import { TaskCard } from '../components/TaskCard'
import { Chip, EmptyState, IconButton, LIST_ICONS, ProgressBar, cx } from '../components/ui'
import type { Task } from '../lib/types'

function Group({ title, tasks, tone, delay = 0 }: { title: string; tasks: Task[]; tone?: 'danger'; delay?: number }) {
  if (!tasks.length) return null
  return (
    <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay }}>
      <div className="mb-2.5 flex items-baseline gap-2 px-1">
        <h2 className={cx('text-[17px] font-bold tracking-[-0.02em]', tone === 'danger' ? 'text-danger' : 'text-ink')}>{title}</h2>
        <span className="tnum text-[14px] font-semibold text-ink-3">{tasks.length}</span>
      </div>
      <div className="-mb-2.5">
        <AnimatePresence initial={false}>
          {tasks.map((t) => (
            <TaskCard key={t.id} task={t} showDate />
          ))}
        </AnimatePresence>
      </div>
    </motion.section>
  )
}

export function TasksScreen() {
  const { state, dispatch } = useStore()
  const [filter, setFilter] = useState<string>('all')
  const scoped = state.tasks.filter((t) => filter === 'all' || t.listId === filter)
  const pending = scoped.filter((t) => !t.done)
  const done = scoped.filter((t) => t.done)

  const sections: { title: string; tasks: Task[]; tone?: 'danger' }[] = useMemo(() => {
    const p = [...pending].sort(smartSort)
    switch (state.sort) {
      case 'priority':
        return (['high', 'medium', 'low', 'none'] as const).map((k) => ({ title: `${PRIORITY_META[k].label} priority`, tasks: p.filter((t) => t.priority === k) }))
      case 'list':
        return state.lists.map((l) => ({ title: l.name, tasks: p.filter((t) => t.listId === l.id) }))
      case 'due':
        return [{ title: 'By due date', tasks: [...p].sort((a, b) => (a.due ?? 999) - (b.due ?? 999) || (a.time ?? '99').localeCompare(b.time ?? '99')) }]
      default:
        return [
          { title: 'Overdue', tasks: p.filter((t) => t.due !== null && t.due < 0), tone: 'danger' as const },
          { title: 'Today', tasks: p.filter((t) => t.due === 0) },
          { title: 'Upcoming', tasks: p.filter((t) => t.due !== null && t.due > 0) },
          { title: 'Someday', tasks: p.filter((t) => t.due === null) },
        ]
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.tasks, state.sort, filter, state.lists])

  return (
    <Screen title="Tasks" eyebrow={`${pending.length} open · ${done.length} done`} actions={<IconButton icon={SlidersHorizontal} label="Sort and filter" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'filter' } } })} />}>
      <div className="px-4">
        <motion.button whileTap={{ scale: 0.985 }} transition={{ duration: 0.12 }} onClick={() => dispatch({ type: 'push', route: { name: 'search' } })} className="flex h-11 w-full items-center gap-2.5 rounded-[12px] bg-hairline px-3.5 text-left">
          <Search size={18} strokeWidth={2} className="text-ink-3" />
          <span className="flex-1 text-[15px] text-ink-3">Search tasks, notes, lists</span>
        </motion.button>

        <motion.button whileTap={{ scale: 0.985 }} transition={{ duration: 0.12 }} onClick={() => dispatch({ type: 'push', route: { name: 'lists' } })} className="surface mt-3 flex w-full items-center gap-3 rounded-[18px] p-3 pr-4 text-left">
          <div className="flex -space-x-2">
            {state.lists.slice(0, 4).map((l) => {
              const I = LIST_ICONS[l.icon]
              return (
                <span key={l.id} className="grid size-8 place-items-center rounded-full text-white ring-2 ring-[var(--surface)]" style={{ background: l.color }}>
                  <I size={14} strokeWidth={2.2} />
                </span>
              )
            })}
          </div>
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-ink">My Lists</div>
            <div className="text-[12.5px] text-ink-3">{state.lists.length} lists · organise by area</div>
          </div>
          <ChevronRight size={18} strokeWidth={2} className="text-ink-4" />
        </motion.button>

        <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip group="tasks-filter" selected={filter === 'all'} onClick={() => setFilter('all')}>
            All
          </Chip>
          {state.lists.map((l) => (
            <Chip group="tasks-filter" key={l.id} color={l.color} selected={filter === l.id} onClick={() => setFilter(l.id)}>
              {l.name}
            </Chip>
          ))}
        </div>

        <div className="mt-6 space-y-7">
          {pending.length === 0 && (
            <div className="surface rounded-[22px]">
              <EmptyState icon={Inbox} title="All caught up" body="No open tasks here. Capture the next thing on your mind." action="New task" onAction={() => dispatch({ type: 'set', patch: { sheet: { type: 'create', listId: filter === 'all' ? undefined : filter } } })} />
            </div>
          )}
          {sections.map((s, i) => (
            <Group key={s.title} title={s.title} tasks={s.tasks} tone={s.tone} delay={i * 0.03} />
          ))}
          {state.showCompleted && <Group title="Completed" tasks={done} delay={0.12} />}
        </div>
      </div>
    </Screen>
  )
}

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-accent-soft px-0.5 text-accent-ink">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  )
}

type Smart = 'overdue' | 'high' | 'reminder' | 'done'
export function SearchScreen({ initialQuery = '' }: { initialQuery?: string }) {
  const { state, dispatch } = useStore()
  const [q, setQ] = useState(initialQuery)
  const [smart, setSmart] = useState<Smart | null>(null)
  const recents = ['roadmap', 'birthday', 'run', 'taxes']
  const smarts: { id: Smart; label: string; icon: typeof Flag; color: string; test: (t: Task) => boolean }[] = [
    { id: 'overdue', label: 'Overdue', icon: CircleAlert, color: 'var(--danger)', test: (t) => !t.done && t.due !== null && t.due < 0 },
    { id: 'high', label: 'High priority', icon: Flag, color: 'var(--p-high)', test: (t) => !t.done && t.priority === 'high' },
    { id: 'reminder', label: 'Reminders', icon: Bell, color: 'var(--p-low)', test: (t) => !t.done && !!t.reminder },
    { id: 'done', label: 'Completed', icon: CircleCheck, color: 'var(--accent)', test: (t) => t.done },
  ]
  const active = smarts.find((s) => s.id === smart)
  const query = q.trim().toLowerCase()
  const results = state.tasks.filter((t) => (active ? active.test(t) : true) && (!query || t.title.toLowerCase().includes(query) || t.notes?.toLowerCase().includes(query) || state.lists.find((l) => l.id === t.listId)?.name.toLowerCase().includes(query))).sort(smartSort)
  const idle = !query && !active

  return (
    <Screen
      back
      title="Search"
      header={
        <div className="px-4 pb-4">
          <div className="flex h-11 items-center gap-2.5 rounded-[12px] bg-hairline px-3.5">
            <Search size={18} strokeWidth={2} className="text-ink-3" />
            <input autoFocus={!state.isStatic} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks, notes, lists" className="flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-3" />
            {q && (
              <button onClick={() => setQ('')} className="grid size-[18px] place-items-center rounded-full bg-ink-3 text-surface" aria-label="Clear search">
                <X size={11} strokeWidth={3} />
              </button>
            )}
          </div>
          {active && (
            <div className="mt-3 flex">
              <Chip selected onClick={() => setSmart(null)} icon={X}>
                {active.label}
              </Chip>
            </div>
          )}
        </div>
      }
    >
      <div className="px-4">
        <AnimatePresence mode="wait">
          {idle ? (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="mb-2.5 px-1 text-[13px] font-semibold text-ink-3">Recent</div>
              <div className="flex flex-wrap gap-2">
                {recents.map((r) => (
                  <Chip key={r} icon={Clock3} onClick={() => setQ(r)}>
                    {r}
                  </Chip>
                ))}
              </div>
              <div className="mb-2.5 mt-7 px-1 text-[13px] font-semibold text-ink-3">Smart filters</div>
              <div className="grid grid-cols-2 gap-2.5">
                {smarts.map((s, i) => (
                  <motion.button key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: i * 0.03 }} whileTap={{ scale: 0.97 }} onClick={() => setSmart(s.id)} className="surface rounded-[18px] p-4 text-left">
                    <div className="flex items-center justify-between">
                      <s.icon size={20} strokeWidth={1.9} style={{ color: s.color }} />
                      <span className="tnum text-[22px] font-bold tracking-[-0.03em] text-ink">{state.tasks.filter(s.test).length}</span>
                    </div>
                    <div className="mt-3 text-[14px] font-semibold text-ink-2">{s.label}</div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : results.length === 0 ? (
            <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="surface rounded-[22px]">
              <EmptyState icon={SearchX} title="No matches" body={`We couldn’t find anything for “${q}”. Try a different word or check your spelling.`} />
            </motion.div>
          ) : (
            <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="mb-2.5 px-1 text-[13px] font-semibold text-ink-3">
                {results.length} {results.length === 1 ? 'result' : 'results'}
              </div>
              {query ? (
                <div className="surface overflow-hidden rounded-[18px]">
                  {results.map((t, i) => {
                    const l = state.lists.find((x) => x.id === t.listId)
                    return (
                      <button key={t.id} onClick={() => dispatch({ type: 'push', route: { name: 'task', id: t.id } })} className={cx('flex w-full items-center gap-3 px-4 py-3 text-left', i && 'border-t border-hairline')}>
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: l?.color }} />
                        <div className="min-w-0 flex-1">
                          <div className={cx('truncate text-[15px] font-semibold', t.done ? 'text-ink-3 line-through' : 'text-ink')}>
                            <Highlight text={t.title} q={q.trim()} />
                          </div>
                          <div className="text-[12.5px] text-ink-3">{l?.name}</div>
                        </div>
                        <ChevronRight size={16} strokeWidth={2} className="text-ink-4" />
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="-mb-2.5">
                  {results.map((t) => (
                    <TaskCard key={t.id} task={t} showDate />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Screen>
  )
}

export function ListsScreen() {
  const { state, dispatch } = useStore()
  return (
    <Screen back title="Lists" eyebrow={`${state.lists.length} lists`} actions={<IconButton icon={Plus} label="New list" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'new-list' } } })} />}>
      <div className="grid grid-cols-2 gap-3 px-4">
        {state.lists.map((l, i) => {
          const ts = state.tasks.filter((t) => t.listId === l.id)
          const d = ts.filter((t) => t.done).length
          const I = LIST_ICONS[l.icon]
          return (
            <motion.button
              key={l.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, delay: i * 0.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => dispatch({ type: 'push', route: { name: 'list', id: l.id } })}
              className="surface rounded-[20px] p-4 text-left"
            >
              <div className="flex items-start justify-between">
                <span className="grid size-9 place-items-center rounded-full text-white" style={{ background: l.color }}>
                  <I size={17} strokeWidth={2} />
                </span>
                <span className="tnum text-[22px] font-bold tracking-[-0.03em] text-ink">{ts.length - d}</span>
              </div>
              <div className="mt-5 text-[15.5px] font-semibold tracking-[-0.01em] text-ink">{l.name}</div>
              <div className="tnum text-[12.5px] font-medium text-ink-3">{d} completed</div>
              <div className="mt-3">
                <ProgressBar value={ts.length ? d / ts.length : 0} height={5} />
              </div>
            </motion.button>
          )
        })}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25, delay: state.lists.length * 0.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'new-list' } } })}
          className="flex min-h-[156px] flex-col items-center justify-center gap-2 rounded-[20px] border-[1.5px] border-dashed border-hairline-2 text-ink-3"
        >
          <ListPlus size={24} strokeWidth={1.75} />
          <span className="text-[14px] font-semibold">New list</span>
        </motion.button>
      </div>
    </Screen>
  )
}

export function ListDetailScreen({ id }: { id: string }) {
  const { state, dispatch } = useStore()
  const l = state.lists.find((x) => x.id === id)
  if (!l) return null
  const ts = state.tasks.filter((t) => t.listId === id).sort(smartSort)
  const d = ts.filter((t) => t.done).length
  const I = LIST_ICONS[l.icon]
  return (
    <Screen
      back
      title={l.name}
      actions={<IconButton icon={Plus} label="Add task" onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'create', listId: id } } })} />}
      header={
        <div className="flex items-center gap-4 px-5 pb-6">
          <span className="grid size-14 place-items-center rounded-full text-white" style={{ background: l.color }}>
            <I size={24} strokeWidth={1.9} />
          </span>
          <div className="flex-1">
            <h1 className="text-[30px] font-bold leading-tight tracking-[-0.03em] text-ink">{l.name}</h1>
            <div className="mt-1.5 flex items-center gap-3">
              <ProgressBar value={ts.length ? d / ts.length : 0} className="flex-1" />
              <span className="tnum text-[12.5px] font-semibold text-ink-3">
                {d}/{ts.length}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div className="px-4">
        {ts.length === 0 ? (
          <div className="surface rounded-[22px]">
            <EmptyState icon={Inbox} title="This list is empty" body={`Add your first ${l.name.toLowerCase()} task and it will appear here.`} action="Add task" onAction={() => dispatch({ type: 'set', patch: { sheet: { type: 'create', listId: id } } })} />
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {ts.map((t) => (
              <TaskCard key={t.id} task={t} showDate />
            ))}
          </AnimatePresence>
        )}
      </div>
    </Screen>
  )
}
