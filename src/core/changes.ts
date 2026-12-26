import type { Data } from './model'

// Metadata stays on this device, alongside the revision it describes.
// An outing and its items form one unit. Linked records require batch validation.
export type Change = { key: string; base: string | null; revision: string; deleted: boolean }
export type Ledger = { version: 1; records: Change[] }
export function records(data: Data) {
  const result = new Map<string, unknown>()
  function add(scope: string, value: unknown) {
    if (Array.isArray(value) && value.every((x) => typeof (x?.id ?? x?.key) === 'string')) {
      for (const row of value) result.set(scope + '/' + (row.id ?? row.key), row)
      result.set(
        scope + '#order',
        value.map((x) => x.id ?? x.key),
      )
    } else if (value !== undefined) result.set(scope, value)
  }
  for (const [scope, value] of Object.entries(data)) {
    if (['timer', 'notices', 'drafts', 'version'].includes(scope)) continue
    if (['journey', 'life', 'companion', 'proactive'].includes(scope)) {
      for (const [k, v] of Object.entries(value ?? {})) add(scope + '.' + k, v)
    } else add(scope, value)
  }
  return result
}
export function track(
  old: Data | undefined,
  next: Data,
  ledger: Ledger | undefined,
  revision: string,
): Ledger {
  const before = old ? records(old) : new Map<string, unknown>()
  const after = records(next)
  const index = new Map(ledger?.records.map((change) => [change.key, change]))
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const prev = index.get(key)
    if (prev && JSON.stringify(before.get(key)) === JSON.stringify(after.get(key))) continue
    index.set(key, { key, base: prev?.revision ?? null, revision, deleted: !after.has(key) })
  }
  return { version: 1, records: [...index.values()] }
}

// Pure intake decision, never a write. Unknown ancestry always needs review.
export function reconcileChange<T>(
  local: (Change & { value?: T }) | undefined,
  incoming: Change & { value?: T },
) {
  if (
    !incoming.key ||
    !incoming.revision ||
    incoming.base === incoming.revision ||
    incoming.deleted !== (incoming.value === undefined) ||
    (local && local.key !== incoming.key)
  )
    throw Error('Invalid change')
  if (local?.revision === incoming.revision) {
    if (JSON.stringify(local.value) !== JSON.stringify(incoming.value))
      throw Error('Inconsistent revision')
    return { state: 'duplicate', local } as const
  }
  if (local?.base === incoming.revision) return { state: 'stale', local } as const
  if ((local?.revision ?? null) === incoming.base) return { state: 'candidate', incoming } as const
  return { state: 'conflict', local, incoming } as const
}
