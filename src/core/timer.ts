import {
  uid,
  type Data,
  type Item,
  type Timer,
  type Outcome,
  type Session,
  type Entry,
} from './model'
import { postponeCopy, putItem } from './schedule'
import { dayOf } from './time'

export const elapsed = (t: Timer, now: number) =>
  t.bank + (t.running === null ? 0 : Math.max(0, now - t.running))
export const remaining = (t: Timer, now: number) => Math.max(0, t.plan - elapsed(t, now))
export const pause = (t: Timer, now: number) => ({ ...t, bank: elapsed(t, now), running: null })
export const resume = (t: Timer, now: number) => ({ ...t, running: t.running ?? now })
export const extend = (t: Timer, minutes: number, now: number) => ({
  ...resume(t, now),
  plan: Math.max(elapsed(t, now), t.plan) + minutes * 60000,
})
export const logged = (d: Data, key: string) =>
  d.sessions.filter((s) => s.key === key).reduce((sum, s) => sum + s.ms, 0)
export const planned = (d: Data, i: Item) =>
  Math.max(60000, i.task.minutes * 60000 - logged(d, i.key))
export function begin(title: string, ms: number, now: number, i?: Item, step?: string): Timer {
  return {
    id: uid(),
    title,
    key: i?.key ?? null,
    group: i?.group ?? null,
    category: i?.task.category ?? 'general',
    step: step ?? null,
    plan: ms,
    bank: 0,
    start: now,
    running: now,
  }
}
export function finish(
  d: Data,
  i: Item | undefined,
  t: Timer | null,
  outcome: Outcome | 'Stopped',
  ms: number,
  text: string,
  now: number,
): Partial<Data> {
  const title = t?.title ?? i!.task.title
  const session: Session = {
    ...(t?.guide ? { guide: t.guide } : {}),
    focused: !!t && !t.momentum,
    id: uid(),
    key: t?.key ?? i?.key ?? null,
    group: t?.group ?? i?.group ?? null,
    category: t?.category ?? i!.task.category,
    step: t?.step ?? null,
    title,
    ms,
    outcome,
    start: t?.start ?? now - ms,
    end: now,
    plan: t?.plan ?? i!.task.minutes * 60000,
  }
  const result: Partial<Data> = { sessions: [session, ...d.sessions] }
  if (t) result.timer = null
  if (i && outcome !== 'Stopped') {
    const updated: Item = t?.step
      ? {
          ...i,
          status: 'Partial',
          task: {
            ...i.task,
            steps: i.task.steps.map((s) =>
              s.id === t.step && outcome === 'Completed' ? { ...s, done: true } : s,
            ),
          },
        }
      : { ...i, status: outcome }
    result.changes = putItem(d, updated)
    if (updated.status === 'Postponed')
      result.series = [...d.series, postponeCopy(i, [i.task.day, dayOf(new Date(now))].sort()[1])]
  }
  if (text.trim()) {
    const note: Entry = {
      id: uid(),
      title,
      group: session.group,
      at: now,
      text: text.trim(),
      media: [],
    }
    result.entries = [note, ...d.entries]
  }
  return result
}
