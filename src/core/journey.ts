import {
  type Data,
  type Entry,
  type Errand,
  type Outing,
  type Item,
  blank,
  newSeries,
} from './model'
import { allOccurrences, openItem, putItem } from './schedule'
import { dayOf, spent } from './time'
import { ready } from './life'
export function put<T extends { id: string }>(list: T[], item: T) {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item]
}
export function linked(d: Data, key: string | null) {
  if (!key) return
  const changed = d.changes.find((i) => i.key === key)
  return changed
    ? changed.deleted
      ? undefined
      : changed
    : allOccurrences(d, key.slice(-10)).find((i) => i.key === key)
}
export function stopInfo(d: Data, e: Errand) {
  const i = linked(d, e.key)
  return {
    ...e,
    name: i?.task.title ?? e.name,
    minutes: i?.task.minutes ?? e.minutes,
    priority: i?.task.priority ?? e.priority,
    category: i?.task.category ?? e.category,
    done: i ? i.status === 'Completed' : e.done,
  }
}
export function stops(d: Data, o: Outing) {
  return o.stops.map((id) =>
    stopInfo(
      d,
      d.journey.errands.find((e) => e.id === id)!,
    ),
  )
}
export function totalMinutes(list: Errand[]) {
  return list.reduce((n, e) => n + e.minutes + e.travel, 0)
}
export function bundles(list: Errand[]) {
  const groups = new Map<string, Errand[]>()
  for (const e of list.filter((e) => !e.done)) {
    const place = e.place
      .trim()
      .toLowerCase()
      .replace(/[\s.,-]+/g, ' ')
    for (const reason of [
      place && 'Destination · ' + place,
      e.deadline && 'Deadline · ' + e.deadline,
      e.category !== 'general' && 'Category · ' + e.category,
    ]) {
      if (!reason) continue
      const rows = groups.get(reason) ?? []
      rows.push(e)
      groups.set(reason, rows)
    }
  }
  return [...groups]
    .filter(([, v]) => v.length > 1)
    .sort((a, b) => b[1].length - a[1].length || totalMinutes(a[1]) - totalMinutes(b[1]))
}
export function scheduleTrip(d: Data, o: Outing, day: string, time: string, remind: boolean) {
  if (d.series.some((s) => s.id === o.series))
    throw Error('This outing already has a Planner activity.')
  const list = stops(d, o),
    minutes = totalMinutes(list)
  if (!list.length || minutes > 1440) throw Error('Choose stops totaling at most 24 hours.')
  for (const e of list) {
    const i = linked(d, e.key)
    if (
      e.key &&
      (!i || !openItem(i) || i.task.fixed || i.task.day !== day || i.key === d.timer?.key)
    )
      throw Error(
        'Linked stops must be open, flexible activities on this date, outside active focus.',
      )
  }
  const plan = newSeries(
    {
      ...blank(day),
      title: o.name,
      minutes,
      time,
      reminder: remind ? 10 : null,
      priority: list.some((e) => e.priority === 'High') ? 'High' : 'Normal',
    },
    o.id,
  )
  return {
    series: [...d.series, plan],
    journey: { ...d.journey, outings: put(d.journey.outings, { ...o, series: plan.id }) },
  }
}
export function markStop(d: Data, e: Errand, done: boolean) {
  const item = linked(d, e.key)
  return {
    journey: { ...d.journey, errands: put(d.journey.errands, { ...e, done }) },
    changes: item ? putItem(d, { ...item, status: done ? 'Completed' : 'Planned' }) : d.changes,
  }
}
export function endTrip(d: Data, o: Outing) {
  const completed = stops(d, o)
    .filter((e) => e.done)
    .map((e) => e.id)
  const plan = d.series.find((s) => s.id === o.series && s.group === o.id)
  const item = plan && linked(d, plan.id + '_' + plan.task.day)
  const changes = item && openItem(item) ? putItem(d, { ...item, status: 'Completed' }) : d.changes
  return {
    changes,
    journey: {
      ...d.journey,
      outings: put(d.journey.outings, { ...o, status: 'Finished' as const, completed }),
    },
  }
}
export function stopFrom(item: Item, id: string): Errand {
  return {
    id,
    key: item.key,
    name: item.task.title,
    priority: item.task.priority,
    category: item.task.category,
    minutes: item.task.minutes,
    done: item.status === 'Completed',
    description: '',
    place: '',
    address: '',
    deadline: null,
    shopping: '',
    notes: '',
    travel: 0,
  }
}
export type Memory = {
  id: string
  title: string
  kind: string
  text: string
  media: Entry['media']
  day?: string
}
export function memories(d: Data, day: string) {
  const records: Memory[] = []
  for (const n of d.entries)
    records.push({
      id: 'note:' + n.id,
      title: n.title || n.text.slice(0, 60) || 'Attachment',
      kind: 'Journal',
      day: dayOf(new Date(n.at)),
      text: n.text,
      media: n.media,
    })
  for (const w of d.journey.wins)
    records.push({
      id: 'win:' + w.id,
      title: w.name,
      kind: 'Win',
      day: w.day,
      text: [w.description, w.text].filter(Boolean).join('\n'),
      media: w.media,
    })
  for (const p of d.projects)
    for (const m of p.milestones.filter((m) => m.done)) {
      const detail = d.journey.maps.find((a) => a.id === p.id)?.details.find((x) => x.id === m.id)
      records.push({
        id: 'goal:' + p.id + ':' + m.id,
        title: m.title,
        kind: 'Milestone',
        text: [p.title, detail?.description, detail?.notes].filter(Boolean).join('\n'),
        media: detail?.media ?? [],
      })
    }
  for (const i of d.changes)
    if (!i.deleted && i.status === 'Completed' && !d.life.people.some((p) => p.id === i.group))
      records.push({
        id: 'task:' + i.key,
        title: i.task.title,
        kind: 'Completed task',
        day: i.task.day,
        text: 'Completed',
        media: [],
      })
  for (const s of d.sessions)
    records.push({
      id: 'session:' + s.id,
      title: s.title,
      kind: 'Activity',
      day: dayOf(new Date(s.end)),
      text: s.outcome + ' · ' + spent(s.ms),
      media: [],
    })
  for (const l of d.life.letters)
    if (!l.archived && (l.opened !== null || ready(d, l, day)))
      records.push({
        id: 'letter:' + l.id,
        title: l.name,
        kind: 'Future Me',
        text: l.text,
        media: l.media,
      })
  return new Map(records.map((r) => [r.id, r]))
}
export function recap(records: Memory[]) {
  const counts = new Map<string, number>()
  for (const r of records) counts.set(r.kind, (counts.get(r.kind) ?? 0) + 1)
  return [...counts].map(([kind, n]) => kind + ' · ' + n).join('  /  ')
}
export function references(d: Data) {
  const list = new Map<string, string>()
  for (const s of d.companion.strategies)
    list.set('strategy:' + s.id, 'Playbook · ' + s.name + ' — ' + s.description)
  for (const r of d.life.routines)
    list.set(
      'routine:' + r.id,
      'Routine · ' + r.name + ' — ' + r.steps.map((s) => s.title).join(' → '),
    )
  for (const x of d.life.experiments)
    list.set('trial:' + x.id, 'Experiment · ' + x.name + ' — ' + (x.finding || x.idea))
  const p = d.prefs
  if (p.room) list.set('room', 'Focus environment · ' + p.room)
  if (p.pauseMinutes != null) list.set('pause', 'Break preference · ' + p.pauseMinutes + ' min')
  if (p.ritual) list.set('ritual', 'Transition ritual · ' + (p.routine || 'Enabled'))
  if (p.interval) list.set('interval', 'Focus check-in · ' + p.interval + ' min')
  if (p.wake && p.sleep) list.set('day', 'Daily window · ' + p.wake + ' – ' + p.sleep)
  return list
}
