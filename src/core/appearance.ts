import type { Prefs } from './model'
import { nowMinute, minuteOf } from './time'
export function themeAt(p: Prefs, at = new Date()) {
  if (p.theme !== 'Auto') return p.theme
  const day = minuteOf(p.lightAt ?? '07:00'),
    night = minuteOf(p.darkAt ?? '19:00'),
    m = nowMinute(at)
  return (day < night ? m >= day && m < night : m >= day || m < night) ? 'Light' : 'Dark'
}
export function nextSwitch(p: Prefs, at = new Date()) {
  return Math.min(
    ...[p.lightAt ?? '07:00', p.darkAt ?? '19:00'].map((t) => {
      const target = new Date(at),
        m = minuteOf(t)
      if (m <= nowMinute(at)) target.setDate(target.getDate() + 1)
      target.setHours(Math.floor(m / 60), m % 60, 0, 0)
      return +target - +at
    }),
  )
}
