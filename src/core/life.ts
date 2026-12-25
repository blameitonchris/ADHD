import {
  type Data,
  type Letter,
  type Experiment,
  type Routine,
  type Area,
  type Item,
  blank,
} from './model'
import { dayOf, shift, localDate } from './time'
import { onDay } from './schedule'
import { begin } from './timer'

export function assign(areas: Area[], area: string, key: 'groups' | 'categories', value: string) {
  return areas.map((a) => ({
    ...a,
    [key]: [...a[key].filter((v) => v !== value), ...(a.id === area ? [value] : [])],
  }))
}
export function areaOf(d: Data, group: string | null, category: string) {
  const areas = d.life.areas
  const linked = group && areas.find((a) => a.groups.includes(group))
  if (linked) return linked.id
  const projects = d.projects.filter((p) => group && p.groups.includes(group))
  const mapped = areas.filter((a) => projects.some((p) => a.groups.includes(p.id)))
  if (mapped.length) return mapped.length === 1 ? mapped[0].id : ''
  return areas.find((a) => a.categories.includes(category))?.id ?? ''
}
// Attribute each recorded instant once. Elapsed time is placed at the end of a session.
export function balance(d: Data, day: string, days: number) {
  const from = +localDate(shift(day, 1 - days), '00:00'),
    to = +localDate(shift(day, 1), '00:00')
  const rows = new Map(
    [...d.life.areas.map((a) => a.id), ''].map((id) => [id, { actual: 0, planned: 0 }]),
  )
  for (let i = 0; i < days; i++)
    for (const item of onDay(d, shift(day, -i))) {
      if (item.status !== 'Postponed' && item.status !== 'Skipped')
        rows.get(areaOf(d, item.group, item.task.category))!.planned += item.task.minutes * 60000
    }
  let cursor = from,
    total = 0
  const ranges = d.sessions
    .filter((s) => s.ms > 0 && s.end > from && s.end - s.ms < to)
    .sort((a, b) => a.end - a.ms - (b.end - b.ms) || a.end - b.end)
  for (const s of ranges) {
    const end = Math.min(to, s.end),
      ms = Math.max(0, end - Math.max(cursor, s.end - s.ms))
    cursor = Math.max(cursor, end)
    rows.get(areaOf(d, s.group, s.category))!.actual += ms
    total += ms
  }
  return [...rows].map(([id, row]) => ({
    id,
    ...row,
    percent: total ? (100 * row.actual) / total : 0,
  }))
}
export function after(day: string, n: number, months: boolean) {
  if (!months) return shift(day, n)
  const date = localDate(day),
    orig = date.getDate()
  date.setDate(1)
  date.setMonth(date.getMonth() + n)
  date.setDate(Math.min(orig, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()))
  return dayOf(date)
}
export function anniversary(date: string, today: string) {
  const year = Math.max(+date.slice(0, 4), +today.slice(0, 4))
  const next = (y: number) => after(date, (y - Number(date.slice(0, 4))) * 12, true)
  return next(year) < today ? next(year + 1) : next(year)
}
export function ready(d: Data, l: Letter, day: string) {
  return l.day
    ? l.day <= day
    : !!d.projects
        .find((p) => p.id === l.project)
        ?.milestones.some((m) => m.id === l.milestone && m.done)
}
export function findings(x: Experiment) {
  const tried = x.checks.filter((c) => c.tried)
  return {
    days: new Set(tried.map((c) => dayOf(new Date(c.at)))).size,
    helpful: tried.filter((c) => c.help === 'Yes').length,
    count: tried.length,
  }
}
export function routineTask(r: Routine, day: string, short = false) {
  const steps = r.steps.filter((s) => !short || s.essential)
  return {
    ...blank(day),
    title: r.name,
    category: r.category,
    minutes: steps.reduce((n, s) => n + (s.minutes ?? 1), 0),
    notes: r.description,
    steps: steps.map((s) => ({ id: s.id, title: s.title, minutes: s.minutes ?? 1, done: false })),
  }
}
export function guideTimer(r: Routine, short: boolean, at: number, item?: Item) {
  const t = routineTask(r, dayOf(new Date(at)), short)
  return {
    ...begin(r.name, t.minutes * 60000, at, item),
    group: r.id,
    category: r.category,
    guide: {
      routine: r.id,
      short,
      since: 0,
      steps: r.steps
        .filter((s) => !short || s.essential)
        .map((s) => ({
          ...s,
          result: item?.task.steps.some((x) => x.id === s.id && x.done)
            ? ('Done' as 'Done' | 'Skipped')
            : undefined,
        })),
    },
  }
}
