import {Shopping} from './Voice'
import {request} from '../core/shopping'
import { useEffect, useState } from 'react'
import { MapPin, Bell, ShieldCheck } from 'lucide-react'
import { Talk } from './Talk'
import { companionStatus, device, reconcile, syncStatus } from '../core/device'
import { type Access, allowed, arrivalLimit, validPoint, type Point } from '../core/iphone'
import type { Errand } from '../core/model'
import { Sheet, useApp } from './context'
import { Toggle } from './common'
import { Quick } from './Focus'
import { Editor } from './Tasks'
import { blank } from '../core/model'
import { dayOf } from '../core/time'
import { Errands, Trip } from './Journey'

export function AppleEvents() {
  const { d, go, show, modal, tour } = useApp()
  const [route, set] = useState('')
  useEffect(() => {
    let alive = true
    const listeners = device().then(async (api) =>
      Promise.all([
        api.addListener('open', (e) => {
          if (alive) set(e.route)
        }),
        api.addListener('wake', () => {
          window.dispatchEvent(new Event('pageshow'))
          window.dispatchEvent(new Event('apple-access'))
        }),
      ]),
    )
    listeners.catch(() => {})
    return () => {
      alive = false
      listeners.then((xs) => xs.forEach((x) => void x.remove())).catch(() => {})
    }
  }, [])
  useEffect(() => {
    if (!route || modal || tour >= 0) return
    set('')
    if(route.startsWith('shopping9:')){
 try{const input=request.parse(JSON.parse(route.slice(10)));go('Planner');show(<Shopping input={input}/>)}catch{show(<Errands/>)}
 }else if (route === 'glance') go('At a Glance')
    else if (route === 'shopping') {
      go('Planner')
      show(<Errands />)
    } else if (route.startsWith('add:')) {
      const title = route.slice(4).trim()
      if (title && title.length <= 160) show(<Editor draft={{ ...blank(dayOf()), title }} />)
    } else if (route.startsWith('start:')) {
      const minutes = Number(route.slice(6))
      go('Focus')
      if (!d.timer && Number.isInteger(minutes) && minutes > 0 && minutes <= 1440)
        show(<Quick minutes={minutes} />)
    } else if (route === 'talk') show(<Talk />)
    else if (route.startsWith('trip:')) {
      const id = route.slice(5)
      go('Planner')
      if (d.journey.outings.some((o) => o.id === id)) show(<Trip id={id} />)
    } else go(route === 'Focus' ? 'Focus' : route === 'Planner' ? 'Planner' : 'Today')
  }, [route, modal, tour, d])
  return null
}
function useAccess(preview: boolean) {
  const [access, set] = useState<Access>()
  const [message, tell] = useState('')
  async function refresh() {
    if (preview) return
    try {
      set(await (await device()).status())
    } catch {
      tell('iPhone permissions unavailable. Your planner still works.')
    }
  }
  useEffect(() => {
    const run = () => {
      void refresh()
    }
    run()
    window.addEventListener('apple-access', run)
    return () => window.removeEventListener('apple-access', run)
  }, [preview])
  return { access, message, tell, refresh }
}
export function PermissionCenter({ practice = false }: { practice?: boolean }) {
  const { d, prefs, show, returnToTour } = useApp()
  const demo = practice || !!returnToTour
  const { access: a, message, tell, refresh } = useAccess(demo)
  const [status, set] = useState(syncStatus + ' ' + companionStatus)
  useEffect(() => {
    const update = () => set(syncStatus + ' ' + companionStatus)
    window.addEventListener('direction-sync', update)
    return () => window.removeEventListener('direction-sync', update)
  }, [])
  const p = d.prefs
  const unavailable = demo ? 'Practice only' : 'Checking…'
  return (
    <section className="card stack">
      <h2 data-guide="permissions">
        <ShieldCheck /> iPhone Features &amp; Permissions
      </h2>
      <small>
        Bundled for offline use. This iPhone has its own library, separate from Safari. Access is
        optional.
      </small>
      <h3>Notifications · {a?.notifications ?? unavailable}</h3>
      <p>
        Allow reminders for appointments, preparation and focus while the app is closed. Lock Screen
        previews depend on iOS settings. Without access, check the in-app inbox.
      </p>
      <button
        className="primary"
        data-guide="nativeAlerts"
        onClick={async () => {
          if (demo) return tell('Practice only. No permission requested.')
          try {
            if (p.iphoneAlerts) {
              prefs({ iphoneAlerts: false })
              return
            }
            const api = await device()
            if ((await api.status()).notifications === 'Not requested') await api.authorize()
            const granted = allowed((await api.status()).notifications)
            await refresh()
            if (granted) {
              prefs({ iphoneAlerts: true, reminders: true })
              tell('')
            } else tell('Allow notifications in iPhone Settings to enable alerts.')
          } catch {
            tell('Unable to request notifications. Check iPhone Settings.')
          }
        }}
      >
        <Bell />
        {p.iphoneAlerts ? 'Disable iPhone reminders' : 'Enable iPhone Reminders'}
      </button>
      <Toggle
        value={!!p.iphoneDetails}
        change={(iphoneDetails) => {
          if (!demo) prefs({ iphoneDetails })
        }}
      >
        Include activity and store names on alerts
      </Toggle>
      <small>
        Generic alerts hide details by default. Disabling in-app reminders pauses all alerts. The nearest
        reminders share a 60-request limit.
      </small>
      <h3>Location · {a?.location ?? unavailable}</h3>
      <p>
        Use My Location on a saved shopping stop for one reading. You can always use a written address.
        Precise location and notifications are required for arrivals.
      </p>
      <Toggle
        guide="arrivalSwitch"
        value={!!p.arrivals}
        change={(arrivals) => {
          if (!demo) prefs({ arrivals })
        }}
      >
        Allow arrival reminders for confirmed stops
      </Toggle>
      <small>
        Each entry may alert again until the stop is finished. Arrival timing varies. Quiet hours pause
        all arrival alerts. Up to {arrivalLimit} distinct regions can be active.
      </small>
      {a && !a.regions && <small>Region monitoring unavailable. Check Location Services.</small>}
      {d.journey.errands
        .filter((e) => e.destination)
        .map((e) => (
          <button
            key={e.id}
            className="outline"
            onClick={() => {
              if (!demo) show(<DestinationEditor fromSettings stop={e} outing={e.destination!.outing} />)
            }}
          >
            Review location · {e.name}
          </button>
        ))}
      <h3>Glance at your day</h3>
      <Toggle
        guide="homeWidget"
        value={!!p.widgetShare}
        change={(widgetShare) => {
          if (!demo) prefs({ widgetShare, ...(!widgetShare ? { widgetNames: false } : {}) })
        }}
      >
        Share a summary with widgets
      </Toggle>
      <small>
        {a && !a.group ? 'Shared storage unavailable on this build. ' : ''}Hold the Home Screen, choose
        Edit → Add Widget and search for Direction. On the Lock Screen, hold to customize and add a
        widget. Tap it to open At a Glance. Updates can lag.
      </small>
      {p.widgetShare && (
        <Toggle
          value={!!p.widgetTimeOnly}
          change={(widgetTimeOnly) => {
            if (!demo) prefs({ widgetTimeOnly, widgetNames: false })
          }}
        >
          Only show times in widgets
        </Toggle>
      )}
      {p.widgetShare && !p.widgetTimeOnly && (
        <Toggle
          value={!!p.widgetNames}
          change={(widgetNames) => {
            if (!demo) prefs({ widgetNames })
          }}
        >
          Show activity names on Home Screen
        </Toggle>
      )}
      <Toggle
        guide="liveFocus"
        value={!!p.liveFocus}
        change={(liveFocus) => {
          if (!demo) prefs({ liveFocus })
        }}
      >
        Show focus as a Live Activity
      </Toggle>
      <small>
        {a && !a.live ? 'Live Activities unavailable or disabled. ' : ''}Start focus to see time on the
        Lock Screen and supported Dynamic Islands. Open Focus to pause or finish. Anyone with your phone
        may see these details.
      </small>
      {p.liveFocus && (
        <Toggle
          value={!!p.liveNames}
          change={(liveNames) => {
            if (!demo) prefs({ liveNames })
          }}
        >
          Include task name in Live Activity
        </Toggle>
      )}
      <h3 data-guide="shortcuts">Siri &amp; Shortcuts</h3>
      <p>
        In Shortcuts, search for All Days Have Direction. Try “Check my day in All Days Have Direction”
        or choose Add a task, Start focus, Open today, Shopping trips or Talk It Out. Review changes in
        the app.
      </p>
      <h3 data-guide="onDevice">Apple Intelligence</h3>
      <small>
        {demo ? 'Practice only' : a?.model ? 'Available on device' : 'Unavailable here'}. In Talk It Out,
        type a note and choose Suggest steps on supported devices. Always review the draft. Organize My
        Thoughts works without a model.
      </small>
      <h3>Private Access</h3>
      <button
        className="outline"
        data-guide="appLock"
        onClick={async () => {
          if (demo) return tell('Practice only. No device authentication.')
          try {
            await (await device()).protect({ enabled: !a?.locked })
            await refresh()
            tell('Planner lock updated.')
          } catch {
            tell('Lock unchanged. Check device passcode or Face ID.')
          }
        }}
      >
        {a?.locked ? 'Turn off planner lock' : 'Enable planner lock'}
      </button>
      <small>
        Use Face ID, Touch ID or device passcode when returning to the app. The lock does not hide
        notifications, exports, widgets or Live Activities. Turn off sharing separately.
      </small>
      <h3>Microphone · {a?.microphone ?? unavailable}</h3>
      <p>
        Record audio in Brain Dump when supported. Tap Record to request access. Talk It Out also accepts
        typing or device keyboard dictation. No native transcription is enabled.
      </p>
      <button
        data-guide="openSettings"
        className="outline"
        onClick={async () => {
          if (!demo)
            try {
              await (await device()).settings()
            } catch {
              tell('Open Settings on your iPhone and select this app.')
            }
        }}
      >
        Open iPhone Settings
      </button>
      {!demo && (
        <>
          <small role="status">{status}</small>
          <button
            className="link"
            onClick={() => {
              void refresh()
              reconcile(undefined, true)
            }}
          >
            Refresh permissions and reminders
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  )
}
export function DestinationEditor({
  stop,
  outing,
  fromSettings = false,
  practice = false,
}: {
  stop: Errand
  outing: string
  fromSettings?: boolean
  practice?: boolean
}) {
  const { d, save, toast, show, close, returnToTour } = useApp()
  const demo = practice || !!returnToTour
  const { access: a, message, tell, refresh } = useAccess(demo)
  const [point, set] = useState<Point | undefined>(stop.destination)
  const [radius, size] = useState(stop.destination?.radius ?? 250)
  const [enabled, enable] = useState(stop.destination?.outing === outing && stop.destination.enabled)
  const [busy, wait] = useState(false)
  const trip = d.journey.outings.find(
    (o) =>
      o.id === outing &&
      o.stops.includes(stop.id) &&
      o.status !== 'Finished' &&
      !o.completed.includes(stop.id),
  )
  const existing = d.journey.errands.filter((x) => x.id !== stop.id && x.destination)
  const active = existing.filter(
    (x) =>
      x.destination?.enabled &&
      !x.done &&
      d.journey.outings.some(
        (o) =>
          o.id === x.destination?.outing &&
          o.status !== 'Finished' &&
          o.stops.includes(x.id) &&
          !o.completed.includes(x.id),
      ),
  )
  const reason =
    !trip || stop.done
      ? 'Choose an unfinished stop.'
      : !a?.regions || a.location !== 'Allowed'
        ? 'Check Location Services and Precise Location.'
        : !allowed(a.notifications) || !d.prefs.iphoneAlerts || !d.prefs.reminders
          ? 'Enable iPhone reminders in Settings.'
          : d.prefs.arrivals === false
            ? 'Arrivals are paused. Resume them in Settings → iPhone Features & Permissions.'
            : d.prefs.quiet
              ? 'Turn off quiet hours before using arrivals.'
              : point && point.accuracy > radius
                ? 'Choose a wider radius or get a more accurate reading.'
                : active.length >= arrivalLimit
                  ? 'Disable another region first.'
                  : active.some(
                        (e) =>
                          e.destination?.latitude === point?.latitude &&
                          e.destination?.longitude === point?.longitude,
                      )
                    ? 'An arrival is already set at this point.'
                    : ''
  const back = () => (trip && !fromSettings ? show(<Trip id={outing} />) : close())
  function commit(destination?: Errand['destination']) {
    if (demo) return tell('Practice only. No real location or reminder is saved.')
    wait(true)
    save(
      {
        journey: {
          ...d.journey,
          errands: d.journey.errands.map((e) => (e.id === stop.id ? { ...e, destination } : e)),
        },
        ...(destination?.enabled && d.prefs.arrivals === undefined
          ? { prefs: { ...d.prefs, arrivals: true } }
          : {}),
      },
      () => {
        back()
        toast(destination ? 'Destination saved. Check alert status in Settings.' : 'Location removed.')
      },
    )
  }
  return (
    <Sheet title={'Destination · ' + stop.name} back={back}>
      <p>
        While at this stop, request one reading. Check the coordinates before saving. A store name cannot
        identify the right branch.
      </p>
      <button
        data-guide="locate"
        disabled={busy}
        className="outline"
        onClick={async () => {
          if (demo) return tell('No location is requested during practice.')
          wait(true)
          tell('')
          try {
            const fix = await (await device()).locate()
            if (!validPoint(fix)) throw Error()
            set(fix)
            enable(false)
          } catch {
            tell('No current location. Check permissions or use the written address.')
          } finally {
            await refresh()
            wait(false)
          }
        }}
      >
        <MapPin />
        {busy ? 'Please wait…' : 'Use My Location'}
      </button>
      {existing.length > 0 && (
        <label>
          Reuse saved destination
          <select
            value=""
            onChange={(e) => {
              const other = existing.find((x) => x.id === e.target.value)
              if (other) {
                set(other.destination)
                enable(false)
              }
            }}
          >
            <option value="">Select a location</option>
            {existing.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {point && (
        <strong>
          {point.latitude.toFixed(5)}, {point.longitude.toFixed(5)} · accuracy about{' '}
          {Math.ceil(point.accuracy)} m
        </strong>
      )}
      <label data-guide="radius">
        Arrival radius
        <select value={radius} onChange={(e) => size(+e.target.value)}>
          {[100, 250, 500, 1000].map((n) => (
            <option value={n} key={n}>
              {n} meters
            </option>
          ))}
        </select>
      </label>
      <Toggle guide="arrival" value={enabled} change={enable}>
        Remind Me When I Arrive
      </Toggle>
      <small>
        Saving with this on enables arrival reminders. Each entry may alert again. Disable it here or
        pause all in Settings. Locations are included in private backups.
      </small>
      {enabled && reason && !demo && <p role="alert">{reason}</p>}
      <button
        data-guide="savePoint"
        className="primary"
        disabled={!demo && (busy || !point || (enabled && !!reason))}
        onClick={() => {
          if (point) commit({ ...point, outing, radius, enabled })
          else tell('Practice only. No location saved.')
        }}
      >
        Confirm and save destination
      </button>
      {stop.destination && (
        <button className="outline" disabled={busy} onClick={() => commit()}>
          Remove saved location and reminder
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </Sheet>
  )
}
