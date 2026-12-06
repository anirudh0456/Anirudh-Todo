export type Priority = 'high' | 'medium' | 'low' | 'none'

export interface Subtask {
  id: string
  title: string
  done: boolean
}

export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly'

export interface Task {
  id: string
  title: string
  notes?: string
  listId: string
  priority: Priority
  /** Day offset relative to today (0 = today, -1 = yesterday). null = no date */
  due: number | null
  time?: string
  reminder?: boolean
  repeat?: Repeat
  /** estimated minutes — used by Smart Next */
  estimate?: number
  /** times the task was moved to a later day */
  postponed?: number
  completedAt?: string
  /** day key on which the evening check-in was dismissed for this task */
  eodDismissed?: string
  done: boolean
  subtasks: Subtask[]
}

export type AvatarRef = { kind: 'preset'; id: string } | { kind: 'custom'; dataUrl: string }

export interface Profile {
  name: string
  avatar: AvatarRef
  joined: string
}

export interface Birthday {
  id: string
  name: string
  month: number
  day: number
  year?: number
  notify: boolean
  /** days of advance notice, 0 = none */
  advance: number
}

/** Lightweight local activity log, keyed by YYYY-MM-DD */
export interface History {
  done: Record<string, number>
  focus: Record<string, number>
}

export interface Banner {
  id: string
  kind: 'task' | 'eod' | 'birthday' | 'info'
  title: string
  body: string
  taskId?: string
}

export type ListIcon = 'briefcase' | 'heart' | 'activity' | 'book' | 'home' | 'cart' | 'plane' | 'star'

export interface TaskList {
  id: string
  name: string
  color: string
  icon: ListIcon
}

export type Tab = 'today' | 'upcoming' | 'tasks' | 'focus' | 'settings'

export type Route =
  | { name: 'task'; id: string }
  | { name: 'calendar' }
  | { name: 'lists' }
  | { name: 'list'; id: string }
  | { name: 'analytics' }
  | { name: 'search' }
  | { name: 'states' }
  | { name: 'profile' }
  | { name: 'birthdays' }

export type Sheet =
  | { type: 'create'; due?: number | null; listId?: string }
  | { type: 'filter' }
  | { type: 'focus-task' }
  | { type: 'new-list' }
  | { type: 'edit-profile' }
  | { type: 'birthday'; id?: string }
  | { type: 'eod-review' }
  | { type: 'daily-reset' }

export type Dialog =
  | { type: 'delete'; taskId: string }
  | { type: 'clear-completed' }
  | { type: 'reset' }
  | { type: 'focus-done' }
  | { type: 'delete-birthday'; id: string }
  | { type: 'cleanup-samples' }
  | { type: 'import-local'; tasks: number }
  | { type: 'sign-out' }

export type FocusMode = 'focus' | 'short' | 'long'

export interface FocusState {
  mode: FocusMode
  /** seconds left while paused */
  remaining: number
  running: boolean
  /** epoch ms when the running session ends — the source of truth while running */
  endsAt?: number
  sessions: number
  taskId?: string
  sound: 'none' | 'rain' | 'forest' | 'cafe'
}

export type ThemeMode = 'light' | 'dark' | 'system'

export interface Settings {
  themeMode: ThemeMode
  notifications: boolean
  /** minutes before due time */
  reminderOffset: number
  dailySummary: boolean
  /** evening check-in for unfinished tasks */
  eodReminder: boolean
  eodTime: string
  birthdayReminders: boolean
  dailyQuote: boolean
  weekStart: 'monday' | 'sunday'
  timeFormat: '12h' | '24h'
  haptics: boolean
  reduceMotion: boolean
  dailyGoal: number
  focusMinutes: number
}

export type SortKey = 'smart' | 'due' | 'priority' | 'list'

export type AuthView = 'signin' | 'signup' | 'verify' | 'forgot' | 'forgot-sent' | 'reset' | 'reset-done' | 'link-error'
