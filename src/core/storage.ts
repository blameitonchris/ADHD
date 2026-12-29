import { track, type Ledger } from './changes'
import { iphone, exportFile } from './device'
import { openDB } from 'idb'
import { schema, type Data, uid } from './model'
import { initial, onDay, openItem } from './schedule'
import { dayOf } from './time'

type Snapshot = { data: Data; revision: string; ledger?: Ledger }
let committed: Snapshot | undefined
// Only the snapshot acknowledged by IndexedDB can confirm the editor's current text.
export function draftCommitted(id: string, value: string){
  return committed?.data.drafts?.some((d) => d.id === id && d.value === value) ?? false
}
export function localStats() {
  const rows = committed?.ledger?.records ?? []
  return { tracked: rows.length, deleted: rows.filter((x) => x.deleted).length }
}
let connection: ReturnType<typeof openDB> | undefined
const open = () =>
  (connection ??= openDB('all-days-have-direction', 1, {
    terminated() {
      connection = undefined
    },
    upgrade(db) {
      db.createObjectStore('local')
    },
  }).catch((err) => {
    connection = undefined
    throw err
  }))
// Migrate in memory. The next ordinary save uses the existing atomic revision check.
export function upgrade(raw: unknown) {
  if (
    raw &&
    typeof raw === 'object' &&
    'version' in raw &&
    (raw.version === 1 || raw.version === 2)
  ) {
    return schema.parse({
      ...raw,
      version: 3,
      thoughts: [],
      ...(raw.version === 1 ? { projects: [] } : {}),
    })
  }
  const parsed = schema.parse(raw)
  // Reject a newer library instead of silently stripping unsupported fields.
  function known(input: unknown, output: unknown, root = false) {
    if (!input || typeof input !== 'object') return
    for (const field of Object.keys(input)) {
      if (root && (field === 'backupVersion' || field === 'exportedAt')) continue
      if (!output || typeof output !== 'object' || !Object.hasOwn(output, field))
        throw Error('Unknown backup records')
      known(Reflect.get(input, field), Reflect.get(output, field))
    }
  }
  known(raw, parsed, true)
  return parsed
}
export async function load(): Promise<Snapshot> {
  const db = await open()
  const tx = beginWrite(db)
  const saved: Snapshot | undefined = await tx.store.get('snapshot').catch(async (err) => {
    await tx.done.catch(() => {})
    throw err
  })
  if (saved !== undefined) {
    await tx.done
    if (!saved || typeof saved.revision !== 'string' || !saved.revision)
      throw new Error('Invalid snapshot')
    if (saved.ledger && (saved.ledger.version !== 1 || !Array.isArray(saved.ledger.records)))
      throw Error('Unknown local history')
    committed = { ...saved, data: upgrade(saved.data) }
    return committed
  }
  const snapshot = { data: initial(!iphone), revision: uid() }
  await Promise.all([tx.store.add(snapshot, 'snapshot'), tx.done])
  committed = snapshot
  return snapshot
}
export class Conflict extends Error {}

// A second client may already have committed exactly the same reminder catch-up.
// Never recreate a missing library or merge a different snapshot on this path.
export async function matchingRevision(data: Data) {
  const db = await open()
  const current: Snapshot | undefined = await db.get('local', 'snapshot')
  if (!current || typeof current.revision !== 'string' || !current.revision) return
  if (JSON.stringify(current.data) === JSON.stringify(schema.parse(data))) {
    committed = current
    return current.revision
  }
}

function beginWrite(db: Awaited<ReturnType<typeof open>>) {
  try {
    return db.transaction('local', 'readwrite')
  } catch (err) {
    // A suspended tab may resume with a closed IDBDatabase handle.
    connection = undefined
    throw err
  }
}
export const erasedPreferences = new WeakSet<Data['prefs']>()
export async function persist(data: Data, revision: string) {
  const checked = schema.parse(data)
  const next = uid()
  const prior = committed?.revision === revision ? committed : undefined
  if (!prior) throw new Conflict()
  const snapshot = {
    data: checked,
    revision: next,
    ledger: erasedPreferences.has(data.prefs)
      ? undefined
      : track(prior.data, checked, prior.ledger, next),
  }
  const db = await open()
  const tx = beginWrite(db)
  // Consume each revision once. A second tab using the same revision hits
  // a duplicate key and rolls back the entire transaction. Markers contain
  // only a random revision ID, never a previous copy of personal records.
  // Queue both requests before yielding so navigation cannot interrupt a read
  // between checking the revision and submitting the snapshot.
  // A synchronous exception while queuing put must not consume the revision.
  const pending: Promise<unknown>[] = [tx.done]
  try {
    pending.push(tx.store.add(true, 'used:' + revision))
    pending.push(tx.store.put(snapshot, 'snapshot'))
    tx.commit?.()
    await Promise.all(pending)
  } catch (err) {
    try {
      tx.abort()
    } catch {
      /* already inactive */
    }
    const outcomes = await Promise.allSettled(pending)
    if (outcomes.some((r) => r.status === 'rejected' && r.reason?.name === 'ConstraintError'))
      throw new Conflict()
    if ((err as Error)?.name === 'InvalidStateError') connection = undefined
    if (err instanceof DOMException && err.name === 'ConstraintError') throw new Conflict()
    throw err
  }
  committed = snapshot
  return next
}
export function download(data: string | Blob, mime: string, filename: string) {
  if (iphone)
    return exportFile(new Blob([data], { type: mime }), filename).catch(() => {
      window.alert('Export canceled or unavailable. Check Files and try again.')
      return false
    })
  const url = URL.createObjectURL(new Blob([data], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function serializeBackup(d: Data) {
  return JSON.stringify({ backupVersion: 1, exportedAt: new Date().toISOString(), ...d })
}
export function backup(d: Data) {
  return download(serializeBackup(d), 'application/json', 'direction-' + dayOf() + '.json')
}
// Bound expanded archive bytes to avoid unbounded decompression on phones.
const archiveLimit = 128 * 1024 * 1024
export async function archiveBackup(d: Data) {
  const source = new Blob([serializeBackup(d)])
  if (source.size > archiveLimit) throw new Error('Use JSON for backups over 128 MiB.')
  const stream = source.stream().pipeThrough(new CompressionStream('gzip'))
  return download(
    await new Response(stream).blob(),
    'application/gzip',
    'direction-' + dayOf() + '.json.gz',
  )
}
export async function backupText(file: File) {
  const magic = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  if (magic[0] !== 31 || magic[1] !== 139) return file.text()
  if (typeof DecompressionStream === 'undefined')
    throw new Error('Expand this gzip file first and import the JSON.')
  let size = 0
  const limited = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.length
      if (size > archiveLimit) throw new Error('Archive too large')
      controller.enqueue(chunk)
    },
  })
  return new Response(
    file.stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(limited),
  ).text()
}
export function inspectBackup(raw: string) {
  const parsed = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid file')
  const { backupVersion, exportedAt } = parsed
  if (backupVersion !== undefined || exportedAt !== undefined) {
    if (
      backupVersion !== 1 ||
      typeof exportedAt !== 'string' ||
      !Number.isFinite(Date.parse(exportedAt))
    )
      throw new Error('Unknown backup format or missing date')
  }
  const data = upgrade(parsed)
  if (
    Object.keys(parsed).some(
      (k) => !['backupVersion', 'exportedAt'].includes(k) && !Object.hasOwn(data, k),
    )
  )
    throw Error('Unknown backup records')

  const unique = (rows: { id: string }[]) => new Set(rows.map((x) => x.id)).size === rows.length
  if (
    !unique(data.notices) ||
    data.projects.some((p) => !unique(p.milestones)) ||
    [...data.series, ...data.changes].some((i) => !unique(i.task.steps))
  )
    throw new Error('Duplicate records')
  const attachments = [
    ...(data.nourish?.meals??[]).map(m=>({media:m.photo?[m.photo]:[]})),
    ...data.entries,
    ...data.thoughts,
    ...data.journey.wins,
    ...data.journey.maps,
    ...data.journey.maps.flatMap((m) => m.details),
    ...data.journey.chapters,
    ...data.life.people,
    ...data.life.letters,
    ...data.life.experiments.flatMap((x) => x.checks),
  ].flatMap((n) => n.media)
  for (const m of attachments) {
    const encoded = m.data.split(',')[1]
    if (encoded.length % 4 !== 0 || encoded.length > 6666668) throw new Error('Invalid attachment')
  }
  const timer = data.timer
  if (timer?.key) {
    const item =
      data.changes.find((i) => i.key === timer.key) ??
      onDay(data, timer.key.slice(-10)).find((i) => i.key === timer.key)
    if (
      !item ||
      item.deleted ||
      !openItem(item) ||
      timer.group !== item.group ||
      (timer.step && !item.task.steps.some((s) => s.id === timer.step))
    )
      throw new Error('Invalid active timer')
  }
  // Never silently enable sound or system notifications on another device.
  for (const key of [
    'widgetShare',
    'widgetNames',
    'liveFocus',
    'liveNames',
    'widgetTimeOnly',
  ] as const)
    if (data.prefs[key]) data.prefs[key] = false
  if (data.prefs.iphoneAlerts) data.prefs.iphoneAlerts = false
  if (data.prefs.arrivals) data.prefs.arrivals = false
  for (const e of data.journey.errands) if (e.destination) e.destination.enabled = false
  data.prefs.push = false
  data.prefs.sound = false
  return {
    data,
    exportedAt: exportedAt as string | undefined,
    version: parsed.version as number,
    photos: attachments.filter((m) => m.kind === 'photo').length,
    recordings: attachments.filter((m) => m.kind === 'audio').length,
  }
}
export function readBackup(raw: string) {
  return inspectBackup(raw).data
}
