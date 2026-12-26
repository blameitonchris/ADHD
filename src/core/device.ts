import type {CalendarOptions,CalendarResult} from './calendar'
import type { PluginListenerHandle } from '@capacitor/core'
import { summary, requests, type Access, type Point, type NativeRequest } from './iphone'
import type { Data } from './model'
export const iphone = import.meta.env?.MODE === 'iphone'
type Bridge = {
  calendar(input:CalendarOptions):Promise<CalendarResult>
  suggest(input: { text: string; mode: string }): Promise<{ text: string }>
  protect(input: { enabled: boolean }): Promise<void>
  companion(input: ReturnType<typeof summary>): Promise<{ message: string }>
  status(): Promise<Access>
  authorize(): Promise<void>
  locate(): Promise<Point>
  settings(): Promise<void>
  reconcile(o: { requests: NativeRequest[] }): Promise<{ count: number }>
  exportFile(o: { filename: string; base64: string }): Promise<{ completed: boolean }>
  addListener(event: string, listener: (data: { route: string }) => void): Promise<PluginListenerHandle>
}
let native: Promise<Bridge> | undefined
export function device() {
  if (!iphone) throw Error('This action requires the iPhone app.')
  return (native ??= import('@capacitor/core').then(({ Capacitor, registerPlugin }) => {
    if (Capacitor.getPlatform() !== 'ios') throw Error('iPhone bridge unavailable.')
    const {
      calendar,
      suggest,
      protect,
      companion,
      status,
      authorize,
      locate,
      settings,
      reconcile,
      exportFile,
      addListener,
    } = registerPlugin<Bridge>('Direction')
    return {
      calendar,
      suggest,
      protect,
      companion,
      status,
      authorize,
      locate,
      settings,
      reconcile,
      exportFile,
      addListener,
    }
  }))
}
let queued = Promise.resolve(),
  latest: Data | undefined,
  previous = ''
let lastSummary = ''
export let companionStatus = ''
export let syncStatus = 'Checking scheduled reminders…'
export function reconcile(data?: Data, force = false) {
  if (!iphone) return
  if (data) latest = data
  const snapshot = latest
  if (!snapshot) return
  queued = queued
    .then(async () => {
      if (snapshot !== latest) return
      const api = await device()
      const access = await api.status()
      const card = summary(snapshot, Date.now()),
        signature = JSON.stringify(card)
      if (force || signature !== lastSummary) {
        try {
          const { message } = await api.companion(card)
          companionStatus = message
          lastSummary = message ? '' : signature
        } catch {
          companionStatus = 'Unable to refresh widgets and Live Activities.'
          lastSummary = ''
        }
      }
      const desired = requests(snapshot, Date.now(), access),
        key = JSON.stringify(desired)
      if (!force && key === previous) return
      const { count } = await api.reconcile({ requests: desired })
      previous = key
      syncStatus = count + ' pending iPhone reminders. Reopen regularly to refresh the next two weeks.'
    })
    .catch(() => {
      previous = ''
      syncStatus = 'Could not verify iPhone reminders. Check permissions and retry.'
    })
    .finally(() => window.dispatchEvent(new Event('direction-sync')))
}
export async function exportFile(blob: Blob, filename: string) {
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  const result = await (await device()).exportFile({ filename, base64 })
  if (!result.completed) throw Error('Export canceled')
}
