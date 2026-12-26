import {busyFor} from './calendar'
import {
  newLife,
  newJourney,
  newCompanion,
  blank,
  newSeries,
  type Item,
  type Data,
  type Series,
  type Category,
  type Task,
  type Energy,
  levels,
} from './model'
import { dayOf, nowMinute, shift, wall, localDate, monday } from './time'

export const categories: Category[] = [
  { id: 'general', name: 'Personal', icon: 'leaf', color: '#397356' },
  { id: 'health', name: 'Wellness', icon: 'run', color: '#387867' },
  { id: 'pets', name: 'Pet care', icon: 'dog', color: '#a16326' },
  { id: 'create', name: 'Creative', icon: 'art', color: '#985782' },
  { id: 'learn', name: 'Learning', icon: 'book', color: '#4769a3' },
  { id: 'work', name: 'Work', icon: 'work', color: '#576499' },
  { id: 'home', name: 'Home', icon: 'home', color: '#a65736' },
  { id: 'break', name: 'Break', icon: 'coffee', color: '#946026' },
  { id: 'food', name: 'Meals', icon: 'food', color: '#b15c36' },
  { id: 'care', name: 'Self-care', icon: 'heart', color: '#ad5262' },
  { id: 'rest', name: 'Rest', icon: 'moon', color: '#6a5c99' },
]
export function initial(samples = true, now = new Date()): Data {
  const data: Data = {
    version: 3,
    companion: newCompanion(),
    life: newLife(),
    journey: newJourney(),
    thoughts: [],
    projects: [],
    categories,
    prefs: {
      name: '',
      theme: 'Light',
      large: false,
      reduce: false,
      motivation: true,
      reminders: true,
      push: false,
      sound: false,
      quiet: false,
      from: '22:00',
      to: '07:00',
      interval: 0,
      warning: true,
      transition: false,
      insights: true,
      setup: false,
    },
    series: [],
    changes: [],
    sessions: [],
    entries: [],
    timer: null,
    notices: [],
    energy: null,
  }
  if (samples) {
    const day = dayOf(now),
      base = Math.floor(nowMinute(now) / 15) * 15
    const rows: [string, string, number, number, Energy][] = [
      [now.getHours() < 12 ? 'Morning routine' : 'Coffee break', 'break', 20, -105, 'Low'],
      ['Workout', 'health', 60, -75, 'High'],
      ['Walk the dog', 'pets', 30, 0, 'Medium'],
      ['Practice French', 'learn', 30, 30, 'Medium'],
      ['Painting', 'create', 45, 75, 'Low'],
      ['Cook dinner', 'food', 45, 135, 'Medium'],
      ['Wind down', 'rest', 20, 210, 'Low'],
    ]
    rows.forEach(([title, category, minutes, offset, energy], i) => {
      const start = base + offset
      const s = newSeries({
        ...blank(day),
        title,
        category,
        minutes,
        time: start < 0 || start >= 1440 ? null : wall(start),
        sample: true,
        energy,
      })
      data.series.push(s)
      if (i < 2) data.changes.push({ ...occurrence(s, day), status: 'Completed' })
    })
  }
  return data
}
export function removeSamples(d: Data): Partial<Data> {
  return {
    series: d.series.filter((s) => !s.task.sample),
    changes: d.changes.filter((c) => !c.task.sample),
  }
}
export function occurs(s: Series, day: string) {
  if (day < s.task.day || (s.until && s.until < day)) return false
  if (!s.days.length) return day === s.task.day
  const weeks = Math.round((+localDate(monday(day)) - +localDate(monday(s.task.day))) / 604800000)
  return weeks % s.every === 0 && s.days.includes(localDate(day).getDay())
}
export function occurrence(s: Series, day: string): Item {
  return {
    key: s.id + '_' + day,
    source: s.id,
    group: s.group,
    task: { ...s.task, day },
    status: 'Planned',
  }
}
export function onDay(d: Data, day: string) {
  const rows = allOccurrences(d, day)
  if (!d.journey.outings.length) return rows
  // Suppress only flexible stops covered by a visible outing on this date.
  const hidden = new Set<string>()
  const estimates = new Map<string, number>()
  for (const outing of d.journey.outings) {
    const booking = rows.find(
      (i) =>
        i.source === outing.series &&
        i.group === outing.id &&
        !['Skipped', 'Postponed'].includes(i.status),
    )
    if (!booking) continue
    let returned = 0
    for (const stop of outing.stops) {
      const key = d.journey.errands.find((e) => e.id === stop)?.key
      if (!key) continue
      const item = rows.find((i) => i.key === key)
      if (!item || item.task.fixed || item.key === d.timer?.key) continue
      if (
        outing.status === 'Finished' &&
        (!outing.completed.includes(stop) || item.status !== 'Completed')
      )
        returned += item.task.minutes
      else hidden.add(key)
    }
    // Subtract separately visible tasks from the displayed booking, keeping travel.
    if (returned) estimates.set(booking.key, Math.max(0, booking.task.minutes - returned))
  }
  return rows
    .filter((i) => !hidden.has(i.key) && estimates.get(i.key) !== 0)
    .map((i) =>
      estimates.has(i.key) ? { ...i, task: { ...i.task, minutes: estimates.get(i.key)! } } : i,
    )
}
export function allOccurrences(d: Data, day: string) {
  const exceptions = new Set(d.changes.map((c) => c.key))
  const generated = d.series
    .filter((s) => occurs(s, day))
    .map((s) => occurrence(s, day))
    .filter((c) => !exceptions.has(c.key))
  const changed = d.changes.filter((c) => !c.deleted && c.task.day === day)
  return [...generated, ...changed].sort(
    (a, b) =>
      (a.task.time ?? '99').localeCompare(b.task.time ?? '99') ||
      ['High', 'Normal', 'Low'].indexOf(a.task.priority) -
        ['High', 'Normal', 'Low'].indexOf(b.task.priority),
  )
}
export const openItem = (i: Item) => i.status === 'Planned' || i.status === 'Partial'
export const putItem = (d: Data, i: Item) => [...d.changes.filter((x) => x.key !== i.key), i]
export const starts = (i: Item) => +localDate(i.task.day, i.task.time ?? '00:00')
export const ends = (i: Item) => starts(i) + i.task.minutes * 60000
export function overlaps(d: Data, t: Task, key?: string) {
  if (!t.time) return []
  const start = +localDate(t.day, t.time)
  return [-1, 0, 1]
    .flatMap((delta) => [...onDay(d, shift(t.day, delta)), ...busyFor(d, shift(t.day, delta))])
    .filter(
      (i) =>
        i.key !== key &&
        i.task.time &&
        openItem(i) &&
        starts(i) < start + t.minutes * 60000 &&
        ends(i) > start,
    )
}
export function agenda(d: Data, now: number) {
  const today = dayOf(new Date(now))
  const rows = onDay(d, today)
  const open = rows.filter(openItem)
  const previous = onDay(d, shift(today, -1)).filter(
    (i) => i.task.time && openItem(i) && ends(i) > now,
  )
  const timed = [...previous, ...open, ...onDay(d, shift(today, 1)).filter(openItem)].filter(
    (i) => i.task.time,
  )
  const live = timed
    .filter((i) => starts(i) <= now && now < ends(i))
    .sort((a, b) => Number(b.task.fixed) - Number(a.task.fixed) || starts(b) - starts(a))
  const current =
    live[0] ??
    open.find((i) => i.task.time && starts(i) > now) ??
    open.find((i) => !i.task.time) ??
    open[0]
  const next = timed.find(
    (i) => starts(i) > now && i.key !== (d.timer?.key ?? (d.timer ? null : current?.key)),
  )
  return { today, rows, open, current, next, live }
}
export function windowBeforeFixed(d: Data, now: number) {
  const day = dayOf(new Date(now))
  const fixed = [-1, 0, 1]
    .flatMap((n) => onDay(d, shift(day, n)))
    .find((i) => openItem(i) && i.task.fixed && ends(i) > now)
  return { fixed, limit: fixed ? Math.max(0, Math.floor((starts(fixed) - now) / 60000)) : 1440 }
}
export function guidance(d: Data, now: number) {
  const { fixed, limit } = windowBeforeFixed(d, now)
  const { open } = agenda(d, now)
  if (fixed && limit === 0) return 'Your fixed activity is underway. Everything else can wait.'
  if (fixed && limit <= 120) return 'You have ' + limit + ' min before ' + fixed.task.title + '.'
  if (d.timer) return 'One thing at a time. Pause whenever you need.'
  if (open.some((i) => i.status === 'Partial'))
    return 'Pick up where you left off, one small step at a time.'
  if (open.length > 4) return 'Plans changed? Reset my day can help you rearrange things.'
  return open.length
    ? 'One thing at a time. Choose a comfortable pace.'
    : 'Want to make a little time for something you enjoy?'
}
export function suggest(items: Item[], level: Energy, available: number) {
  return items
    .filter(
      (i) =>
        openItem(i) &&
        !i.task.fixed &&
        (!i.task.energy || levels.indexOf(i.task.energy) <= levels.indexOf(level)) &&
        i.task.minutes <= available,
    )
    .sort((a, b) => {
      const rank = ['High', 'Normal', 'Low']
      const priority = rank.indexOf(a.task.priority) - rank.indexOf(b.task.priority)
      const effort = levels.indexOf(b.task.energy ?? 'Low') - levels.indexOf(a.task.energy ?? 'Low')
      return (
        priority ||
        (level === 'High'
          ? effort || b.task.minutes - a.task.minutes
          : a.task.minutes - b.task.minutes)
      )
    })
}

export type Choice = { action: 'Fit' | 'Postpone' | 'Skip'; minutes: number }
export function replan(
  d: Data,
  now: Date,
  order: Item[],
  choices: Record<string, Choice>,
  gap = 0,
  until = '00:00',
) {
  const today = dayOf(now)
  const locked = (i: Item) => i.task.fixed || i.key === d.timer?.key
  const busy = [-1, 0, 1]
    .flatMap((n) => [...onDay(d, shift(today, n)), ...busyFor(d, shift(today, n))])
    .filter((i) => openItem(i) && i.task.time && locked(i))
    .sort((a, b) => starts(a) - starts(b))
  let cursor = +localDate(today, wall(nowMinute(now))) + (now.getSeconds() ? 60000 : 0)
  if (d.timer?.running != null)
    cursor = Math.max(cursor, d.timer.running + d.timer.plan - d.timer.bank)
  cursor = Math.ceil(cursor / 60000) * 60000
  const buffer = gap * 60000
  const stop = +localDate(until === '00:00' ? shift(today, 1) : today, until)
  if (d.timer) cursor += buffer
  return order
    .filter((i) => openItem(i) && !locked(i) && i.task.day === today)
    .map((i) => {
      const { action, minutes } = choices[i.key]
      if (action !== 'Fit')
        return { ...i, status: action === 'Skip' ? ('Skipped' as const) : ('Postponed' as const) }
      let candidate = cursor
      for (const block of busy) {
        if (
          ends(block) + buffer > candidate &&
          starts(block) < candidate + minutes * 60000 + buffer
        )
          candidate = ends(block) + buffer
      }
      const fits = candidate + minutes * 60000 <= stop
      const time = fits ? wall(nowMinute(new Date(candidate))) : null
      if (fits) cursor = candidate + minutes * 60000 + buffer
      return { ...i, task: { ...i.task, minutes, time, reminder: time ? i.task.reminder : null } }
    })
}
export function postponeCopy(i: Item, day: string) {
  return newSeries(
    { ...i.task, day: shift(day, 1), fixed: false, time: null, reminder: null },
    i.group,
  )
}
