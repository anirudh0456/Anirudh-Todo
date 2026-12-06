import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { getDevice, setDevice } from './device'
import { DEFAULT_LISTS, FOCUS_DURATIONS, LISTS, SEED_TASKS, dayKey, emptyHistory, isSampleBirthday, isSampleTask, nextDue, offsetFromDate, seedBirthdays, seedHistory, today, uid } from './data'
import type { AuthView, Banner, Birthday, Dialog, FocusMode, FocusState, History, Profile, Route, Settings, Sheet, SortKey, Tab, Task, TaskList, ThemeMode } from './types'

export type Theme = 'light' | 'dark'

export interface State {
  isStatic: boolean
  theme: Theme
  /** splash + welcome are shown only until onboarding is completed once */
  stage: 'splash' | 'welcome' | 'auth' | 'app'
  /** which auth screen to show (design previews) */
  authView?: AuthView
  onboarded: boolean
  tab: Tab
  stack: Route[]
  /** +1 push, -1 pop, 0 tab switch — drives screen transition direction */
  navDir: number
  sheet: Sheet | null
  dialog: Dialog | null
  toast: { id: string; message: string; undoTask?: Task; spawnedId?: string; icon?: 'check' | 'trash' | 'info' } | null
  tasks: Task[]
  lists: TaskList[]
  focus: FocusState
  settings: Settings
  sort: SortKey
  showCompleted: boolean
  profile: Profile
  birthdays: Birthday[]
  history: History
  favQuotes: string[]
  /** dedupe log for fired notifications */
  notified: string[]
  /** calendar day the due offsets are anchored to */
  day: string
  suggestDismissed: { day: string; ids: string[] }
  banner: Banner | null
  /** older saves: has the sample-data question been answered */
  samplesChecked: boolean
}

type Action =
  | { type: 'set'; patch: Partial<State> }
  | { type: 'tab'; tab: Tab }
  | { type: 'push'; route: Route }
  | { type: 'pop' }
  | { type: 'toggleTask'; id: string }
  | { type: 'toggleSubtask'; id: string; subId: string }
  | { type: 'addSubtask'; id: string; title: string }
  | { type: 'updateTask'; id: string; patch: Partial<Task> }
  | { type: 'addTask'; task: Task }
  | { type: 'deleteTask'; id: string }
  | { type: 'restoreTask'; task: Task; spawnedId?: string }
  | { type: 'clearCompleted' }
  | { type: 'addList'; list: TaskList }
  | { type: 'focus'; patch: Partial<FocusState> }
  | { type: 'focusMode'; mode: FocusMode }
  | { type: 'focusComplete' }
  | { type: 'cleanupSamples' }
  | { type: 'keepSamples' }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'completeOnboarding' }
  | { type: 'reset'; theme: Theme; stage: State['stage'] }
  | { type: 'hydrate'; p: Persisted }
  | { type: 'reschedule'; ids: string[]; due: number | null }
  | { type: 'dismissEod'; ids: string[] }
  | { type: 'profile'; patch: Partial<Profile> }
  | { type: 'upsertBirthday'; birthday: Birthday }
  | { type: 'deleteBirthday'; id: string }
  | { type: 'toggleQuote'; id: string }
  | { type: 'notified'; keys: string[]; banner?: Banner }
  | { type: 'dismissSuggestion'; id: string }
  | { type: 'rollDay' }

const DEFAULT_SETTINGS: Settings = {
  themeMode: 'system',
  notifications: true,
  reminderOffset: 15,
  dailySummary: true,
  eodReminder: true,
  eodTime: '20:00',
  birthdayReminders: true,
  dailyQuote: true,
  weekStart: 'monday',
  timeFormat: '12h',
  haptics: true,
  reduceMotion: false,
  dailyGoal: 8,
  focusMinutes: 25,
}

export const initialState: State = {
  isStatic: false,
  theme: 'light',
  stage: 'splash',
  onboarded: false,
  tab: 'today',
  stack: [],
  navDir: 0,
  sheet: null,
  dialog: null,
  toast: null,
  tasks: [],
  lists: DEFAULT_LISTS,
  focus: { mode: 'focus', remaining: FOCUS_DURATIONS.focus, running: false, sessions: 0, sound: 'none' },
  settings: DEFAULT_SETTINGS,
  sort: 'smart',
  showCompleted: true,
  profile: { name: '', avatar: { kind: 'preset', id: 'sky' }, joined: today().toISOString() },
  birthdays: [],
  history: emptyHistory(),
  favQuotes: [],
  notified: [],
  day: dayKey(),
  suggestDismissed: { day: dayKey(), ids: [] },
  banner: null,
  samplesChecked: true,
}

/** Sample content for design previews only (gallery / design system) */
export const previewState = (): Partial<State> => ({
  tasks: SEED_TASKS,
  lists: LISTS,
  birthdays: seedBirthdays(),
  history: seedHistory(),
  profile: { name: 'Alex', avatar: { kind: 'preset', id: 'sky' }, joined: today().toISOString() },
  focus: { ...initialState.focus, sessions: 2, taskId: SEED_TASKS[0].id, sound: 'rain' },
})

const bump = (h: History, delta: number): History => {
  const k = dayKey()
  return { ...h, done: { ...h.done, [k]: Math.max(0, (h.done[k] ?? 0) + delta) } }
}
const hasOverdue = (tasks: Task[]) => tasks.some((t) => !t.done && t.due !== null && t.due < 0)

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'set':
      return { ...s, ...a.patch }
    case 'tab':
      if (s.tab === a.tab && !s.stack.length) return s
      return { ...s, tab: a.tab, stack: [], navDir: 0 }
    case 'push':
      return { ...s, stack: [...s.stack, a.route], navDir: 1 }
    case 'pop':
      return { ...s, stack: s.stack.slice(0, -1), navDir: -1 }
    case 'toggleTask': {
      const t = s.tasks.find((x) => x.id === a.id)
      if (!t) return s
      const done = !t.done
      let tasks = s.tasks.map((x) => (x.id === a.id ? { ...x, done, completedAt: done ? new Date().toISOString() : undefined } : x))
      let spawnedId: string | undefined
      // Recurring: completing spawns the next occurrence
      if (done && t.repeat && t.repeat !== 'none') {
        spawnedId = uid()
        const next: Task = { ...t, id: spawnedId, done: false, due: nextDue(t.due, t.repeat), subtasks: t.subtasks.map((st) => ({ ...st, id: uid(), done: false })) }
        tasks = [...tasks, next]
      }
      return {
        ...s,
        tasks,
        history: bump(s.history, done ? 1 : -1),
        toast: done ? { id: uid(), message: spawnedId ? 'Done · next one scheduled' : 'Task completed', undoTask: t, spawnedId, icon: 'check' } : s.toast,
      }
    }
    case 'toggleSubtask':
      return {
        ...s,
        tasks: s.tasks.map((x) => (x.id === a.id ? { ...x, subtasks: x.subtasks.map((st) => (st.id === a.subId ? { ...st, done: !st.done } : st)) } : x)),
      }
    case 'addSubtask':
      return { ...s, tasks: s.tasks.map((x) => (x.id === a.id ? { ...x, subtasks: [...x.subtasks, { id: uid(), title: a.title, done: false }] } : x)) }
    case 'updateTask':
      return { ...s, tasks: s.tasks.map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) }
    case 'addTask':
      return { ...s, tasks: [a.task, ...s.tasks], sheet: null, toast: { id: uid(), message: 'Task created', icon: 'check' } }
    case 'deleteTask': {
      const t = s.tasks.find((x) => x.id === a.id)
      const top = s.stack[s.stack.length - 1]
      const leaving = top?.name === 'task' && top.id === a.id
      return {
        ...s,
        tasks: s.tasks.filter((x) => x.id !== a.id),
        dialog: null,
        stack: leaving ? s.stack.slice(0, -1) : s.stack,
        navDir: leaving ? -1 : s.navDir,
        toast: { id: uid(), message: 'Task deleted', undoTask: t, icon: 'trash' },
      }
    }
    case 'restoreTask': {
      const base = a.spawnedId ? s.tasks.filter((x) => x.id !== a.spawnedId) : s.tasks
      const cur = base.find((x) => x.id === a.task.id)
      // undoing a completion takes it back out of today's log
      const history = cur?.done && !a.task.done ? bump(s.history, -1) : s.history
      return { ...s, history, tasks: cur ? base.map((x) => (x.id === a.task.id ? a.task : x)) : [a.task, ...base], toast: null }
    }
    case 'clearCompleted':
      return { ...s, tasks: s.tasks.filter((x) => !x.done), dialog: null, toast: { id: uid(), message: 'Completed tasks cleared', icon: 'info' } }
    case 'addList':
      return { ...s, lists: [...s.lists, a.list], sheet: null, toast: { id: uid(), message: `“${a.list.name}” created`, icon: 'check' } }
    case 'focus': {
      // Timer runs on a deadline (endsAt), not a per-second tick, so nothing
      // re-renders globally while it counts down.
      const now = Date.now()
      const f = { ...s.focus, ...a.patch }
      if (f.running && (!s.focus.running || a.patch.remaining !== undefined)) f.endsAt = now + f.remaining * 1000
      if (!f.running && s.focus.running) {
        if (a.patch.remaining === undefined && s.focus.endsAt) f.remaining = Math.max(1, Math.ceil((s.focus.endsAt - now) / 1000))
        f.endsAt = undefined
      }
      return { ...s, focus: f }
    }
    case 'focusMode':
      return { ...s, focus: { ...s.focus, mode: a.mode, running: false, endsAt: undefined, remaining: modeDuration(a.mode, s.settings) } }
    case 'focusComplete': {
      if (!s.focus.running) return s
      {
        const finishedFocus = s.focus.mode === 'focus'
        const sessions = finishedFocus ? s.focus.sessions + 1 : s.focus.sessions
        const next: FocusMode = finishedFocus ? (sessions % 4 === 0 ? 'long' : 'short') : 'focus'
        const k = dayKey()
        return {
          ...s,
          focus: { ...s.focus, running: false, endsAt: undefined, sessions, mode: next, remaining: modeDuration(next, s.settings) },
          history: finishedFocus ? { ...s.history, focus: { ...s.history.focus, [k]: (s.history.focus[k] ?? 0) + s.settings.focusMinutes } } : s.history,
          dialog: finishedFocus ? { type: 'focus-done' } : s.dialog,
        }
      }
    }
    case 'settings': {
      const settings = { ...s.settings, ...a.patch }
      const focus = a.patch.focusMinutes && s.focus.mode === 'focus' && !s.focus.running ? { ...s.focus, remaining: settings.focusMinutes * 60 } : s.focus
      return { ...s, settings, focus }
    }
    case 'completeOnboarding':
      return { ...s, stage: 'app', onboarded: true, tab: 'today', stack: [], navDir: 0 }
    case 'reset':
      return { ...initialState, onboarded: a.stage === 'app', stage: a.stage, profile: { ...initialState.profile, joined: new Date().toISOString() }, day: dayKey(), theme: a.theme }
    case 'hydrate': {
      // Replace data with a newer copy (cloud or imported); keep where the user is.
      const { data } = dataFrom(normalize(a.p))
      return { ...s, ...data, dialog: !data.samplesChecked ? { type: 'cleanup-samples' } : s.dialog }
    }
    case 'cleanupSamples': {
      // Removes only items that match the old preview samples; everything the
      // user created stays. Sample statistics are cleared.
      const tasks = s.tasks.filter((t) => !isSampleTask(t))
      return {
        ...s,
        tasks,
        birthdays: s.birthdays.filter((b) => !isSampleBirthday(b)),
        history: emptyHistory(),
        profile: s.profile.name === 'Alex' ? { ...s.profile, name: '' } : s.profile,
        focus: { ...s.focus, taskId: tasks.some((t) => t.id === s.focus.taskId) ? s.focus.taskId : undefined, sessions: 0 },
        samplesChecked: true,
        dialog: null,
        sheet: null,
        toast: { id: uid(), message: 'Sample data removed', icon: 'check' },
      }
    }
    case 'keepSamples':
      return { ...s, samplesChecked: true, dialog: null }
    case 'reschedule': {
      // moving to a later day counts as a postpone (feeds “most postponed” insight)
      const n = a.ids.length
      return {
        ...s,
        tasks: s.tasks.map((x) =>
          a.ids.includes(x.id) ? { ...x, due: a.due, eodDismissed: undefined, postponed: (x.postponed ?? 0) + (a.due === null || x.due === null || a.due > x.due ? 1 : 0) } : x,
        ),
        toast: { id: uid(), message: n === 1 ? 'Task rescheduled' : `${n} tasks rescheduled`, icon: 'check' },
      }
    }
    case 'dismissEod': {
      const k = dayKey()
      return { ...s, tasks: s.tasks.map((x) => (a.ids.includes(x.id) ? { ...x, eodDismissed: k } : x)) }
    }
    case 'profile':
      return { ...s, profile: { ...s.profile, ...a.patch } }
    case 'upsertBirthday': {
      const exists = s.birthdays.some((b) => b.id === a.birthday.id)
      return {
        ...s,
        birthdays: exists ? s.birthdays.map((b) => (b.id === a.birthday.id ? a.birthday : b)) : [...s.birthdays, a.birthday],
        sheet: null,
        toast: { id: uid(), message: exists ? 'Birthday updated' : 'Birthday added', icon: 'check' },
      }
    }
    case 'deleteBirthday':
      return { ...s, birthdays: s.birthdays.filter((b) => b.id !== a.id), sheet: null, dialog: null, toast: { id: uid(), message: 'Birthday removed', icon: 'trash' } }
    case 'toggleQuote':
      return { ...s, favQuotes: s.favQuotes.includes(a.id) ? s.favQuotes.filter((q) => q !== a.id) : [a.id, ...s.favQuotes] }
    case 'notified':
      return { ...s, notified: [...a.keys, ...s.notified].slice(0, 300), banner: a.banner ?? s.banner }
    case 'dismissSuggestion': {
      const k = dayKey()
      const ids = s.suggestDismissed.day === k ? s.suggestDismissed.ids : []
      return { ...s, suggestDismissed: { day: k, ids: [...ids, a.id] } }
    }
    case 'rollDay': {
      // Midnight passed while open: re-anchor offsets — never duplicates tasks.
      const k = dayKey()
      if (k === s.day) return s
      const delta = offsetFromDate(new Date(s.day + 'T00:00:00'))
      const tasks = s.tasks.map((t) => (t.due === null ? t : { ...t, due: t.due + delta }))
      return {
        ...s,
        tasks,
        day: k,
        focus: { ...s.focus, sessions: 0 },
        sheet: s.sheet ?? (s.stage === 'app' && hasOverdue(tasks) ? { type: 'daily-reset' } : null),
      }
    }
  }
}

export const modeDuration = (m: FocusMode, st: Settings) => (m === 'focus' ? st.focusMinutes * 60 : FOCUS_DURATIONS[m])

/* ------------------------------------------------------------------
   Persistence — local "database" (Room/DataStore on Android).
   Due dates are stored as day offsets, so we save the day they were
   written and re-anchor them on load.
------------------------------------------------------------------- */
/** Pre-account device data (v2–v4, before sign-in existed) */
export const LEGACY_KEY = 'todo:v2'
/** Each account gets its own local cache — accounts on one device never mix */
export const userKey = (uid: string) => `todo:u:${uid}`
const VERSION = 5
export interface Persisted {
  version?: number
  savedDay: string
  onboarded: boolean
  tasks: Task[]
  lists: TaskList[]
  settings: Settings & { name?: string }
  sessions: number
  profile?: Profile
  birthdays?: Birthday[]
  history?: History
  favQuotes?: string[]
  notified?: string[]
  lastOpenDay?: string
  suggestDismissed?: { day: string; ids: string[] }
  samplesChecked?: boolean
  timer?: Pick<FocusState, 'mode' | 'remaining' | 'running' | 'endsAt' | 'taskId' | 'sound'>
}

/** Re-anchor day offsets to today and apply schema migrations. */
export function normalize(input: Persisted): Persisted {
  const p: Persisted = { ...input }
  const shift = offsetFromDate(new Date(p.savedDay))
  if (shift) p.tasks = p.tasks.map((t) => (t.due === null ? t : { ...t, due: t.due + shift }))
  p.savedDay = today().toISOString()
  // v2 → v3: keep every task, list and setting; add new stores.
  if ((p.version ?? 2) < 3) {
    p.profile = { name: p.settings?.name ?? '', avatar: { kind: 'preset', id: 'sky' }, joined: p.savedDay }
    p.birthdays = []
    p.history = emptyHistory()
    p.favQuotes = []
    p.notified = []
    p.lastOpenDay = dayKey()
  }
  return p
}

export function readPersisted(key: string): Persisted | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? normalize(JSON.parse(raw) as Persisted) : null
  } catch {
    return null
  }
}

/** True when a saved copy holds anything a person created */
export const hasContent = (p: Persisted | null) => !!p && (p.tasks.length > 0 || (p.birthdays?.length ?? 0) > 0)

export function serialize(state: State): Persisted {
  return {
    version: VERSION,
    savedDay: today().toISOString(),
    onboarded: true,
    tasks: state.tasks,
    lists: state.lists,
    settings: state.settings,
    sessions: state.focus.sessions,
    profile: state.profile,
    birthdays: state.birthdays,
    history: state.history,
    favQuotes: state.favQuotes,
    notified: state.notified,
    lastOpenDay: state.day,
    suggestDismissed: state.suggestDismissed,
    samplesChecked: state.samplesChecked,
    timer: { mode: state.focus.mode, remaining: state.focus.remaining, running: state.focus.running, endsAt: state.focus.endsAt, taskId: state.focus.taskId, sound: state.focus.sound },
  }
}

/** Data fields of State from a saved copy (navigation/UI untouched). */
function dataFrom(p: Persisted) {
  const { name: _legacyName, ...savedSettings } = p.settings ?? ({} as Persisted['settings'])
  void _legacyName
  const settings = { ...DEFAULT_SETTINGS, ...savedSettings }
  const k = dayKey()
  const newDay = !!p.lastOpenDay && p.lastOpenDay !== k
  const sampleHistory = Object.keys(p.history?.done ?? {}).some((d) => offsetFromDate(new Date(d + 'T00:00:00')) < -45)
  const samplesChecked = p.samplesChecked ?? !(p.tasks.some(isSampleTask) || (p.birthdays ?? []).some(isSampleBirthday) || sampleHistory)
  return {
    data: {
      tasks: p.tasks,
      lists: p.lists?.length ? p.lists : DEFAULT_LISTS,
      onboarded: true,
      focus: { ...initialState.focus, ...p.timer, sessions: newDay ? 0 : p.sessions },
      profile: p.profile ?? initialState.profile,
      birthdays: p.birthdays ?? [],
      history: p.history ?? emptyHistory(),
      favQuotes: p.favQuotes ?? [],
      notified: p.notified ?? [],
      suggestDismissed: p.suggestDismissed?.day === k ? p.suggestDismissed : { day: k, ids: [] },
      settings,
      theme: resolveTheme(settings.themeMode),
      samplesChecked,
      day: k,
    } satisfies Partial<State>,
    newDay,
  }
}

const systemDark = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
export const resolveTheme = (m: ThemeMode): Theme => (m === 'system' ? (systemDark() ? 'dark' : 'light') : m)

function boot(initial: Partial<State> | undefined, storageKey: string | undefined): State {
  if (!storageKey) return { ...initialState, ...initial }
  // Signed in: open straight to the app with this account's local cache.
  const p = readPersisted(storageKey)
  if (!p) {
    // New account on this device: keep the theme already chosen here.
    const { themeMode } = getDevice()
    return { ...initialState, stage: 'app', onboarded: true, theme: resolveTheme(themeMode), settings: { ...initialState.settings, themeMode }, ...initial }
  }
  const { data, newDay } = dataFrom(p)
  const askSamples = !data.samplesChecked
  return {
    ...initialState,
    ...data,
    stage: 'app',
    sheet: newDay && !askSamples && hasOverdue(data.tasks) ? { type: 'daily-reset' } : null,
    dialog: askSamples ? { type: 'cleanup-samples' } : null,
    ...initial,
  }
}

interface Ctx {
  state: State
  dispatch: React.Dispatch<Action>
  setThemeMode: (m: ThemeMode, origin?: { x: number; y: number }) => void
  resetAll: () => void
}

const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ initial, storageKey, children }: { initial?: Partial<State>; storageKey?: string; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => boot(initial, storageKey))
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    if (!storageKey) return
    // Debounced write — one small JSON blob, never on every keystroke.
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(serialize(stateRef.current)))
      } catch {
        /* storage full (e.g. very large avatar) — keep running in memory */
      }
    }, 250)
    return () => clearTimeout(t)
  }, [storageKey, state.tasks, state.lists, state.settings, state.focus, state.profile, state.birthdays, state.history, state.favQuotes, state.notified, state.day, state.suggestDismissed, state.samplesChecked])

  useEffect(() => {
    if (!state.focus.running || !state.focus.endsAt || state.isStatic) return
    const t = setTimeout(() => dispatch({ type: 'focusComplete' }), Math.max(0, state.focus.endsAt - Date.now()))
    return () => clearTimeout(t)
  }, [state.focus.running, state.focus.endsAt, state.isStatic])

  useEffect(() => {
    if (!state.toast || state.isStatic) return
    const t = setTimeout(() => dispatch({ type: 'set', patch: { toast: null } }), 3600)
    return () => clearTimeout(t)
  }, [state.toast, state.isStatic])

  const value = useMemo<Ctx>(() => {
    const applyTheme = (theme: Theme, origin?: { x: number; y: number }, extra?: Partial<State>) => {
      const cur = stateRef.current
      const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
      const reduce = cur.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
      const commit = () => dispatch({ type: 'set', patch: { theme, ...extra } })
      if (cur.theme === theme || !doc.startViewTransition || cur.isStatic || reduce) return commit()
      const root = document.documentElement
      root.style.setProperty('--vt-x', `${origin?.x ?? innerWidth / 2}px`)
      root.style.setProperty('--vt-y', `${origin?.y ?? innerHeight / 2}px`)
      doc.startViewTransition(() => flushSync(commit))
    }
    return {
      state,
      dispatch,
      setThemeMode: (mode, origin) => {
        dispatch({ type: 'settings', patch: { themeMode: mode } })
        setDevice({ themeMode: mode })
        applyTheme(resolveTheme(mode), origin)
      },
      resetAll: () => {
        if (storageKey) localStorage.removeItem(storageKey)
        dispatch({ type: 'reset', theme: resolveTheme(DEFAULT_SETTINGS.themeMode), stage: storageKey ? 'app' : 'splash' })
      },
    }
  }, [state, storageKey])

  // Follow the OS when "System" is selected
  useEffect(() => {
    if (state.settings.themeMode !== 'system' || state.isStatic) return
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const fn = () => dispatch({ type: 'set', patch: { theme: mq.matches ? 'dark' : 'light' } })
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [state.settings.themeMode, state.isStatic])

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('useStore outside provider')
  return c
}

/** 12/24h aware time formatting */
export function useH24() {
  return useStore().state.settings.timeFormat === '24h'
}

/** Live countdown for the focus timer, local to the component that shows it */
export function useFocusRemaining() {
  const f = useStore().state.focus
  const calc = () => (f.running && f.endsAt ? Math.max(0, Math.ceil((f.endsAt - Date.now()) / 1000)) : f.remaining)
  const [v, setV] = useState(calc)
  useEffect(() => {
    setV(calc())
    if (!f.running || !f.endsAt) return
    const t = setInterval(() => setV(calc()), 250)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.running, f.endsAt, f.remaining])
  return v
}
