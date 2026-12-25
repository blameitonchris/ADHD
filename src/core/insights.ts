import { type Data } from './model'
import { projectTime } from './projects'
import { onDay } from './schedule'
import { dayOf, shift } from './time'

export function stats(d: Data, end: string, days: number) {
  const dates = Array.from({ length: days }, (_, n) => shift(end, n + 1 - days))
  const sessions = d.sessions.filter((s) => dates.includes(dayOf(new Date(s.end))))
  const totals = new Map<string, number>()
  const byDay = new Map<string, number>()
  for (const s of sessions) {
    totals.set(s.category, (totals.get(s.category) ?? 0) + s.ms)
    const date = dayOf(new Date(s.end))
    byDay.set(date, (byDay.get(date) ?? 0) + s.ms)
  }
  const items = dates.flatMap((date) => onDay(d, date))
  const postponed = new Map<string, { title: string; count: number }>()
  for (const session of sessions) {
    if (session.outcome !== 'Postponed' || !session.group || session.step) continue
    const prev = postponed.get(session.group)
    postponed.set(session.group, {
      title: prev?.title ?? session.title,
      count: (prev?.count ?? 0) + 1,
    })
  }
  return {
    projects: d.projects
      .map((p) => ({ id: p.id, title: p.title, ms: projectTime(p, sessions) }))
      .filter((p) => p.ms > 0),
    recordedDays: [...byDay.values()].filter((n) => n > 0).length,
    rest: ['rest', 'break', 'create'].reduce((n, k) => n + (totals.get(k) ?? 0), 0),
    postponed: [...postponed.values()]
      .filter((p) => p.count >= 2)
      .sort((a, b) => b.count - a.count),
    dates,
    byDay,
    totals,
    actual: sessions.reduce((sum, s) => sum + s.ms, 0),
    planned: items.reduce((sum, i) => sum + i.task.minutes, 0),
    completed: items.filter((i) => i.status === 'Completed').length,
    count: items.length,
  }
}
