import { z } from 'zod'
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const label = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[^\p{Cc}]+$/u)
const quantity = z
  .string()
  .trim()
  .max(40)
  .regex(/^[^\p{Cc}]*$/u)
const product = z.strictObject({ id, name: label, quantity, stop: id, done: z.boolean() })
const entry = z.strictObject({ id, name: label })
const unique = (a: { id: string }[]) => a.length === new Set(a.map((x) => x.id)).size
export const library = z
  .array(
    z
      .strictObject({
        id,
        name: label,
        status: z.enum(['Saved', 'Paused', 'Active', 'Finished']),
        stops: z.array(entry).min(1).max(100).refine(unique),
        items: z.array(product).max(1000).refine(unique),
      })
      .refine((t) => t.items.every((i) => t.stops.some((s) => s.id === i.stop))),
  )
  .max(100)
  .refine(unique)
export type Lists = z.infer<typeof library>
export const actions = [
  'read',
  'open',
  'create',
  'add',
  'check',
  'undo',
  'move',
  'remove',
  'edit',
  'rename',
  'store',
  'drop',
  'finish',
  'reopen',
  'delete',
] as const
export const request = z.strictObject({
  action: z.enum(actions),
  value: z.string().trim().max(160),
})
export const operation = z.strictObject({
  action: z.enum(actions),
  trip: id.optional(),
  item: id.optional(),
  stop: id.optional(),
  name: label.optional(),
  store: label.optional(),
  quantity: quantity.optional(),
  confirm: z.boolean().optional(),
})
export type Op = z.infer<typeof operation>
export const match = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export function need<T>(x: T | undefined, message: string): T {
  if (!x) throw Error(message)
  return x
}
export function insert(items: Lists[number]['items'], p: Lists[number]['items'][number]) {
  const row = product.parse(p)
  if (
    items.some(
      (i) => i.id !== p.id && i.stop === p.stop && !i.done && !p.done && match(i.name, p.name),
    )
  )
    throw Error(p.name + ' is already on this list. Remove the duplicate or rename it.')
  return [...items.filter((i) => i.id !== p.id), row]
}
export function change(data: Lists, input: Op): Lists {
  const lists = library.parse(data),
    o = operation.parse(input),
    a = o.action
  const named = () => need(o.name, 'Choose a name.')
  const key = () => crypto.randomUUID()
  if (['drop', 'delete', 'remove', 'finish'].includes(a) && !o.confirm)
    throw Error('Please confirm first.')
  if (a === 'create') {
    if (lists.some((t) => match(t.name, named()))) throw Error('Choose a different trip name.')
    return library.parse([
      ...lists,
      {
        id: key(),
        name: named(),
        status: 'Saved',
        items: [],
        stops: [{ id: key(), name: o.store || 'Unsorted' }],
      },
    ])
  }
  if (a === 'read' || a === 'open') return lists
  const t = need(
    lists.find((t) => t.id === o.trip),
    'Choose one trip.',
  )
  if (!['Saved', 'Finished'].includes(t.status) && !['check', 'undo'].includes(a))
    throw Error('Manage this outing in Smart Errand Bundling.')
  if (a === 'reopen') {
    if (t.status !== 'Finished') throw Error('Choose a finished trip.')
    t.status = 'Saved'
  } else if (a === 'delete') return lists.filter((x) => x !== t)
  else if (t.status === 'Finished' && !['check', 'undo'].includes(a))
    throw Error('Reopen the trip first.')
  else if (a === 'rename') t.name = named()
  else if (a === 'finish') t.status = 'Finished'
  else if (a === 'drop') {
    const s = need(
      t.stops.find((s) => s.id === o.stop),
      'Choose a store.',
    )
    if (t.stops.length === 1 || t.items.some((i) => i.stop === s.id))
      throw Error('Move items first and keep at least one stop.')
    t.stops = t.stops.filter((x) => x !== s)
  } else {
    let stop = o.stop
    if (o.store) {
      if (t.stops.some((s) => match(s.name, o.store!))) throw Error('Select the existing store.')
      stop = key()
      t.stops.push({ id: stop, name: o.store })
    }
    if (a === 'add')
      t.items = insert(t.items, {
        id: key(),
        name: named(),
        stop: need(stop, 'Choose a store.'),
        quantity: o.quantity || '',
        done: false,
      })
    else if (a === 'store') need(o.store, 'Name the new store.')
    else {
      const i = need(
        t.items.find((i) => i.id === o.item),
        'Select one matching item.',
      )
      if (a === 'remove') t.items = t.items.filter((x) => x !== i)
      else {
        const row = { ...i }
        if (a === 'move') row.stop = need(stop, 'Choose a store.')
        if (a === 'check' || a === 'undo') row.done = a === 'check'
        if (a === 'edit') {
          row.name = named()
          row.quantity = o.quantity ?? i.quantity
        }
        insert(t.items, row)
        Object.assign(i, row)
      }
    }
  }
  return library.parse(lists)
}
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
// Whole-trip conflicts preserve both sides. Absence is significant (deletion).
export function reconcile(base: Lists, local: Lists, remote: Lists) {
  const merged: Lists = [],
    conflicts: string[] = []
  for (const id of new Set([...base, ...local, ...remote].map((t) => t.id))) {
    const [b, l, r] = [base, local, remote].map((xs) => xs.find((x) => x.id === id))
    if (!same(l, b) && !same(r, b) && !same(l, r)) {
      conflicts.push(id)
      continue
    }
    const value = same(l, b) ? r : l
    if (value) merged.push(value)
  }
  return { merged, conflicts }
}
