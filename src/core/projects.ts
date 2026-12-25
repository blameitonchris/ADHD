import type { Data, Project } from './model'
export function belongs(p: Project, group: string | null) {
  return !!group && (group === p.id || p.groups.includes(group))
}
export function projectTime(p: Project, sessions: Data['sessions']) {
  return sessions.reduce((sum, s) => sum + (belongs(p, s.group) ? s.ms : 0), 0)
}
export function activities(d: Data) {
  const groups = new Map(d.series.map((s) => [s.group, s.task.title]))
  for (const i of d.changes)
    if (!i.deleted && !groups.has(i.group)) groups.set(i.group, i.task.title)
  return groups
}
