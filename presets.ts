import { SEED_TASKS, LISTS } from '../lib/data'
import type { State } from '../lib/store'

export interface Preset {
  id: string
  name: string
  group: 'Intro' | 'Core' | 'Detail' | 'Overlays & states'
  /** navigation / UI state — safe to apply to the live prototype */
  init: Partial<State>
  /** data overrides for gallery previews only */
  preview?: Partial<State>
}

const app = (p: Partial<State>): Partial<State> => ({ stage: 'app', tab: 'today', stack: [], sheet: null, dialog: null, navDir: 0, ...p })

export const PRESETS: Preset[] = [
  { id: 'splash', name: 'Splash', group: 'Intro', init: { stage: 'splash', stack: [], sheet: null, dialog: null } },
  { id: 'welcome', name: 'Welcome', group: 'Intro', init: { stage: 'welcome', sheet: null, dialog: null } },
  { id: 'signin', name: 'Sign in', group: 'Intro', init: { stage: 'auth', authView: 'signin', sheet: null, dialog: null } },
  { id: 'signup', name: 'Create account', group: 'Intro', init: { stage: 'auth', authView: 'signup', sheet: null, dialog: null } },
  { id: 'verify', name: 'Verify email', group: 'Intro', init: { stage: 'auth', authView: 'verify', sheet: null, dialog: null } },
  { id: 'forgot', name: 'Forgot password', group: 'Intro', init: { stage: 'auth', authView: 'forgot', sheet: null, dialog: null } },
  { id: 'reset-pw', name: 'New password', group: 'Intro', init: { stage: 'auth', authView: 'reset', sheet: null, dialog: null } },
  { id: 'today', name: 'Today', group: 'Core', init: app({ tab: 'today' }) },
  { id: 'upcoming', name: 'Upcoming', group: 'Core', init: app({ tab: 'upcoming' }) },
  { id: 'tasks', name: 'All tasks', group: 'Core', init: app({ tab: 'tasks' }) },
  { id: 'focus', name: 'Focus timer', group: 'Core', init: app({ tab: 'focus' }) },
  { id: 'settings', name: 'Settings', group: 'Core', init: app({ tab: 'settings' }) },
  { id: 'create', name: 'Create task', group: 'Detail', init: app({ tab: 'today', sheet: { type: 'create', due: 0 } }) },
  { id: 'detail', name: 'Task details', group: 'Detail', init: app({ stack: [{ name: 'task', id: SEED_TASKS[0].id }] }) },
  { id: 'calendar', name: 'Calendar', group: 'Detail', init: app({ stack: [{ name: 'calendar' }] }) },
  { id: 'lists', name: 'Custom lists', group: 'Detail', init: app({ tab: 'tasks', stack: [{ name: 'lists' }] }) },
  { id: 'list', name: 'List · Work', group: 'Detail', init: app({ tab: 'tasks', stack: [{ name: 'list', id: 'work' }] }) },
  { id: 'analytics', name: 'Insights', group: 'Detail', init: app({ stack: [{ name: 'analytics' }] }) },
  { id: 'profile', name: 'Profile', group: 'Detail', init: app({ stack: [{ name: 'profile' }] }) },
  { id: 'edit-profile', name: 'Edit profile', group: 'Detail', init: app({ stack: [{ name: 'profile' }], sheet: { type: 'edit-profile' } }) },
  { id: 'birthdays', name: 'Birthdays', group: 'Detail', init: app({ tab: 'settings', stack: [{ name: 'birthdays' }] }) },
  { id: 'daily-reset', name: 'Daily reset', group: 'Overlays & states', init: app({ tab: 'today', sheet: { type: 'daily-reset' } }) },
  { id: 'eod', name: 'Evening check-in', group: 'Overlays & states', init: app({ tab: 'today', sheet: { type: 'eod-review' } }) },
  { id: 'search', name: 'Search', group: 'Overlays & states', init: app({ stack: [{ name: 'search' }] }) },
  { id: 'states', name: 'States & feedback', group: 'Overlays & states', init: app({ tab: 'settings', stack: [{ name: 'states' }] }) },
  { id: 'dialog', name: 'Confirm dialog', group: 'Overlays & states', init: app({ tab: 'today', dialog: { type: 'delete', taskId: SEED_TASKS[2].id } }) },
  { id: 'filter', name: 'Sort sheet', group: 'Overlays & states', init: app({ tab: 'tasks', sheet: { type: 'filter' } }) },
  {
    id: 'empty',
    name: 'Empty list',
    group: 'Overlays & states',
    init: app({ tab: 'tasks', stack: [{ name: 'lists' }] }),
    preview: { lists: [...LISTS, { id: 'travel', name: 'Travel', color: '#5ec2e6', icon: 'plane' }], stack: [{ name: 'list', id: 'travel' }] },
  },
  { id: 'allclear', name: 'All done', group: 'Overlays & states', init: app({ tab: 'today' }), preview: { tasks: SEED_TASKS.map((t) => (t.due === 0 || (t.due !== null && t.due < 0) ? { ...t, done: true } : t)) } },
  { id: 'first-use', name: 'First use (empty)', group: 'Overlays & states', init: app({ tab: 'today' }), preview: { tasks: [], birthdays: [], history: { done: {}, focus: {} }, profile: { name: '', avatar: { kind: 'preset', id: 'sky' }, joined: new Date().toISOString() } } },
]
