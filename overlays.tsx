import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Bell, Check, CornerDownLeft, PartyPopper, Plus, Trash2, X, AlignLeft, Sparkles, RotateCcw } from 'lucide-react'
import { useStore } from '../lib/store'
import { PRIORITY_META, REPEAT_LABEL, isSampleBirthday, isSampleTask, uid, smartSort } from '../lib/data'
import { spring, ease } from '../lib/motion'
import type { ListIcon, Priority, Repeat, SortKey } from '../lib/types'
import { BottomSheet, DialogShell } from './chrome'
import { Button, Chip, LIST_ICONS, PriorityFlag, Toggle, cx } from './ui'
import { BirthdaySheet, CarryOverSheet, EditProfileSheet } from './sheets2'
import { useCloud } from '../lib/cloud'
import { signOut, useAuth } from '../lib/auth'
import { userKey } from '../lib/store'
import { CloudUpload, LogOut } from 'lucide-react'

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.025, delayChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.3, ease } } }

function Label({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 px-1 text-[13px] font-semibold text-ink-3">{children}</div>
}

function Group({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx('overflow-hidden rounded-[16px] bg-surface shadow-[0_0_0_1px_var(--hairline)]', className)}>{children}</div>
}

export function CreateTaskSheet() {
  const { state, dispatch } = useStore()
  const preset = state.sheet?.type === 'create' ? state.sheet : undefined
  const [title, setTitle] = useState(state.isStatic ? 'Prepare launch keynote' : '')
  const [notes, setNotes] = useState('')
  const [due, setDue] = useState<number | null>(preset?.due ?? 0)
  const [time, setTime] = useState<string | undefined>(state.isStatic ? '14:00' : undefined)
  const [priority, setPriority] = useState<Priority>(state.isStatic ? 'high' : 'medium')
  const [listId, setListId] = useState(preset?.listId ?? state.lists[0]?.id ?? 'work')
  const [repeat, setRepeat] = useState<Repeat>('none')
  const [estimate, setEstimate] = useState<number | undefined>(state.isStatic ? 60 : undefined)
  const [reminder, setReminder] = useState(state.settings.notifications)
  const [subs, setSubs] = useState<string[]>(state.isStatic ? ['Outline story arc', 'Rehearse demo'] : [])
  const [subDraft, setSubDraft] = useState('')
  const h24 = state.settings.timeFormat === '24h'

  const create = () => {
    if (!title.trim()) return
    dispatch({
      type: 'addTask',
      task: { id: uid(), title: title.trim(), notes: notes.trim() || undefined, due, time, priority, listId, repeat, estimate, reminder: reminder && !!time, done: false, subtasks: subs.map((t) => ({ id: uid(), title: t, done: false })) },
    })
  }
  const addSub = () => {
    if (!subDraft.trim()) return
    setSubs((s) => [...s, subDraft.trim()])
    setSubDraft('')
  }
  const offset = state.settings.reminderOffset

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="px-5 pb-5">
      <motion.div variants={item} className="mb-2 flex items-center justify-between">
        <span className="text-[17px] font-semibold text-ink">New Task</span>
        <button onClick={() => dispatch({ type: 'set', patch: { sheet: null } })} className="grid size-8 place-items-center rounded-full bg-hairline text-ink-2" aria-label="Close">
          <X size={16} strokeWidth={2.2} />
        </button>
      </motion.div>
      <motion.div variants={item}>
        <textarea
          autoFocus={!state.isStatic}
          rows={1}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), create())}
          placeholder="What needs to be done?"
          className="mt-2 w-full resize-none bg-transparent text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink outline-none placeholder:text-ink-4"
        />
        <div className="mt-1 flex items-center gap-2 text-ink-3">
          <AlignLeft size={16} strokeWidth={1.9} />
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" className="flex-1 bg-transparent text-[15px] text-ink-2 outline-none placeholder:text-ink-4" />
        </div>
      </motion.div>

      <motion.div variants={item} className="mt-6">
        <Label>Date</Label>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5 pt-px">
          {[
            { v: 0, l: 'Today' },
            { v: 1, l: 'Tomorrow' },
            { v: 7, l: 'Next week' },
            { v: null, l: 'Someday' },
          ].map((o) => (
            <Chip key={String(o.v)} selected={due === o.v} onClick={() => setDue(o.v)}>
              {o.l}
            </Chip>
          ))}
        </div>
        <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-0.5 pt-px">
          {[
            { v: undefined, l: 'Any time' },
            { v: '09:00', l: h24 ? '09:00' : '9:00 AM' },
            { v: '14:00', l: h24 ? '14:00' : '2:00 PM' },
            { v: '19:00', l: h24 ? '19:00' : '7:00 PM' },
          ].map((o) => (
            <Chip key={String(o.v)} selected={time === o.v} onClick={() => setTime(o.v)}>
              {o.l}
            </Chip>
          ))}
        </div>
      </motion.div>

      <motion.div variants={item} className="mt-5">
        <Label>Priority</Label>
        <div className="grid grid-cols-4 gap-2">
          {(['high', 'medium', 'low', 'none'] as Priority[]).map((p) => {
            const sel = priority === p
            return (
              <motion.button
                key={p}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.12 }}
                onClick={() => setPriority(p)}
                aria-pressed={sel}
                className={cx(
                  'flex h-[54px] flex-col items-center justify-center gap-1 rounded-[14px] text-[12.5px] font-semibold transition-[background-color,box-shadow,color] duration-200',
                  sel ? 'text-ink' : 'bg-surface text-ink-3 shadow-[0_0_0_1px_var(--hairline)]',
                )}
                style={sel ? { background: `color-mix(in srgb, ${PRIORITY_META[p].color} 12%, var(--surface))`, boxShadow: `0 0 0 1.5px ${PRIORITY_META[p].color}` } : undefined}
              >
                <span className="flex h-[14px] items-end">{p === 'none' ? <span className="mb-1 block h-[2px] w-3 rounded bg-ink-4" /> : <PriorityFlag p={p} />}</span>
                {PRIORITY_META[p].label}
              </motion.button>
            )
          })}
        </div>
      </motion.div>

      <motion.div variants={item} className="mt-5">
        <Label>List</Label>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5 pt-px">
          {state.lists.map((l) => (
            <Chip key={l.id} selected={listId === l.id} color={l.color} onClick={() => setListId(l.id)}>
              {l.name}
            </Chip>
          ))}
        </div>
      </motion.div>

      <motion.div variants={item} className="mt-5">
        <Label>Duration</Label>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5 pt-px">
          {[
            { v: undefined, l: 'Not set' },
            { v: 15, l: '15 min' },
            { v: 30, l: '30 min' },
            { v: 60, l: '1 hour' },
            { v: 120, l: '2 hours' },
          ].map((o) => (
            <Chip key={String(o.v)} selected={estimate === o.v} onClick={() => setEstimate(o.v)}>
              {o.l}
            </Chip>
          ))}
        </div>
      </motion.div>

      <motion.div variants={item} className="mt-5">
        <Label>Repeat</Label>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5 pt-px">
          {(Object.keys(REPEAT_LABEL) as Repeat[]).map((r) => (
            <Chip key={r} selected={repeat === r} onClick={() => setRepeat(r)}>
              {REPEAT_LABEL[r]}
            </Chip>
          ))}
        </div>
      </motion.div>

      <motion.div variants={item} className="mt-5">
        <Label>Subtasks</Label>
        <Group>
          <AnimatePresence initial={false}>
            {subs.map((s, i) => (
              <motion.div key={s + i} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden border-b border-hairline">
                <div className="flex items-center gap-3 px-4 py-3 text-[15px] text-ink">
                  <span className="size-[18px] rounded-full border-[1.6px] border-ink-4" />
                  <span className="flex-1">{s}</span>
                  <button onClick={() => setSubs((x) => x.filter((_, j) => j !== i))} className="text-ink-4" aria-label="Remove subtask">
                    <X size={16} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div className="flex items-center gap-3 px-4 py-3">
            <Plus size={18} strokeWidth={2} className="text-accent-strong" />
            <input value={subDraft} onChange={(e) => setSubDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSub()} placeholder="Add a subtask" className="flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-4" />
            {subDraft && (
              <button onClick={addSub} className="text-accent-strong" aria-label="Add subtask">
                <CornerDownLeft size={16} />
              </button>
            )}
          </div>
        </Group>
      </motion.div>

      <motion.div variants={item}>
        <Group className="mt-3 flex items-center gap-3 px-4 py-3">
          <Bell size={19} strokeWidth={1.8} className="text-accent-strong" />
          <div className="flex-1">
            <div className="text-[15px] font-medium text-ink">Remind me</div>
            <div className="text-[12.5px] text-ink-3">{time ? (offset ? `${offset} minutes before` : 'At the due time') : 'Choose a time to enable'}</div>
          </div>
          <Toggle on={reminder && !!time} onChange={setReminder} label="Remind me" />
        </Group>
      </motion.div>

      <motion.div variants={item} className="mt-5">
        <Button size="lg" className="w-full" onClick={create} disabled={!title.trim()}>
          Add Task
        </Button>
      </motion.div>
    </motion.div>
  )
}

function Radio({ on }: { on: boolean }) {
  return (
    <span className={cx('grid size-[22px] place-items-center rounded-full border-[1.6px] transition-colors duration-200', on ? 'border-accent bg-accent' : 'border-ink-4')}>
      <motion.span initial={false} animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={spring.snappy}>
        <Check size={13} strokeWidth={3} className="text-on-accent" />
      </motion.span>
    </span>
  )
}

function FilterSheet() {
  const { state, dispatch } = useStore()
  const opts: { v: SortKey; l: string; d: string }[] = [
    { v: 'smart', l: 'Smart order', d: 'Overdue, priority, then time' },
    { v: 'due', l: 'Due date', d: 'Soonest first' },
    { v: 'priority', l: 'Priority', d: 'High to low' },
    { v: 'list', l: 'List', d: 'Grouped by list' },
  ]
  return (
    <div className="px-5 pb-6">
      <h3 className="mb-4 mt-1 text-[17px] font-semibold text-ink">Sort & Filter</h3>
      <Group>
        {opts.map((o, i) => (
          <button key={o.v} onClick={() => dispatch({ type: 'set', patch: { sort: o.v } })} className={cx('flex w-full items-center gap-3 px-4 py-3 text-left', i && 'border-t border-hairline')}>
            <div className="flex-1">
              <div className="text-[15px] font-medium text-ink">{o.l}</div>
              <div className="text-[12.5px] text-ink-3">{o.d}</div>
            </div>
            <Radio on={state.sort === o.v} />
          </button>
        ))}
      </Group>
      <Group className="mt-3 flex items-center px-4 py-3">
        <span className="flex-1 text-[15px] font-medium text-ink">Show completed</span>
        <Toggle on={state.showCompleted} onChange={(v) => dispatch({ type: 'set', patch: { showCompleted: v } })} label="Show completed" />
      </Group>
      <Button variant="secondary" className="mt-4 w-full !text-danger" icon={Trash2} onClick={() => dispatch({ type: 'set', patch: { sheet: null, dialog: { type: 'clear-completed' } } })}>
        Clear Completed Tasks
      </Button>
    </div>
  )
}

function FocusTaskSheet() {
  const { state, dispatch } = useStore()
  const tasks = state.tasks.filter((t) => !t.done).sort(smartSort).slice(0, 8)
  return (
    <div className="px-5 pb-6">
      <h3 className="mt-1 text-[17px] font-semibold text-ink">Focus On</h3>
      <p className="mb-4 mt-0.5 text-[14px] text-ink-3">Link a task to this session.</p>
      <Group>
        {tasks.map((t, i) => {
          const l = state.lists.find((x) => x.id === t.listId)
          return (
            <button
              key={t.id}
              onClick={() => {
                dispatch({ type: 'focus', patch: { taskId: t.id } })
                dispatch({ type: 'set', patch: { sheet: null } })
              }}
              className={cx('flex w-full items-center gap-3 px-4 py-3 text-left', i && 'border-t border-hairline')}
            >
              <span className="size-2 rounded-full" style={{ background: l?.color }} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-ink">{t.title}</span>
              <Radio on={state.focus.taskId === t.id} />
            </button>
          )
        })}
      </Group>
    </div>
  )
}

const SWATCHES = ['#4c8df6', '#5ec2e6', '#9a86f5', '#ec7a6a', '#e3a23c', '#d67fa6', '#7c8bd9', '#8a94a6']
function NewListSheet() {
  const { dispatch } = useStore()
  const [name, setName] = useState('')
  const [color, setColor] = useState(SWATCHES[0])
  const [icon, setIcon] = useState<ListIcon>('star')
  const Icon = LIST_ICONS[icon]
  return (
    <div className="px-5 pb-6">
      <div className="mb-6 mt-1 flex items-center gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-full text-white transition-colors duration-200" style={{ background: color }}>
          <Icon size={22} strokeWidth={2} />
        </div>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="List name" className="min-w-0 flex-1 bg-transparent text-[22px] font-semibold tracking-[-0.025em] text-ink outline-none placeholder:text-ink-4" />
      </div>
      <Label>Colour</Label>
      <div className="mb-5 flex justify-between px-1">
        {SWATCHES.map((c) => (
          <button key={c} onClick={() => setColor(c)} className="relative grid size-8 place-items-center rounded-full" style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={color === c}>
            <motion.span initial={false} animate={{ opacity: color === c ? 1 : 0, scale: color === c ? 1 : 0.8 }} transition={spring.snappy} className="absolute -inset-[4px] rounded-full border-2" style={{ borderColor: c }} />
          </button>
        ))}
      </div>
      <Label>Icon</Label>
      <div className="mb-6 grid grid-cols-8 gap-1.5">
        {(Object.keys(LIST_ICONS) as ListIcon[]).map((k) => {
          const I = LIST_ICONS[k]
          return (
            <button key={k} onClick={() => setIcon(k)} className={cx('grid aspect-square place-items-center rounded-[12px] transition-colors duration-200', icon === k ? 'bg-accent-soft text-accent-strong' : 'text-ink-3')} aria-label={k} aria-pressed={icon === k}>
              <I size={19} strokeWidth={1.8} />
            </button>
          )
        })}
      </div>
      <Button size="lg" className="w-full" disabled={!name.trim()} onClick={() => name.trim() && dispatch({ type: 'addList', list: { id: uid(), name: name.trim(), color, icon } })}>
        Create List
      </Button>
    </div>
  )
}

export function Sheets() {
  const { state, dispatch } = useStore()
  const close = () => dispatch({ type: 'set', patch: { sheet: null } })
  const s = state.sheet
  return (
    <BottomSheet open={!!s} onClose={close} title={s?.type}>
      {s?.type === 'create' && <CreateTaskSheet />}
      {s?.type === 'filter' && <FilterSheet />}
      {s?.type === 'focus-task' && <FocusTaskSheet />}
      {s?.type === 'new-list' && <NewListSheet />}
      {s?.type === 'edit-profile' && <EditProfileSheet />}
      {s?.type === 'birthday' && <BirthdaySheet id={s.id} />}
      {s?.type === 'eod-review' && <CarryOverSheet mode="eod" />}
      {s?.type === 'daily-reset' && <CarryOverSheet mode="reset" />}
    </BottomSheet>
  )
}

export function Dialogs() {
  const { state, dispatch, resetAll } = useStore()
  const cloud = useCloud()
  const { user } = useAuth()
  const d = state.dialog
  const close = () => dispatch({ type: 'set', patch: { dialog: null } })
  const task = d?.type === 'delete' ? state.tasks.find((t) => t.id === d.taskId) : undefined
  const doneCount = state.tasks.filter((t) => t.done).length
  const sampleCount = { t: state.tasks.filter(isSampleTask).length, b: state.birthdays.filter(isSampleBirthday).length }

  const cfg =
    d &&
    {
      delete: { icon: Trash2, tone: 'danger', title: 'Delete Task?', body: `“${task?.title ?? ''}” and its subtasks will be removed. You can undo right after.`, cta: 'Delete', onConfirm: () => d.type === 'delete' && dispatch({ type: 'deleteTask', id: d.taskId }) },
      'clear-completed': { icon: Sparkles, tone: 'danger', title: 'Clear Completed?', body: `${doneCount} completed ${doneCount === 1 ? 'task' : 'tasks'} will be permanently removed.`, cta: 'Clear', onConfirm: () => dispatch({ type: 'clearCompleted' }) },
      'delete-birthday': { icon: Trash2, tone: 'danger', title: 'Delete Birthday?', body: `${state.birthdays.find((b) => d.type === 'delete-birthday' && b.id === d.id)?.name ?? 'This birthday'} and its reminders will be removed.`, cta: 'Delete', onConfirm: () => d.type === 'delete-birthday' && dispatch({ type: 'deleteBirthday', id: d.id }) },
      'cleanup-samples': {
        icon: Sparkles,
        tone: 'accent',
        title: 'Start Fresh?',
        body: `This device still has sample content from the preview: ${sampleCount.t} sample ${sampleCount.t === 1 ? 'task' : 'tasks'}${sampleCount.b ? `, ${sampleCount.b} sample ${sampleCount.b === 1 ? 'birthday' : 'birthdays'}` : ''} and sample statistics. Remove them? Anything you created yourself stays.`,
        cta: 'Remove',
        cancel: 'Keep',
        onCancel: () => dispatch({ type: 'keepSamples' }),
        onConfirm: () => dispatch({ type: 'cleanupSamples' }),
      },
      'import-local': {
        icon: CloudUpload,
        tone: 'accent',
        title: 'Add Device Tasks?',
        body: `This device has ${d.type === 'import-local' && d.tasks === 1 ? '1 task' : `${d.type === 'import-local' ? d.tasks : 0} tasks`} from before you signed in. Move them into your account so they sync and stay private to you?`,
        cta: 'Add Tasks',
        cancel: 'Not Now',
        onCancel: close,
        onConfirm: () => cloud?.importLegacy(),
      },
      'sign-out': {
        icon: LogOut,
        tone: 'danger',
        title: 'Sign Out?',
        body: cloud?.status === 'synced' || cloud?.status === 'saving' ? 'Your tasks are saved to your account and will be here when you sign back in.' : 'Some changes haven’t synced yet. They’ll stay on this device and sync the next time you sign in.',
        cta: 'Sign Out',
        onConfirm: async () => {
          const synced = (await cloud?.flush()) ?? false
          // Shared devices: remove this account's cached copy once the server has it.
          if (synced && user) {
            localStorage.removeItem(userKey(user.id))
            localStorage.removeItem(`${userKey(user.id)}:meta`)
          }
          await signOut()
        },
      },
      reset: { icon: RotateCcw, tone: 'danger', title: 'Reset App Data?', body: 'All tasks, lists, birthdays and settings in your account will be erased on every device, and TODO will start fresh.', cta: 'Reset', onConfirm: () => {
        resetAll()
        cloud?.wipe()
      } },
      'focus-done': {
        icon: PartyPopper,
        tone: 'accent',
        title: 'Session Complete',
        body: `Nice focus — that’s ${state.focus.sessions} sessions today. Take a short break to recharge.`,
        cta: 'Start Break',
        onConfirm: () => {
          dispatch({ type: 'set', patch: { dialog: null } })
          dispatch({ type: 'focus', patch: { running: true } })
        },
      },
    }[d.type]

  return (
    <DialogShell open={!!d} onClose={close}>
      {cfg && (
        <div className="text-center">
          <cfg.icon size={30} strokeWidth={1.75} className={cx('mx-auto mb-3', cfg.tone === 'danger' ? 'text-danger' : 'text-accent-strong')} />
          <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">{cfg.title}</h3>
          <p className="mx-auto mt-1.5 max-w-[270px] text-[14.5px] leading-relaxed text-ink-3">{cfg.body}</p>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={'onCancel' in cfg && cfg.onCancel ? cfg.onCancel : close}>
              {'cancel' in cfg && cfg.cancel ? cfg.cancel : d?.type === 'focus-done' ? 'Later' : 'Cancel'}
            </Button>
            <Button variant={cfg.tone === 'danger' ? 'danger' : 'primary'} onClick={cfg.onConfirm}>
              {cfg.cta}
            </Button>
          </div>
        </div>
      )}
    </DialogShell>
  )
}
