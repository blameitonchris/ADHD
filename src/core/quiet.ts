import type { Prefs } from './model'
import { wall, nowMinute } from './time'
export function quiet(p: Prefs, now: Date) {
  const t = wall(nowMinute(now))
  return p.quiet && (p.from < p.to ? t >= p.from && t < p.to : t >= p.from || t < p.to)
}
