import { useEffect, useState } from 'react'
import { useStore, type State } from './store'
import { dayKey, nextBirthday, timeLabel, today, uid } from './data'
import type { Banner } from './types'

interface Ev {
  key: string
  at: number
  /** how late an event may still be delivered (ms) */
  grace: number
  banner: Banner
}

const at = (hhmm: string, minus = 0) => {
  const [h, m] = hhmm.split(':').map(Number)
  const d = today()
  d.setHours(h, m - minus, 0, 0)
  return d.getTime()
}
const endOfDay = () => today().getTime() + 86400000 - Date.now()

/**
 * Collect today's candidate notifications from current state. Because this is
 * derived, completed / deleted / rescheduled / dismissed tasks simply drop out —
 * nothing stale is ever delivered. Android: one exact alarm per event via
 * AlarmManager.setExactAndAllowWhileIdle, re-planned on data change.
 */
export function collectEvents(s: State): Ev[] {
  const st = s.settings
  if (!st.notifications) return []
  const k = dayKey()
  const h24 = st.timeFormat === '24h'
  const ev: Ev[] = []

  for (const t of s.tasks) {
    if (t.done || !t.reminder || !t.time || t.due !== 0) continue
    ev.push({
      key: `t:${t.id}:${k}:${t.time}:${st.reminderOffset}`,
      at: at(t.time, st.reminderOffset),
      grace: 60 * 60000,
      banner: { id: uid(), kind: 'task', title: t.title, body: st.reminderOffset ? `Starts at ${timeLabel(t.time, h24)} · in ${st.reminderOffset} min` : `Due now · ${timeLabel(t.time, h24)}`, taskId: t.id },
    })
  }

  if (st.eodReminder) {
    const open = s.tasks.filter((t) => !t.done && t.due === 0 && t.eodDismissed !== k)
    if (open.length)
      ev.push({
        key: `eod:${k}`,
        at: at(st.eodTime),
        grace: endOfDay(),
        banner: { id: uid(), kind: 'eod', title: 'Wrap up your day', body: `${open.length} ${open.length === 1 ? 'task is' : 'tasks are'} still open. Move ${open.length === 1 ? 'it' : 'them'} to tomorrow or pick a date.` },
      })
  }

  if (st.birthdayReminders) {
    for (const b of s.birthdays) {
      if (!b.notify) continue
      const nb = nextBirthday(b)
      const y = nb.date.getFullYear()
      const first = b.name.split(' ')[0]
      if (nb.inDays === 0)
        ev.push({ key: `b:${b.id}:${y}:day`, at: at('09:00'), grace: endOfDay(), banner: { id: uid(), kind: 'birthday', title: `It’s ${first}’s birthday`, body: nb.turns ? `${first} turns ${nb.turns} today. Send a little love.` : 'Send a little love today.' } })
      else if (b.advance && nb.inDays === b.advance)
        ev.push({ key: `b:${b.id}:${y}:adv${b.advance}`, at: at('09:00'), grace: endOfDay(), banner: { id: uid(), kind: 'birthday', title: `${first}’s birthday is coming up`, body: `${b.advance === 1 ? 'Tomorrow' : `In ${b.advance} days`} · ${nb.date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}` } })
    }
  }
  return ev
}

/** System notification when the app is in the background; fails silently. */
function deliverSystem(b: Banner, tag: string) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !document.hidden) return
    new Notification(b.title, { body: b.body, tag, icon: '/icons/icon-192.png' })
  } catch {
    /* unsupported or blocked — the in-app banner still shows */
  }
}

/**
 * Single-timer scheduler: deliver anything due, then sleep until the next
 * event (or midnight, to roll the day). No polling loops.
 */
export function useReminderEngine() {
  const { state, dispatch } = useStore()
  const [tick, setTick] = useState(0)
  const active = !state.isStatic && state.stage === 'app'

  useEffect(() => {
    if (!active) return
    if (dayKey() !== state.day) {
      dispatch({ type: 'rollDay' })
      return
    }
    const now = Date.now()
    const fired = new Set(state.notified)
    const events = collectEvents(state).filter((e) => !fired.has(e.key))
    const due = events.filter((e) => e.at <= now && now - e.at <= e.grace).sort((a, b) => b.at - a.at)
    if (due.length) {
      // Deliver only the most relevant one; mark all due as handled — no bursts.
      deliverSystem(due[0].banner, due[0].key)
      dispatch({ type: 'notified', keys: due.map((e) => e.key), banner: due[0].banner })
      return
    }
    const next = events.filter((e) => e.at > now).sort((a, b) => a.at - b.at)[0]
    const midnight = today().getTime() + 86400000 + 1000
    const wait = Math.min(next ? next.at - now : Infinity, midnight - now, 6 * 3600000)
    const t = setTimeout(() => setTick((n) => n + 1), Math.max(1000, wait))
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, tick, state.tasks, state.birthdays, state.settings, state.notified, state.day])
}

export type NotifyPermission = 'granted' | 'denied' | 'default' | 'unsupported'
export const notifyPermission = (): NotifyPermission => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
export async function requestNotify(): Promise<NotifyPermission> {
  try {
    if (typeof Notification === 'undefined') return 'unsupported'
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}
