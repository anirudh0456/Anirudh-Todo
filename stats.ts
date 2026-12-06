import { dateFromOffset, dayKey, fmt } from './data'
import type { History, Task } from './types'

/** Day keys for the last n days, oldest first (offset 0 = today) */
export const lastDays = (n: number, endOffset = 0) => Array.from({ length: n }, (_, i) => dayKey(dateFromOffset(endOffset - (n - 1 - i))))

const sum = (h: Record<string, number>, keys: string[]) => keys.reduce((a, k) => a + (h[k] ?? 0), 0)

export function weekStats(h: History) {
  const thisWeek = lastDays(7)
  const prevWeek = lastDays(7, -7)
  const done = sum(h.done, thisWeek)
  const prev = sum(h.done, prevWeek)
  const focus = sum(h.focus, thisWeek)
  const prevFocus = sum(h.focus, prevWeek)
  return {
    done,
    prev,
    trend: prev ? Math.round(((done - prev) / prev) * 100) : 0,
    focus,
    focusTrend: prevFocus ? Math.round(((focus - prevFocus) / prevFocus) * 100) : 0,
    avg: done / 7,
    days: thisWeek.map((k) => h.done[k] ?? 0),
    labels: thisWeek.map((_, i) => fmt(dateFromOffset(i - 6), { weekday: 'narrow' })),
  }
}

export function monthStats(h: History) {
  const weeks = [3, 2, 1, 0].map((w) => lastDays(7, -w * 7))
  const days = lastDays(28)
  return { done: sum(h.done, days), avg: sum(h.done, days) / 28, weeks: weeks.map((k) => sum(h.done, k)), focus: sum(h.focus, days) }
}

/** Consecutive days with at least one completion, ending today (or yesterday if today is empty) */
export function streak(h: History) {
  let n = 0
  let o = (h.done[dayKey()] ?? 0) > 0 ? 0 : -1
  while ((h.done[dayKey(dateFromOffset(o))] ?? 0) > 0) {
    n++
    o--
  }
  return n
}

/** Most productive weekday over the last 8 weeks */
export function bestWeekday(h: History) {
  const totals = Array(7).fill(0)
  const counts = Array(7).fill(0)
  lastDays(56).forEach((k, i) => {
    const wd = dateFromOffset(i - 55).getDay()
    totals[wd] += h.done[k] ?? 0
    counts[wd]++
  })
  const avgs = totals.map((t, i) => (counts[i] ? t / counts[i] : 0))
  const overall = avgs.reduce((a, b) => a + b, 0) / 7 || 1
  const best = avgs.indexOf(Math.max(...avgs))
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  return { name: names[best], avg: avgs[best], lift: Math.round((avgs[best] / overall - 1) * 100), avgs }
}

export const focusSeries = (h: History, n = 14) => lastDays(n).map((k) => h.focus[k] ?? 0)
export const totalDone = (h: History) => Object.values(h.done).reduce((a, b) => a + b, 0)
export const totalFocus = (h: History) => Object.values(h.focus).reduce((a, b) => a + b, 0)

export const mostPostponed = (tasks: Task[], n = 3) =>
  tasks
    .filter((t) => !t.done && (t.postponed ?? 0) > 0)
    .sort((a, b) => (b.postponed ?? 0) - (a.postponed ?? 0))
    .slice(0, n)

export const heat = (h: History) => lastDays(84).map((k) => h.done[k] ?? 0)

export const fmtMinutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`)
