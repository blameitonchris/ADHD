// Calendar dates are local wall dates. Only elapsed time uses absolute instants.
export const pad = (n: number) => String(n).padStart(2, '0')
export function dayOf(date = new Date()) {
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}
export const localDate = (day: string, time = '12:00') => new Date(day + 'T' + time)
export function shift(day: string, delta: number) {
  const d = localDate(day)
  d.setDate(d.getDate() + delta)
  return dayOf(d)
}
export const monday = (day: string) => shift(day, -((localDate(day).getDay() + 6) % 7))
export const dateLabel = (
  day: string,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' },
) => localDate(day).toLocaleDateString('en-US', options)
export const minuteOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
export const wall = (m: number) => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60)
export const nowMinute = (d: Date) => d.getHours() * 60 + d.getMinutes()
export const clock = (t: string) =>
  (Number(t.slice(0, 2)) % 12 || 12) + t.slice(2) + (t < '12:00' ? ' AM' : ' PM')
export function range(t: string, min: number) {
  const end = wall(minuteOf(t) + min)
  const a = clock(t),
    b = clock(end)
  return (a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a) + ' – ' + b
}
export const duration = (n: number) =>
  n < 60 ? n + ' min' : Math.floor(n / 60) + 'h' + (n % 60 ? ' ' + (n % 60) + 'm' : '')
export function digital(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return (
    (s >= 3600 ? pad(Math.floor(s / 3600)) + ':' : '') +
    pad(Math.floor(s / 60) % 60) +
    ':' +
    pad(s % 60)
  )
}
export const spent = (ms: number) =>
  ms > 0 && ms < 60000 ? Math.ceil(ms / 1000) + ' sec' : duration(Math.round(ms / 60000))
