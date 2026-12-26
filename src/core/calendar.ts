import { blank, type Data, type Item } from './model'
import { localDate, nowMinute, shift, wall } from './time'
export type Appointment = {
  id: string
  start: number
  end: number
  title: string
  allDay: boolean
  busy: boolean
}
export type CalendarResult = { events: Appointment[]; sources: { id: string; name: string }[] }
export type CalendarOptions = {
  ids: string[]
  titles: boolean
  request: boolean
  from: number
  to: number
}
export const localLibraries = new WeakSet<Data>()
export function occurrences(rows: Appointment[], titles: boolean) {
  const seen = new Map<string, Appointment>()
  for (const x of rows) {
    if (!x.id || !Number.isFinite(x.start) || !Number.isFinite(x.end) || x.end <= x.start) continue
    seen.set(x.id + '@' + x.start, { ...x, title: titles ? x.title.slice(0, 150) : 'Busy' })
  }
  return [...seen.values()].sort((a, b) => a.start - b.start)
}
export let calendarRows: Appointment[] = []
export function publishCalendar(rows: Appointment[]) {
  calendarRows = rows
}
export function eventsFor(d: Data, day: string) {
  if (!localLibraries.has(d) || !calendarRows.length) return []
  const start = +localDate(day, '00:00'),
    end = +localDate(shift(day, 1), '00:00')
  return calendarRows.filter((x) => x.start < end && x.end > start)
}
// Only pass these ephemeral, nameless rows to availability calculations.
export function busyFor(d: Data, day: string): Item[] {
  return eventsFor(d, day)
    .filter((x) => x.busy)
    .map((x) => {
      const start = Math.max(x.start, +localDate(day, '00:00')),
        end = Math.min(x.end, +localDate(shift(day, 1), '00:00'))
      return {
        key: 'calendar:' + x.id + ':' + start,
        group: 'calendar',
        source: 'calendar',
        status: 'Planned',
        task: {
          ...blank(day),
          title: 'Apple Calendar · Busy',
          time: wall(nowMinute(new Date(start))),
          minutes: Math.ceil((end - start) / 60000),
          fixed: true,
        },
      }
    })
}
