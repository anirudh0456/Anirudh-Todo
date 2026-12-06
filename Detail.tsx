import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Bell, CalendarDays, CircleAlert, Clock, Flag, Folder, Plus, Timer, Trash2, CornerDownLeft, Repeat as RepeatIcon, Hourglass } from 'lucide-react'
import { useStore, useH24 } from '../lib/store'
import { dateFromOffset, dueLabel, fmt, isOverdue, PRIORITY_META, REPEAT_LABEL, timeLabel } from '../lib/data'
import { spring } from '../lib/motion'
import { Screen } from '../components/chrome'
import { Button, Checkbox, EmptyState, IconButton, ListBadge, PriorityFlag, ProgressBar, Select, Toggle, cx } from '../components/ui'
import type { Priority, Repeat } from '../lib/types'

function Row({ icon: Icon, label, children, last }: { icon: typeof Bell; label: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div className={cx('flex min-h-[54px] items-center gap-3 px-4 py-2', !last && 'border-b border-hairline')}>
      <Icon size={19} strokeWidth={1.8} className="shrink-0 text-accent-strong" />
      <span className="text-[14.5px] font-semibold text-ink">{label}</span>
      <div className="ml-auto flex items-center gap-1.5">{children}</div>
    </div>
  )
}

function Mini({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cx('h-8 rounded-full px-3 text-[12.5px] font-semibold transition-colors duration-200', active ? 'bg-accent text-on-accent' : 'bg-hairline text-ink-2')}>
      {children}
    </button>
  )
}

export function TaskDetailScreen({ id }: { id: string }) {
  const { state, dispatch } = useStore()
  const h24 = useH24()
  const t = state.tasks.find((x) => x.id === id)
  const [draft, setDraft] = useState('')
  if (!t)
    return (
      <Screen back title="Task">
        <EmptyState icon={CircleAlert} tone="danger" title="Task not found" body="It may have been deleted on another device." action="Go back" onAction={() => dispatch({ type: 'pop' })} />
      </Screen>
    )
  const list = state.lists.find((l) => l.id === t.listId)
  const up = (patch: Partial<typeof t>) => dispatch({ type: 'updateTask', id, patch })
  const subDone = t.subtasks.filter((s) => s.done).length
  const overdue = isOverdue(t)
  const addSub = () => {
    if (!draft.trim()) return
    dispatch({ type: 'addSubtask', id, title: draft.trim() })
    setDraft('')
  }

  return (
    <Screen back title={t.title} header={<div className="h-1" />} actions={<IconButton icon={Trash2} label="Delete task" className="!text-danger" onClick={() => dispatch({ type: 'set', patch: { dialog: { type: 'delete', taskId: id } } })} />} bottomPad="calc(var(--inset-bottom) + 32px)">
      <div className="space-y-4 px-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="surface rounded-[22px] p-5">
          <div className="mb-3.5 flex items-center gap-3">
            {list && <ListBadge name={list.name} color={list.color} icon={list.icon} />}
            <PriorityFlag p={t.priority} withLabel />
            {overdue && (
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-[3px] text-[11.5px] font-bold text-danger">
                <CircleAlert size={12} strokeWidth={2.4} /> Overdue
              </span>
            )}
          </div>
          <div className="flex items-start gap-3">
            <div className="pt-1">
              <Checkbox size={28} checked={t.done} onChange={() => dispatch({ type: 'toggleTask', id })} />
            </div>
            <textarea
              value={t.title}
              rows={2}
              onChange={(e) => up({ title: e.target.value })}
              className={cx('w-full resize-none bg-transparent text-[22px] font-bold leading-[1.25] tracking-[-0.025em] outline-none transition-colors', t.done ? 'text-ink-3 line-through' : 'text-ink')}
            />
          </div>
          {(t.postponed ?? 0) >= 2 && !t.done && <p className="mt-3 text-[12.5px] text-ink-3">Postponed {t.postponed} times — maybe split it into a smaller first step?</p>}
          {t.subtasks.length > 0 && (
            <div className="mt-4 flex items-center gap-3">
              <ProgressBar value={subDone / t.subtasks.length} className="flex-1" />
              <span className="tnum text-[12.5px] font-bold text-ink-2">{Math.round((subDone / t.subtasks.length) * 100)}%</span>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: 0.04 }} className="surface overflow-hidden rounded-[20px]">
          <Row icon={CalendarDays} label="Due">
            {[
              { v: 0, l: 'Today' },
              { v: 1, l: 'Tmrw' },
              { v: 7, l: '+1 wk' },
            ].map((o) => (
              <Mini key={o.v} active={t.due === o.v} onClick={() => up({ due: o.v })}>
                {o.l}
              </Mini>
            ))}
          </Row>
          <div className="-mt-1.5 border-b border-hairline pb-3 pl-[47px] pr-4 text-[12.5px] font-medium text-ink-3">
            {t.due === null ? 'No date set' : `${dueLabel(t.due)} · ${fmt(dateFromOffset(t.due), { weekday: 'short', month: 'long', day: 'numeric' })}`}
          </div>
          <Row icon={Clock} label="Time">
            <span className="tnum text-[14px] font-semibold text-ink-2">{t.time ? timeLabel(t.time, h24) : 'Any time'}</span>
          </Row>
          <Row icon={Bell} label="Reminder">
            <span className="text-[12.5px] text-ink-3">{t.reminder ? (state.settings.reminderOffset ? `${state.settings.reminderOffset} min before` : 'At time') : 'Off'}</span>
            <Toggle on={!!t.reminder} onChange={(v) => up({ reminder: v })} label="Reminder" />
          </Row>
          <Row icon={Flag} label="Priority">
            {(['high', 'medium', 'low', 'none'] as Priority[]).map((p) => (
              <button
                key={p}
                onClick={() => up({ priority: p })}
                aria-label={PRIORITY_META[p].label}
                className="relative grid size-8 place-items-center rounded-full"
              >
                <motion.span initial={false} animate={{ opacity: t.priority === p ? 1 : 0, scale: t.priority === p ? 1 : 0.7 }} transition={spring.snappy} className="absolute inset-0 rounded-full" style={{ boxShadow: `inset 0 0 0 1.5px ${PRIORITY_META[p].color}` }} />
                <span className="relative size-3 rounded-full" style={{ background: PRIORITY_META[p].color }} />
              </button>
            ))}
          </Row>
          <Row icon={Hourglass} label="Duration">
            <Select
              label="Duration"
              value={t.estimate ?? 0}
              onChange={(v) => up({ estimate: v || undefined })}
              options={[
                { v: 0, l: 'Not set' },
                { v: 15, l: '15 min' },
                { v: 30, l: '30 min' },
                { v: 60, l: '1 hour' },
                { v: 120, l: '2 hours' },
              ]}
            />
          </Row>
          <Row icon={RepeatIcon} label="Repeat">
            <Select label="Repeat" value={t.repeat ?? 'none'} onChange={(v) => up({ repeat: v })} options={(Object.keys(REPEAT_LABEL) as Repeat[]).map((r) => ({ v: r, l: REPEAT_LABEL[r] }))} />
          </Row>
          <Row icon={Folder} label="List" last>
            <Select label="List" value={t.listId} onChange={(v) => up({ listId: v })} options={state.lists.map((l) => ({ v: l.id, l: l.name }))} />
          </Row>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: 0.06 }} className="surface overflow-hidden rounded-[20px]">
          <div className="flex items-center justify-between px-4 pb-2 pt-4">
            <span className="text-[15px] font-bold tracking-[-0.01em] text-ink">Subtasks</span>
            <span className="tnum text-[12.5px] font-semibold text-ink-3">
              {subDone} of {t.subtasks.length}
            </span>
          </div>
          <AnimatePresence initial={false}>
            {t.subtasks.map((s) => (
              <motion.div key={s.id} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-2.5">
                  <Checkbox size={22} checked={s.done} onChange={() => dispatch({ type: 'toggleSubtask', id, subId: s.id })} label={`Complete ${s.title}`} />
                  <span className={cx('text-[14.5px] transition-colors', s.done ? 'text-ink-3 line-through' : 'text-ink')}>{s.title}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div className="flex items-center gap-3 border-t border-hairline px-4 py-3">
            <Plus size={20} strokeWidth={1.9} className="text-accent-strong" />
            <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSub()} placeholder="Add subtask" className="flex-1 bg-transparent text-[14.5px] text-ink outline-none placeholder:text-ink-4" />
            {draft && (
              <button onClick={addSub} className="text-accent-strong" aria-label="Add subtask">
                <CornerDownLeft size={16} />
              </button>
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: 0.08 }} className="surface rounded-[20px] p-4">
          <div className="mb-2 text-[15px] font-bold tracking-[-0.01em] text-ink">Notes</div>
          <textarea value={t.notes ?? ''} onChange={(e) => up({ notes: e.target.value })} rows={3} placeholder="Add details, links or context…" className="w-full resize-none bg-transparent text-[14.5px] leading-relaxed text-ink-2 outline-none placeholder:text-ink-4" />
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: 0.1 }} className="grid grid-cols-[1fr_auto] gap-2.5 pt-1">
          <Button
            size="lg"
            icon={Timer}
            onClick={() => {
              dispatch({ type: 'focus', patch: { taskId: id } })
              dispatch({ type: 'tab', tab: 'focus' })
            }}
          >
            Start focus session
          </Button>
          <Button size="lg" variant="secondary" onClick={() => dispatch({ type: 'toggleTask', id })}>
            {t.done ? 'Reopen' : 'Complete'}
          </Button>
        </motion.div>
      </div>
    </Screen>
  )
}
