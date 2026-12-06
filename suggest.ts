import type { Task } from './types'

const PRI = { high: 30, medium: 18, low: 8, none: 0 }

/**
 * Smart Next — a transparent score, not a black box.
 * priority + urgency (overdue / today / timed soon) + quick-win bonus.
 * Returns the best candidate and a short human reason.
 */
export function suggestNext(tasks: Task[], dismissed: string[], now = new Date()) {
  const mins = now.getHours() * 60 + now.getMinutes()
  const scored = tasks
    .filter((t) => !t.done && !dismissed.includes(t.id) && t.due !== null && t.due <= 1)
    .map((t) => {
      const why: string[] = []
      let s = PRI[t.priority]
      if (t.due! < 0) {
        s += 26
        why.push(t.due === -1 ? 'Overdue since yesterday' : `Overdue ${-t.due!} days`)
      } else if (t.due === 0) {
        s += 14
      } else s -= 10
      if (t.priority === 'high') why.push('high priority')
      if (t.time && t.due === 0) {
        const [h, m] = t.time.split(':').map(Number)
        const diff = h * 60 + m - mins
        if (diff >= 0 && diff <= 120) {
          s += 16
          why.push(`starts in ${diff < 60 ? `${diff} min` : `${Math.round(diff / 60)}h`}`)
        } else if (diff < 0 && diff > -180) {
          s += 8
          why.push('was scheduled earlier today')
        }
      }
      if (t.estimate && t.estimate <= 15) {
        s += 7
        why.push(`quick win · ${t.estimate} min`)
      } else if (t.estimate && t.estimate >= 90) s -= 4
      if (!why.length) why.push(t.due === 0 ? 'Due today' : 'Due tomorrow')
      if (t.estimate && t.estimate > 15) why.push(`about ${t.estimate >= 60 ? `${t.estimate / 60}h` : `${t.estimate} min`}`)
      return { task: t, score: s, reason: capitalize(why.slice(0, 3).join(' · ')) }
    })
    .sort((a, b) => b.score - a.score)
  return scored[0]
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
