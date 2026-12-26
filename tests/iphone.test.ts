import { it, expect } from 'vitest'
import { initial } from '../src/core/schedule'
import { newSeries, blank } from '../src/core/model'
import { begin, pause, resume } from '../src/core/timer'
import { proactive } from '../src/core/proactive'
import { readBackup } from '../src/core/storage'
import { example, stores } from '../src/ui/practiceData'
import { summary, requests, validPoint, allowed } from '../src/core/iphone'
const date = '2026-03-07',
  now = +new Date(date + 'T09:00:00')
const access = {
  notifications: 'Allowed',
  location: 'Allowed',
  microphone: 'Not requested',
  regions: true,
}
function data() {
  const d = initial(false)
  d.prefs.iphoneAlerts = true
  d.series.push(
    newSeries({ ...blank(date), title: 'Private', time: '12:00', fixed: true, reminder: 15 }),
  )
  return d
}
it('requires authorization and opted-in preferences, honors privacy and quiet hours', () => {
  const d = data()
  for (const notifications of ['Denied', 'Not requested', 'Unknown'])
    expect(requests(d, now, { ...access, notifications })).toEqual([])
  expect(allowed('Provisional')).toBe(true)
  expect(requests(d, now, access)[0].body).not.toContain('Private')
  d.prefs.iphoneDetails = true
  expect(requests(d, now, access)[0].body).toContain('Private')
  Object.assign(d.prefs, { quiet: true, from: '11:00', to: '13:00' })
  expect(requests(d, now, access)).toEqual([])
  d.prefs.quiet = false
  d.prefs.iphoneAlerts = false
  expect(requests(d, now, access)).toEqual([])
})
it('reschedules one stable ID, cancels on delete, sorts recurring and prep, respects local DST', () => {
  const d = data(),
    s = d.series[0]
  const original = requests(d, now, access)[0]
  s.task.time = '13:00'
  const moved = requests(d, now, access)[0]
  expect(moved.id).toEqual(original.id)
  expect(moved.at! - original.at!).toBe(3600000)
  s.days = [0, 6]
  d.proactive = proactive.parse({
    lists: [
      {
        id: 'list',
        ref: s.id + '_' + date,
        name: 'Prepare',
        steps: [],
        travel: 30,
        buffer: 0,
        notify: true,
      },
    ],
  })
  const rows = requests(d, now, access)
  expect(rows[0].id).toMatch(/^prep-/)
  expect(rows[2].at).toEqual(+new Date('2026-03-08T12:45:00'))
  expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length)
  d.series = []
  expect(requests(d, now, access)).toEqual([])
})
it('transition, timer pause, resume, cancellation, restart and bounded scheduling', () => {
  const d = data()
  d.series[0].task.reminder = null
  d.prefs.transition = true
  d.prefs.lead = 10
  expect(requests(d, now, access)[0].at).toBe(+new Date(date + 'T11:50:00'))
  d.timer = begin('Study', 1800000, now)
  expect(requests(d, now, access)).toEqual(requests(JSON.parse(JSON.stringify(d)), now, access))
  expect(requests(d, now, access)).toHaveLength(3)
  d.timer = pause(d.timer, now + 60000)
  expect(requests(d, now, access)).toHaveLength(1)
  d.timer = resume(d.timer, now + 120000)
  expect(requests(d, now + 120000, access)[1].at).toBe(now + 1860000)
  d.series = Array.from({ length: 80 }, () => newSeries(d.series[0].task))
  expect(requests(d, now, access)).toHaveLength(60)
})
it('validates coordinates, rejects duplicates, limits regions and handles permission loss and restore', () => {
  const d = data()
  d.series = []
  d.prefs.arrivals = true
  const point = {
    latitude: 40,
    longitude: -72,
    accuracy: 30,
    radius: 250,
    enabled: true,
    outing: example.id,
  }
  expect(validPoint({ ...point, longitude: 190 })).toBe(false)
  expect(validPoint({ ...point, latitude: NaN })).toBe(false)
  d.journey.errands = Array.from({ length: 16 }, (_, i) => ({
    ...stores[0],
    id: 'e' + i,
    destination: { ...point, latitude: 40 + i },
  }))
  d.journey.outings = [{ ...example, items: [], stops: d.journey.errands.map((e) => e.id) }]
  expect(requests(d, now, access)).toHaveLength(12)
  for (const location of ['Denied', 'Approximate', 'Services disabled', 'Restricted'])
    expect(requests(d, now, { ...access, location })).toHaveLength(0)
  expect(requests(d, now, { ...access, regions: false })).toHaveLength(0)
  d.journey.errands.forEach((e) => (e.destination = point))
  expect(requests(d, now, access)).toHaveLength(1)
  const restored = readBackup(JSON.stringify(d))
  expect(restored.journey.errands[0].destination?.enabled).toBe(false)
  expect(requests(restored, now, access)).toHaveLength(0)
  point.accuracy = 300
  expect(requests(d, now, access)).toHaveLength(0)
  point.accuracy = 10
  point.enabled = false
  expect(requests(d, now, access)).toHaveLength(0)
  point.enabled = true
  d.journey.outings[0].status = 'Finished'
  expect(requests(d, now, access)).toHaveLength(0)
  point.latitude = 200
  expect(() => readBackup(JSON.stringify(d))).toThrow()
})

it('shares only an opted-in agenda summary and keeps a live timer independent of widgets', () => {
  const d = data()
  const p = d.prefs
  d.timer = begin('Private timer title', 1800000, now)
  expect(JSON.stringify(summary(d, now))).toBe('{"share":false,"remaining":0}')
  p.liveFocus = true
  expect(summary(d, now).finish).toBe(now + 1800000)
  expect(summary(d, now).session).toBe(d.timer.id)
  expect(summary(d, now + 1800000).session).toBeUndefined()
  d.timer = pause(d.timer, now + 60000)
  expect(summary(d, now + 60000).paused).toBe(1740)
  p.widgetShare = true
  const redacted = summary(d, now)
  expect(redacted.remaining).toBe(1)
  expect(redacted.next).toBe(+new Date(date + 'T12:00:00'))
  expect(JSON.stringify(redacted)).not.toContain('Private')
  p.widgetNames = true
  expect(summary(d, now).name).toBe('Private')
  expect(summary(d, now + 10800000).name).toBeUndefined()
  const restored = readBackup(JSON.stringify(d))
  expect(restored.prefs.widgetNames).toBe(false)
  expect(restored.prefs.widgetShare).toBe(false)
  expect(restored.prefs.liveFocus).toBe(false)
})

it('projects fixed appointments and honors independent time-only, live detail and termination choices', () => {
  const d = data()
  Object.assign(d.prefs, { widgetShare: true, widgetNames: true, widgetTimeOnly: true, liveFocus: true })
  d.timer = begin('Sensitive', 600000, now)
  const clock = summary(d, now)
  expect(clock.remaining).toBe(0)
  expect(clock.fixed).toBe(+new Date(date + 'T12:00:00'))
  expect(clock.name).toBeUndefined()
  expect(clock.activityTitle).toBeUndefined()
  d.prefs.liveNames = true
  expect(summary(d, now).activityTitle).toBe('Sensitive')
  d.timer.plan += 300000
  expect(summary(d, now).finish).toBe(now + 900000)
  expect(summary(d, now + 900000).session).toBeUndefined()
  d.timer = null
  expect(summary(d, now).finish).toBeUndefined()
  expect(summary(d, now).session).toBeUndefined()
})
