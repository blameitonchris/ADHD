import { mealLead, mealAlarm } from './nourish'
import type { Data } from './model'
import { ends, agenda, onDay, openItem, starts } from './schedule'
import { dayOf, shift, clock } from './time'
import { lead } from './proactive'
import { anniversary } from './life'
import { quiet } from './quiet'

export type Point = { latitude: number; longitude: number; accuracy: number }
export type Access = {
  notifications: string
  location: string
  microphone: string
  regions: boolean
  model?: boolean
  locked?: boolean
  live?: boolean
  group?: boolean
}
export type NativeRequest = {
  id: string
  body: string
  route: string
  sound: boolean
  at?: number
  region?: Point & { radius: number }
}
export const allowed = (s: string) => ['Allowed', 'Provisional', 'Ephemeral'].includes(s)
export const arrivalLimit = 12
export const validPoint = (p: Point) =>
  Number.isFinite(p.latitude) &&
  Math.abs(p.latitude) <= 90 &&
  Number.isFinite(p.longitude) &&
  Math.abs(p.longitude) <= 180 &&
  Number.isFinite(p.accuracy) &&
  p.accuracy >= 0
export function requests(d: Data, now: number, access: Access) {
  const p = d.prefs,
    byId = new Map<string, NativeRequest>()
  if (!p.reminders || !p.iphoneAlerts || !allowed(access.notifications)) return []
  const body = (text: string) =>
    p.iphoneDetails ? text : 'Open All Days Have Direction to review your reminder.'
  function add(id: string, at: number, text: string, route = 'Planner') {
    if (at <= now || quiet(p, new Date(at))) return
    byId.set(id, { id, at, body: body(text), route, sound: p.sound })
  }
  const today = dayOf(new Date(now)),
    end = shift(today, 14)
  const prep = new Map(d.proactive?.lists.filter((x) => x.notify).map((x) => [x.ref, x]))
  for (let delta = 0; delta <= 15; delta++) {
    const date = shift(today, delta)
    for (const i of onDay(d, date)) {
      const t = i.task
      if (!openItem(i) || !t.time) continue
      const start = starts(i)
      const list = prep.get(i.key)
      if (list) add('prep-' + i.key, start - lead(list) * 60000, 'Prepare for ' + t.title)
      const before = mealLead(d, i.task)
      if (before !== null && i.key !== d.timer?.key) {
        const at = start - before * 60000
        add(
          'plan-' + i.key,
          t.meal ? (mealAlarm(d, i.key, at) ?? at) : at,
          (t.meal ? 'Planned ' + t.meal : t.title) + ' · ' + clock(t.time),
        )
      }
    }
    if (!d.life.disabled.includes('people'))
      for (const person of d.life.people) {
        const at = new Date(date + 'T' + person.time)
        if (
          person.weekday === at.getDay() ||
          (person.notify && person.dates.some((x) => anniversary(x.day, date) === date))
        )
          add('contact-' + person.id + date, +at, 'Connection Keeper follow-up', 'Today')
      }
  }
  const t = d.timer
  if (t && t.running !== null) {
    const start = t.running - t.bank,
      finish = start + t.plan
    add('finish-' + t.id, finish, 'Focus complete · ' + t.title, 'Focus')
    if (p.warning && t.plan > 300000)
      add('warning-' + t.id, finish - 300000, 'Five minutes left · ' + t.title, 'Focus')
    const gap = p.interval * 60000
    if (gap)
      for (let at = start + (Math.floor((now - start) / gap) + 1) * gap; at < finish; at += gap) {
        if (!p.warning || Math.abs(finish - at - 300000) >= 30000)
          add('check-' + t.id + '-' + (at - start), at, 'Focus check-in · ' + t.title, 'Focus')
      }
  }
  const regions: NativeRequest[] = []
  // iOS cannot attach a quiet-hours predicate to a region trigger.
  if (p.arrivals && !p.quiet && access.location === 'Allowed' && access.regions) {
    for (const o of d.journey.outings) {
      if (o.status === 'Finished') continue
      for (const id of o.stops) {
        const stop = d.journey.errands.find((e) => e.id === id),
          point = stop?.destination
        if (
          !stop ||
          stop.done ||
          o.completed.includes(id) ||
          !point?.enabled ||
          point.outing !== o.id ||
          !validPoint(point) ||
          point.accuracy > point.radius
        )
          continue
        if (
          regions.some(
            (r) => r.region?.latitude === point.latitude && r.region.longitude === point.longitude,
          )
        )
          continue
        regions.push({
          id: 'arrival-' + id,
          region: point,
          route: 'trip:' + o.id,
          body: body('Shopping list · ' + stop.name),
          sound: p.sound,
        })
      }
    }
  }
  const times = [...byId.values()]
    .filter((x) => dayOf(new Date(x.at!)) <= end)
    .sort((a, b) => a.at! - b.at!)
  const active = regions.slice(0, arrivalLimit)
  return [...active, ...times.slice(0, 60 - active.length)]
}

import { eventsFor } from './calendar'
export function summary(d: Data, now: number) {
  const p = d.prefs,
    t = d.timer,
    share = !!p.widgetShare
  const day = share ? agenda(d, now) : undefined
  const upcoming = day?.open
    .filter((i) => i.task.time && starts(i) > now)
    .sort((a, b) => starts(a) - starts(b))[0]
  const fixed = day?.open
    .filter((i) => i.task.fixed && i.task.time && starts(i) > now)
    .sort((a, b) => starts(a) - starts(b))[0]
  const current = day?.live[0]
  const timeOnly = share && !!p.widgetTimeOnly
  const timeLeft = t ? t.plan - t.bank : 0
  const finish = t && t.running !== null ? t.running + timeLeft : undefined
  const active = t && timeLeft > 0 && (!finish || finish > now) && (share || p.liveFocus)
  return {
    share,
    remaining: timeOnly ? 0 : (day?.open.length ?? 0),
    timeOnly: timeOnly || undefined,
    current: current && p.widgetNames && !timeOnly ? current.task.title.slice(0, 70) : undefined,
    currentEnd: current ? ends(current) : undefined,
    fixed: [
      fixed ? starts(fixed) : undefined,
      share
        ? eventsFor(d, dayOf(new Date(now))).find((x) => x.busy && x.start > now)?.start
        : undefined,
    ]
      .filter((x): x is number => x !== undefined)
      .sort((a, b) => a - b)[0],
    start: active && p.liveFocus && t.running !== null ? t.running - t.bank : undefined,
    activityTitle: active && p.liveFocus && p.liveNames ? t.title.slice(0, 70) : undefined,
    next: upcoming ? starts(upcoming) : undefined,
    name: upcoming && p.widgetNames && !timeOnly ? upcoming.task.title.slice(0, 70) : undefined,
    session: active && p.liveFocus ? t.id : undefined,
    finish: active ? finish : undefined,
    paused: active && t.running === null ? Math.ceil(timeLeft / 1000) : undefined,
  }
}
