import { levels, type Item, type Energy, type Data } from './model'
export function recommend(items: Item[], level: Energy) {
  const score = (i: Item) => {
    const t = i.task
    if (['break', 'rest'].includes(t.category)) return -1
    const effort = t.energy ? Math.max(0, levels.indexOf(t.energy) - levels.indexOf(level)) : 0
    return ['High', 'Normal', 'Low'].indexOf(t.priority) * 3 + effort
  }
  // Leave planned pauses in their original sequence.
  const work = items
    .filter((i) => score(i) >= 0)
    .sort((a, b) => score(a) - score(b) || a.task.minutes - b.task.minutes)
  let n = 0
  return items.map((i) => (score(i) < 0 ? i : work[n++]))
}
export function message(phrase: string, title: string, minutes: string, extra: string) {
  return [phrase, title && 'Activity · ' + title, minutes && 'Time · ' + minutes, extra.trim()]
    .filter(Boolean)
    .join('\n')
}
export const plots = ['Flowers', 'Trees', 'Ferns', 'Beds', 'Pond'] as const
export function garden(d: Data) {
  const totals = [0, 0, 0, 0, 0]
  for (const s of d.sessions) {
    const k = s.category
    const i =
      k === 'create'
        ? 0
        : k === 'learn'
          ? 1
          : k === 'health'
            ? 2
            : ['rest', 'break'].includes(k)
              ? 4
              : 3
    totals[i] += s.ms
  }
  return totals.map((ms) => ({ ms, growth: Math.min(1, Math.log1p(ms / 60000) / Math.log(601)) }))
}
