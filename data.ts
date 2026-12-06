import type { Birthday, FocusMode, History, Priority, Repeat, Task, TaskList } from './types'

export const LISTS: TaskList[] = [
  { id: 'work', name: 'Work', color: '#4c8df6', icon: 'briefcase' },
  { id: 'personal', name: 'Personal', color: '#9a86f5', icon: 'heart' },
  { id: 'health', name: 'Health', color: '#ec7a6a', icon: 'activity' },
  { id: 'learning', name: 'Learning', color: '#e3a23c', icon: 'book' },
  { id: 'home', name: 'Home', color: '#d67fa6', icon: 'home' },
]

let n = 0
const id = () => `t${++n}`
const sub = (title: string, done = false) => ({ id: `s${++n}`, title, done })

/**
 * PREVIEW-ONLY sample content. Used by the design gallery and design-system
 * specimens — never written into a user's data.
 */
export const SEED_TASKS: Task[] = [
  {
    id: id(),
    title: 'Finalize Q3 product roadmap',
    notes: 'Align milestones with design and platform teams. Share the draft with Maya before the review.',
    estimate: 60, listId: 'work',
    priority: 'high',
    due: 0,
    time: '10:00',
    reminder: true,
    done: false,
    subtasks: [sub('Collect team inputs', true), sub('Draft milestone timeline', true), sub('Risk assessment'), sub('Share with leadership')],
  },
  {
    id: id(),
    title: 'Design review with Maya',
    notes: 'Walk through the new onboarding flow and the glass navigation prototype.',
    estimate: 30, listId: 'work',
    priority: 'medium',
    due: 0,
    time: '11:30',
    reminder: true,
    done: false,
    subtasks: [sub('Prepare Figma links'), sub('List open questions', true)],
  },
  { id: id(), title: 'Submit expense report', estimate: 15, postponed: 3, listId: 'work', priority: 'high', due: -1, time: '17:00', done: false, subtasks: [] },
  { id: id(), title: 'Morning meditation', listId: 'health', priority: 'low', due: 0, time: '07:00', repeat: 'daily', done: true, subtasks: [] },
  { id: id(), title: 'Reply to investor update', listId: 'work', priority: 'high', due: 0, time: '08:30', done: true, subtasks: [] },
  { id: id(), title: 'Book dentist appointment', listId: 'personal', priority: 'medium', due: 0, done: true, subtasks: [] },
  {
    id: id(),
    title: '5 km run along the river',
    estimate: 45, listId: 'health',
    priority: 'medium',
    due: 0,
    time: '18:00',
    reminder: true,
    done: false,
    subtasks: [sub('Warm-up stretches'), sub('Log run in tracker')],
  },
  { id: id(), title: 'Read 20 pages of Deep Work', estimate: 30, listId: 'learning', priority: 'low', due: 0, time: '21:00', repeat: 'daily', done: false, subtasks: [] },
  { id: id(), title: 'Call grandma', estimate: 15, postponed: 2, listId: 'personal', priority: 'medium', due: -2, done: false, subtasks: [] },
  {
    id: id(),
    title: 'Team offsite preparation',
    estimate: 120, listId: 'work',
    priority: 'high',
    due: 1,
    time: '09:00',
    reminder: true,
    done: false,
    subtasks: [sub('Book venue', true), sub('Agenda draft'), sub('Send invites'), sub('Order catering')],
  },
  { id: id(), title: 'Yoga class', listId: 'health', priority: 'low', due: 1, time: '07:30', repeat: 'weekly', done: false, subtasks: [] },
  { id: id(), title: 'Grocery run for the week', estimate: 30, postponed: 1, listId: 'home', priority: 'low', due: 1, done: false, subtasks: [sub('Oat milk'), sub('Avocados'), sub('Coffee beans')] },
  { id: id(), title: 'File quarterly taxes', estimate: 60, postponed: 1, listId: 'personal', priority: 'high', due: 3, time: '12:00', done: false, subtasks: [] },
  { id: id(), title: 'Learn Compose shared transitions', estimate: 60, listId: 'learning', priority: 'medium', due: 4, time: '20:00', done: false, subtasks: [sub('Watch talk'), sub('Build sample')] },
  { id: id(), title: "Sophie's birthday dinner", listId: 'personal', priority: 'medium', due: 6, time: '19:30', reminder: true, done: false, subtasks: [] },
  { id: id(), title: 'Fix the leaking kitchen tap', estimate: 30, postponed: 4, listId: 'home', priority: 'medium', due: 2, done: false, subtasks: [] },
  { id: id(), title: 'Renew passport', listId: 'personal', priority: 'low', due: 11, done: false, subtasks: [] },
  { id: id(), title: 'Organize photo library', estimate: 90, postponed: 5, listId: 'personal', priority: 'none', due: null, done: false, subtasks: [] },
  { id: id(), title: 'Research standing desks', estimate: 30, postponed: 2, listId: 'home', priority: 'low', due: null, done: false, subtasks: [] },
]

const pad = (n: number) => String(n).padStart(2, '0')
/** Local calendar day key, YYYY-MM-DD */
export const dayKey = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const uid = () => Math.random().toString(36).slice(2, 9)

export const PRIORITY_META: Record<Priority, { label: string; color: string; rank: number }> = {
  high: { label: 'High', color: 'var(--p-high)', rank: 0 },
  medium: { label: 'Medium', color: 'var(--p-med)', rank: 1 },
  low: { label: 'Low', color: 'var(--p-low)', rank: 2 },
  none: { label: 'None', color: 'var(--ink-4)', rank: 3 },
}

export const FOCUS_DURATIONS: Record<FocusMode, number> = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 }

/* ---------------- Date helpers ---------------- */
export const today = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}
export const dateFromOffset = (o: number) => {
  const d = today()
  d.setDate(d.getDate() + o)
  return d
}
export const offsetFromDate = (d: Date) => {
  const a = new Date(d)
  a.setHours(0, 0, 0, 0)
  return Math.round((a.getTime() - today().getTime()) / 86400000)
}
export const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', o).format(d)

export function dueLabel(due: number | null) {
  if (due === null) return 'No date'
  if (due === 0) return 'Today'
  if (due === 1) return 'Tomorrow'
  if (due === -1) return 'Yesterday'
  if (due < 0) return `${-due} days ago`
  if (due < 7) return fmt(dateFromOffset(due), { weekday: 'long' })
  return fmt(dateFromOffset(due), { month: 'short', day: 'numeric' })
}

export function timeLabel(t?: string, h24 = false) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  if (h24) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  const ap = h >= 12 ? 'PM' : 'AM'
  const hh = h % 12 || 12
  return `${hh}:${String(m).padStart(2, '0')} ${ap}`
}

export function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Good night'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export const REPEAT_LABEL: Record<Repeat, string> = { none: 'Never', daily: 'Daily', weekdays: 'Weekdays', weekly: 'Weekly', monthly: 'Monthly' }

/** Next occurrence (as a day offset) for a recurring task */
export function nextDue(from: number | null, r: Repeat): number {
  const base = from ?? 0
  if (r === 'daily') return base + 1
  if (r === 'weekly') return base + 7
  if (r === 'monthly') {
    const d = dateFromOffset(base)
    d.setMonth(d.getMonth() + 1)
    return offsetFromDate(d)
  }
  if (r === 'weekdays') {
    let n = base + 1
    while ([0, 6].includes(dateFromOffset(n).getDay())) n++
    return n
  }
  return base
}

export const isOverdue = (t: Task) => !t.done && t.due !== null && t.due < 0

export function smartSort(a: Task, b: Task) {
  if (a.done !== b.done) return a.done ? 1 : -1
  const ao = isOverdue(a) ? 0 : 1
  const bo = isOverdue(b) ? 0 : 1
  if (ao !== bo) return ao - bo
  const pr = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank
  if (pr) return pr
  return (a.time ?? '99').localeCompare(b.time ?? '99')
}

export const keyFromOffset = (o: number) => dayKey(dateFromOffset(o))

/* ---------------- Birthdays ---------------- */
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
/** Next occurrence (today counts). Feb 29 falls on Feb 28 in non-leap years. */
export function nextBirthday(b: Birthday) {
  const t = today()
  const make = (y: number) => new Date(y, b.month - 1, b.month === 2 && b.day === 29 && !isLeap(y) ? 28 : b.day)
  let d = make(t.getFullYear())
  if (d < t) d = make(t.getFullYear() + 1)
  const inDays = offsetFromDate(d)
  return { date: d, inDays, turns: b.year ? d.getFullYear() - b.year : undefined }
}

const bdFromOffset = (o: number, name: string, year?: number, adv = 1): Birthday => {
  const d = dateFromOffset(o)
  return { id: uid(), name, month: d.getMonth() + 1, day: d.getDate(), year, notify: true, advance: adv }
}
export const seedBirthdays = (): Birthday[] => [
  bdFromOffset(0, 'Maya Chen', 1994, 1),
  bdFromOffset(6, 'Sophie Laurent', 1997, 3),
  bdFromOffset(19, 'Mom', undefined, 7),
  bdFromOffset(48, 'Daniel Park', 1990, 1),
]

/** Sample local history so Insights has context on first run (demo data). */
export function seedHistory(): History {
  const done: Record<string, number> = {}
  const focus: Record<string, number> = {}
  for (let i = 1; i < 84; i++) {
    const d = dateFromOffset(-i)
    const wd = d.getDay()
    const r = Math.abs(Math.sin(i * 7.31) * 1000) % 1
    const base = [2, 6, 7, 6, 9, 6, 3][wd]
    const n = i === 13 ? 0 : Math.max(i < 13 ? 1 : 0, Math.round(base + (r - 0.5) * 4 - (i > 50 ? 1 : 0)))
    done[dayKey(d)] = n
    const sessions = Math.max(0, Math.round((wd === 0 || wd === 6 ? 0.5 : 2.4) + (r - 0.4) * 2 + (84 - i) / 60))
    focus[dayKey(d)] = sessions * 25
  }
  done[dayKey()] = SEED_TASKS.filter((t) => t.done && t.due === 0).length
  focus[dayKey()] = 50
  return { done, focus }
}

/* ---------------- Clean first use ---------------- */
/** Starter lists for a new account (structure, not sample content) */
export const DEFAULT_LISTS: TaskList[] = LISTS.filter((l) => l.id === 'personal' || l.id === 'work')

const SAMPLE_IDS = new Set(SEED_TASKS.map((t) => t.id))
const SAMPLE_TITLES = new Set(SEED_TASKS.map((t) => t.title))
const SAMPLE_PEOPLE = new Set(['Maya Chen', 'Sophie Laurent', 'Mom', 'Daniel Park'])
/** Identify preview sample items left in an older saved copy */
export const isSampleTask = (t: Task) => SAMPLE_IDS.has(t.id) || SAMPLE_TITLES.has(t.title)
export const isSampleBirthday = (b: Birthday) => SAMPLE_PEOPLE.has(b.name)
export const emptyHistory = (): History => ({ done: {}, focus: {} })
