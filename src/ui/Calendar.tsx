import { useEffect, useSyncExternalStore } from 'react'
import {
  calendarRows,
  eventsFor,
  occurrences,
  publishCalendar,
  type CalendarResult,
} from '../core/calendar'
import { device, iphone, reconcile } from '../core/device'
import { dayOf, localDate, shift } from '../core/time'
import { Sheet, useApp } from './context'
import { Toggle } from './common'

const key = 'direction.calendar.selection'
type Selection = { ids: string[]; titles: boolean }
const empty: Selection = { ids: [], titles: false }
function read(): Selection | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    return value &&
      typeof value.titles === 'boolean' &&
      Array.isArray(value.ids) &&
      value.ids.every((x: unknown) => typeof x === 'string')
      ? value
      : null
  } catch {
    return null
  }
}
let state = {
  selection: iphone ? read() : null,
  sources: [] as CalendarResult['sources'],
  message: '',
  pending: false,
}
const subscribers = new Set<() => void>()
function subscribe(fn: () => void) {
  subscribers.add(fn)
  return () => {
    subscribers.delete(fn)
  }
}
function notify() {
  state = { ...state }
  subscribers.forEach((f) => f())
}
let epoch = 0
export async function refreshCalendar(selection = state.selection, request = false) {
  if (!iphone || !selection) return
  const generation = ++epoch
  state.pending = true
  state.message = 'Reading selected calendars…'
  if (selection !== state.selection) publishCalendar([])
  notify()
  try {
    const day = dayOf()
    const result = await (
      await device()
    ).calendar({
      ...selection,
      request,
      from: +localDate(shift(day, -31), '00:00'),
      to: +localDate(shift(day, 366), '00:00'),
    })
    if (generation !== epoch) return
    const saved = {
      ...selection,
      ids: selection.ids.filter((id) => result.sources.some((x) => x.id === id)),
    }
    localStorage.setItem(key, JSON.stringify(saved))
    state.selection = saved
    state.sources = result.sources
    publishCalendar(saved.ids.length ? occurrences(result.events, saved.titles) : [])
    state.message = saved.ids.length
      ? calendarRows.length + (calendarRows.length===1?' appointment':' appointments')+' in the next year and past month.'
      : 'Select calendars to show appointments.'
  } catch {
    if (generation !== epoch) return
    state.sources = []
    publishCalendar([])
    state.message =
      'Calendar unavailable. Check full calendar access in iPhone Settings or keep using your local planner.'
  } finally {
    if (generation === epoch) {
      state.pending = false
      notify()
      reconcile(undefined, true)
    }
  }
}
export function disconnect() {
  ++epoch
  state = {
    selection: null,
    sources: [],
    message: 'Disconnected. You can also revoke permission in iPhone Settings.',
    pending: false,
  }
  try {
    localStorage.removeItem(key)
  } catch {
    state.message = 'Check iPhone Settings and revoke access to keep calendars disconnected.'
  }
  publishCalendar([])
  notify()
  reconcile(undefined, true)
}
export function useCalendarRefresh() {
  useSyncExternalStore(subscribe, () => state)
  useEffect(() => {
    if (!iphone) return
    const refresh = () => {
      if (!document.hidden && !state.pending) void refreshCalendar()
    }
    refresh()
    const timer = setInterval(refresh, 300000)
    document.addEventListener('visibilitychange', refresh)
    const listener = device()
      .then((api) => api.addListener('calendarChanged', refresh))
      .catch(() => undefined)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      void listener.then((x) => x?.remove())
    }
  }, [])
}
export function CalendarSettings() {
  const { returnToTour } = useApp()
  const { selection, sources, message, pending } = useSyncExternalStore(subscribe, () => state)
  return (
    <Sheet title="Apple Calendar">
      <p>
        Show selected appointments alongside your plans. Direction only reads events. It never edits
        or deletes them.
      </p>
      <small>
        Reading events requires full calendar access. Titles are hidden by default. Events stay out
        of backups and your task list.
      </small>
      {!iphone || returnToTour ? (
        <p>
          {returnToTour
            ? 'Practice only. No permission request.'
            : 'Requires the native iPhone app. On the web you can export your plans in Settings.'}
        </p>
      ) : (
        <>
          <button
            className="primary"
            disabled={pending}
            onClick={() => refreshCalendar(selection ?? empty, true)}
          >
            {selection ? 'Refresh Apple Calendar' : 'Connect Apple Calendar'}
          </button>
          <p role="status">{message}</p>
          {selection && (
            <>
              {sources.map((s) => (
                <label className="shoppingCheck" key={s.id}>
                  <input
                    type="checkbox"
                    disabled={pending}
                    checked={selection.ids.includes(s.id)}
                    onChange={(e) =>
                      refreshCalendar({
                        ...selection,
                        ids: e.target.checked
                          ? [...selection.ids, s.id]
                          : selection.ids.filter((id) => id !== s.id),
                      })
                    }
                  />
                  {s.name}
                </label>
              ))}
              <Toggle
                value={selection.titles}
                change={(titles) => refreshCalendar({ ...selection, titles })}
              >
                Show event titles in Planner
              </Toggle>
              <button className="outline" onClick={disconnect}>
                Disconnect Apple Calendar
              </button>
            </>
          )}
        </>
      )}
    </Sheet>
  )
}
export function CalendarRows({ day, privateView = false }: { day: string; privateView?: boolean }) {
  const { d, returnToTour } = useApp()
  useSyncExternalStore(subscribe, () => state)
  if (!iphone || returnToTour) return null
  const time = (n: number) =>
    new Date(n).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const rows = eventsFor(d, day)
  if (!rows.length) return null
  return (
    <div className="stack compact">
      {rows.map((x) => (
        <div className="calendarEvent" key={x.id + x.start}>
          <strong>Apple Calendar · {privateView ? 'Appointment' : x.title}</strong>
          <br />
          {x.allDay
            ? 'All day'
            : (dayOf(new Date(x.start)) < day ? 'Midnight' : time(x.start)) +
              ' – ' +
              (dayOf(new Date(x.end)) > day ? 'midnight' : time(x.end))}
          {!x.busy ? ' · Free' : ''}
        </div>
      ))}
    </div>
  )
}
