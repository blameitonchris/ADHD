import { levels, type Data, type Item, type Project } from './model'
import { onDay, openItem, starts, ends, replan, postponeCopy, type Choice } from './schedule'
import { routineTask } from './life'
import { recommend } from './companion'
import { belongs } from './projects'
import { dayOf, shift, localDate } from './time'

export function bridge(d: Data, p: Project, day: string) {
  const linked = (row: { group: string | null }) => belongs(p, row.group)
  const notes = d.entries
    .filter(linked)
    .sort(
      (a, b) =>
        Number(d.companion.pins.includes(b.id)) - Number(d.companion.pins.includes(a.id)) ||
        b.at - a.at,
    )
  const last = d.sessions.filter(linked).sort((a, b) => b.end - a.end)[0]
  const progress = [...p.history].sort((a, b) => b.at - a.at).slice(0, 5)
  const items = onDay(d, day).filter((i) => linked(i) && openItem(i))
  // Recover the last occurrence even when the linked project spans several days.
  if (last?.key && !items.some((i) => i.key === last.key)) {
    const previous =
      d.changes.find((i) => i.key === last.key) ??
      onDay(d, last.key.slice(-10)).find((i) => i.key === last.key)
    if (previous && !previous.deleted && linked(previous) && openItem(previous))
      items.push(previous)
  }
  return {
    notes,
    last,
    progress,
    items,
    done: p.milestones.filter((m) => m.done),
    remaining: p.milestones.filter((m) => !m.done),
  }
}
export function options(d: Data, now: number, requested = 1440) {
  const today = dayOf(new Date(now)),
    sleep = d.prefs.sleep ?? '00:00'
  const cutoff = +localDate(sleep === '00:00' ? shift(today, 1) : today, sleep)
  const rows = onDay(d, today)
  const fixed = [...onDay(d, shift(today, -1)), ...rows, ...onDay(d, shift(today, 1))]
    .filter((i) => i.task.fixed && i.task.time && openItem(i) && ends(i) > now)
    .sort((a, b) => starts(a) - starts(b))[0]
  const buffer = d.companion.buffer + (d.prefs.ritual ? (d.prefs.pauseMinutes ?? 3) : 0)
  const limit = Math.max(
    0,
    Math.min(
      requested,
      Math.floor(
        (Math.min(cutoff, fixed ? starts(fixed) - buffer * 60000 : Infinity) - now) / 60000,
      ),
    ),
  )
  const energy = d.energy?.day === today ? d.energy.level : null
  const postponed = new Set(d.changes.filter((i) => i.status === 'Postponed').map((i) => i.group))
  const picks = rows
    .flatMap((item) => {
      const t = item.task
      if (
        !openItem(item) ||
        t.fixed ||
        d.timer?.key === item.key ||
        (energy && t.energy && levels.indexOf(t.energy) > levels.indexOf(energy))
      )
        return []
      const project = d.projects.find((p) => p.status === 'Active' && belongs(p, item.group))
      const reasons: string[] = []
      let score = 0
      if (t.priority === 'High') {
        score += 6
        reasons.push('high priority')
      }
      if (t.priority === 'Low') score -= 2
      if (energy && t.energy === energy) {
        score += 3
        reasons.push('matches your energy')
      }
      if (project?.target && project.target <= shift(today, 2)) {
        score += 5
        reasons.push('project target ' + project.target)
      }
      if (project?.milestones.some((m) => !m.done)) {
        score++
        reasons.push('open project milestone')
      }
      if (postponed.has(item.group)) {
        score += 2
        reasons.push('previously postponed')
      }
      if (t.time && starts(item) <= now) {
        score += 2
        reasons.push('on today’s schedule')
      }
      const steps = t.steps.filter((s) => !s.done && s.minutes && s.minutes <= limit)
      return [
        ...steps.map((s) => ({ title: s.title, minutes: s.minutes!, step: s.id })),
        ...(t.minutes <= limit ? [{ title: t.title, minutes: t.minutes, step: undefined }] : []),
      ].map((x) => ({
        ...x,
        item,
        score: score + Number(!!x.step),
        care:
          t.priority === 'High' ||
          ['home', 'food', 'heart'].includes(
            d.categories.find((c) => c.id === t.category)?.icon ?? '',
          ),
        reason: [...reasons, x.step ? 'unfinished step' : 'saved estimate'].join(' · '),
      }))
    })
    .sort((a, b) => b.score - a.score || a.minutes - b.minutes)
  return { limit, buffer, fixed, picks }
}
export function simplify(d: Data, now: number, keep: Set<string>, short = new Set<string>()) {
  const day = dayOf(new Date(now))
  const rows = onDay(d, day).filter(openItem)
  const flexible = rows.filter((i) => !i.task.fixed && i.key !== d.timer?.key)
  const gap = Math.max(5, d.companion.buffer, d.prefs.ritual ? (d.prefs.pauseMinutes ?? 3) : 0)
  const choices: Record<string, Choice> = {}
  for (const i of flexible)
    choices[i.key] = { action: keep.has(i.key) ? 'Fit' : 'Postpone', minutes: i.task.minutes }
  const adjusted = flexible.map((i) => {
    const r = d.life.routines.find((r) => r.id === i.group && r.short)
    if (!r || !short.has(i.key) || !keep.has(i.key)) return i
    const task = routineTask(r, day, true)
    return {
      ...i,
      task: {
        ...i.task,
        minutes: task.minutes,
        steps: i.task.steps.filter((s) => task.steps.some((x) => x.id === s.id) || s.done),
      },
    }
  })
  for (const i of adjusted) choices[i.key].minutes = i.task.minutes
  const ordered = recommend(adjusted, d.energy?.day === day ? d.energy.level : 'Medium')
  const changes = replan(d, new Date(now), ordered, choices, gap, d.prefs.sleep)
  const proposed = rows.map((i) => changes.find((x) => x.key === i.key) ?? i)
  return { rows, flexible, changes, proposed, gap, day }
}
export function applyPlan(d: Data, changes: Item[], day: string) {
  const moved = changes.filter((i) => i.status === 'Postponed')
  return {
    changes: [...d.changes.filter((i) => !changes.some((c) => c.key === i.key)), ...changes],
    series: [...d.series, ...moved.map((i) => postponeCopy(i, day))],
  }
}
