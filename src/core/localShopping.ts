import { type Data, schema } from './model'
import { type Lists, library, need } from './shopping'
export function project(d: Data, ids: string[]): Lists {
  return d.journey.outings
    .filter((o) => ids.includes(o.id))
    .map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status,
      stops: t.stops.map((id) => ({
        id,
        name: need(
          d.journey.errands.find((e) => e.id === id),
          'Missing stop',
        ).name,
      })),
      items: (t.items ?? []).map(({ id, name, quantity, stop, done }) => ({
        id,
        name,
        quantity,
        stop,
        done,
      })),
    }))
}
export function importTrips(d: Data, lists: Lists, deleted: string[] = []) {
  const j = structuredClone(d.journey)
  for (const id of deleted) {
    const t = j.outings.find((x) => x.id === id)
    if (
      t &&
      (t.series ||
        t.status === 'Active' ||
        t.status === 'Paused' ||
        j.errands.some((e) => e.destination?.outing === id))
    )
      throw Error('Manage linked outings in Smart Errand Bundling.')
    j.outings = j.outings.filter((x) => x.id !== id)
  }
  for (const t of library.parse(lists)) {
    const old = j.outings.find((o) => o.id === t.id)
    const stops = t.stops.map((s) => s.id)
    if (old?.series && old.status !== t.status)
      throw Error('Finish scheduled outings in the planner.')
    for (const s of t.stops) {
      const e = j.errands.find((e) => e.id === s.id)
      if (e) {
        if (!old?.stops.includes(s.id) || e.name !== s.name)
          throw Error('Check the store conflict first.')
      } else
        j.errands.push({
          ...s,
          place: s.name,
          priority: 'Normal',
          category: 'general',
          key: null,
          minutes: 15,
          travel: 0,
          deadline: null,
          shopping: '',
          notes: '',
          description: '',
          address: '',
          done: false,
        })
    }
    if (old) {
      if (j.errands.some((e) => e.destination?.outing === old.id && !stops.includes(e.id)))
        throw Error('Remove the location reminder first.')
      Object.assign(old, {
        ...t,
        stops,
        completed:
          old.status === 'Finished' && t.status === 'Saved'
            ? []
            : old.completed.filter((id) => stops.includes(id)),
      })
    } else j.outings.push({ ...t, stops, series: null, completed: [] })
  }
  if (!schema.safeParse({ ...d, journey: j }).success)
    throw Error('These stops are linked elsewhere. Review in Smart Errand Bundling.')
  return j
}
