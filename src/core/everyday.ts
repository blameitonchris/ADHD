import {busyFor} from './calendar'
import type { Data, Item } from './model'
import { dayOf, shift, monday, localDate } from './time'
import { onDay, occurrence, openItem, starts, ends } from './schedule'
import { stats } from './insights'
export function rescue(d: Data) {
  const last = d.timer ?? d.sessions[0]
  const key = last?.key
  const item = key
    ? (d.changes.find((i) => i.key === key && !i.deleted) ??
      onDay(d, key.slice(-10)).find((i) => i.key === key))
    : undefined
  const note = d.entries.find((n) =>
    last?.group ? n.group === last.group : last ? n.title === last.title : true,
  )
  return { last, item, note }
}
export function estimate(d: Data, group: string) {
  const rows = d.sessions.filter(
    (s) =>
      s.group === group &&
      !s.step &&
      s.focused !== false &&
      s.outcome === 'Completed' &&
      s.ms > 0 &&
      s.ms <= 86400000,
  )
  // Legacy records have no timer flag. Use only spans that differ from manually backdated durations.
  const times = rows
    .filter((s) => s.focused || s.end - s.start !== s.ms)
    .map((s) => s.ms / 60000)
    .sort((a, b) => a - b)
  const middle = (v: number[]) =>
    (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2
  if (times.length < 3) return null
  const m = middle(times),
    valid = times.filter((n) => n >= m / 2 && n <= m * 2)
  if (valid.length < 3) return null
  const median = middle(valid)
  return { median: Math.round(median), minutes: Math.ceil(median / 5) * 5, count: valid.length }
}
export function budget(d: Data, day: string) {
  const wake = d.prefs.wake ?? '07:00',
    sleep = d.prefs.sleep ?? '23:00'
  const start = +localDate(day, wake),
    end = +localDate(sleep <= wake ? shift(day, 1) : day, sleep)
  const items = [-1, 0, 1]
    .flatMap((n) => [...onDay(d, shift(day, n)), ...busyFor(d, shift(day, n))])
    .filter((i) => i.status !== 'Skipped' && i.status !== 'Postponed')
  const timed = items.filter((i) => i.task.time && starts(i) < end && ends(i) > start)
  const anytime = items.filter((i) => !i.task.time && i.task.day === day)
  const kind = (i: Item) =>
    i.task.fixed ? 'Fixed' : ['rest', 'break'].includes(i.task.category) ? 'Breaks' : 'Flexible'
  const totals = { Fixed: 0, Breaks: 0, Flexible: 0, Free: 0 }
  const points = [
    ...new Set([
      start,
      end,
      ...timed.flatMap((i) => [Math.max(start, starts(i)), Math.min(end, ends(i))]),
    ]),
  ].sort((a, b) => a - b)
  let overlap = 0
  const conflicts = new Set<string>()
  for (let n = 1; n < points.length; n++) {
    const from = points[n - 1],
      active = timed.filter((i) => starts(i) <= from && ends(i) > from)
    const len = (points[n] - from) / 60000
    if (active.length > 1) {
      overlap += len
      active.forEach((i) => conflicts.add(i.key))
    }
    const bucket = active.some((i) => i.task.fixed)
      ? 'Fixed'
      : active.some((i) => kind(i) === 'Breaks')
        ? 'Breaks'
        : active.length
          ? 'Flexible'
          : 'Free'
    totals[bucket] += len
  }
  const capacity = (end - start) / 60000
  const demand =
    timed.reduce(
      (sum, i) => sum + (Math.min(end, ends(i)) - Math.max(start, starts(i))) / 60000,
      0,
    ) + anytime.reduce((sum, i) => sum + i.task.minutes, 0)
  return {
    totals,
    overlap,
    conflicts,
    capacity,
    demand,
    timed,
    anytime,
    kind,
    actual: stats(d, day, 1).actual,
  }
}
export function week(d: Data, end: string) {
  const s = stats(d, end, 7)
  return {
    ...s,
    milestones: d.projects.flatMap((p) =>
      p.history
        .filter((h) => h.text.startsWith('Reached · ') && s.dates.includes(dayOf(new Date(h.at))))
        .map((h) => p.title + ' · ' + h.text),
    ),
    completedItems: s.dates
      .flatMap((day) => onDay(d, day))
      .filter((i) => !openItem(i) && i.status === 'Completed'),
  }
}

// Find each series' next available date without expanding the whole calendar.
export function nextFixed(d: Data, now: number) {
  const changed = new Set(d.changes.map((i) => i.key))
  const today = dayOf(new Date(now))
  const candidates = d.changes.filter(
    (i) => !i.deleted && i.task.fixed && openItem(i) && starts(i) >= now,
  )
  for (const s of d.series) {
    if (!s.task.fixed) continue
    if (!s.days.length) {
      const item = occurrence(s, s.task.day)
      if (!changed.has(item.key) && starts(item) >= now) candidates.push(item)
      continue
    }
    const base = monday(s.task.day)
    const weeks = Math.max(
      0,
      Math.round((+localDate(monday(today)) - +localDate(base)) / 604800000),
    )
    for (const weekday of s.days) {
      let date = shift(base, Math.ceil(weeks / s.every) * s.every * 7 + ((weekday + 6) % 7))
      while (!s.until || date <= s.until) {
        const item = occurrence(s, date)
        if (date >= s.task.day && starts(item) >= now && !changed.has(item.key)) {
          candidates.push(item)
          break
        }
        const next = shift(date, 7 * s.every)
        if (next <= date || !Number.isFinite(+localDate(next))) break
        date = next
      }
    }
  }
  const fixed = candidates.sort((a, b) => starts(a) - starts(b))[0]
  return { fixed, limit: fixed ? Math.floor((starts(fixed) - now) / 60000) : 0 }
}
