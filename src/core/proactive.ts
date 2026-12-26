import {busyFor} from './calendar'
import { z } from 'zod'
import type { Data, Item } from './model'
import { starts, ends, onDay, openItem } from './schedule'
import { dayOf, localDate, shift, wall, nowMinute } from './time'

const text = z.string().max(500)
const mins = z.int().min(0).max(1440)
const list = z.strictObject({
  id: text,
  name: text,
  ref: text,
  steps: z.array(
    z.strictObject({ name: text, minutes: mins, done: z.boolean(), product: text.optional() }),
  ),
  travel: mins,
  buffer: mins,
  notify: z.boolean(),
})
export type Prep = z.infer<typeof list>
export const proactive = z
  .strictObject({
    hidden: z.array(text).default([]),
    frequency: z.int().min(0).max(365).default(0),
    blocks: z
      .array(
        z.strictObject({
          id: text,
          ref: text,
          name: text,
          at: z.number(),
          reasons: z.array(text),
          note: text,
          action: text,
          resolved: z.boolean(),
        }),
      )
      .default([]),
    lists: z.array(list).default([]),
    templates: z.array(list).default([]),
  })
  .refine(
    (s) =>
      [s.blocks, s.lists, s.templates].every(
        (rows) => new Set(rows.map((r) => r.id)).size === rows.length,
      ) && new Set(s.lists.map((l) => l.ref)).size === s.lists.length,
  )
export const lead = (l: Prep) => l.travel + l.buffer + l.steps.reduce((n, s) => n + s.minutes, 0)
export function windowsFor(
  d: Data,
  now: number,
  minutes: number,
  after: string,
  omit?: Item,
  extra = 0,
) {
  const day = dayOf(new Date(now)),
    next = shift(day, 1)
  const gap = Math.max(0, d.companion.buffer, d.prefs.ritual ? (d.prefs.pauseMinutes ?? 3) : 0)
  const prep = (i: Item) => {
    const l = d.proactive?.lists.find((l) => l.ref === i.key)
    return l ? lead(l) : 0
  }
  const start = Math.max(
    Math.ceil(now / 60000) * 60000,
    +localDate(day, after || '00:00'),
    +localDate(day, d.prefs.wake ?? '07:00'),
    d.timer?.running != null ? d.timer.running + d.timer.plan - d.timer.bank : 0,
  )
  const sleep = d.prefs.sleep ?? '23:00'
  const stop = +localDate(sleep === '00:00' ? next : day, sleep)
  const busy = [-1, 0, 1]
    .flatMap((n) => [...onDay(d, shift(day, n)), ...busyFor(d, shift(day, n))])
    .filter((i) => openItem(i) && i.task.time && i.key !== omit?.key)
    .map((i) => ({ i, a: starts(i) - (prep(i) + gap) * 60000, b: ends(i) + gap * 60000 }))
    .filter((x) => x.b > start && x.a < stop)
    .sort((x, y) => x.a - y.a)
  let cursor = start
  const gaps: { a: number; b: number }[] = []
  for (const { a, b } of busy) {
    if (a > cursor) gaps.push({ a: cursor, b: a })
    cursor = Math.max(cursor, b)
  }
  if (stop > cursor) gaps.push({ a: cursor, b: stop })
  const cost = (minutes + extra) * 60000
  const free = Math.floor(gaps.reduce((n, g) => n + g.b - g.a, 0) / 60000)
  const fits = gaps.filter((g) => g.b - g.a >= cost)
  const first = fits[0],
    last = fits.at(-1)
  const middle = fits.reduce((best, g) => (g.b - g.a > best.b - best.a ? g : best), first)
  const slots =
    first && last
      ? [
          first.a,
          middle.a + Math.floor((middle.b - middle.a - cost) / 120000) * 60000,
          last.b - cost,
        ]
      : []
  return {
    busy,
    free,
    gap,
    slots: [...new Set(slots)]
      .map((t) => t + extra * 60000)
      .filter((t) => +localDate(day, wall(nowMinute(new Date(t)))) === t),
  }
}
