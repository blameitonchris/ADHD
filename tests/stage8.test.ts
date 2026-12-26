import { it, expect } from 'vitest'
import { initial } from '../src/core/schedule'
import { readBackup, serializeBackup } from '../src/core/storage'
import { blank, newSeries } from '../src/core/model'
import { track, reconcileChange, records } from '../src/core/changes'
import { busyFor, localLibraries, publishCalendar, occurrences } from '../src/core/calendar'

it('round trips pin order, hiding, comeback and prior tutorial records', () => {
  const d = initial(false)
  expect(readBackup(serializeBackup(d)).prefs.favorites).toBeUndefined()
  Object.assign(d.prefs, {
    favorites: ['Brain Dump', 'Talk It Out'],
    hideFavorites: true,
    comebackDays: 7,
  })
  d.learn = {
    done: ['today'],
    path: 'today',
    step: 0,
    finished: false,
    paused: true,
    hands: true,
    dismissed: true,
  }
  const copy = readBackup(serializeBackup(d))
  expect(copy.prefs).toMatchObject({
    favorites: d.prefs.favorites,
    comebackDays: 7,
    hideFavorites: true,
  })
  expect(copy.learn).toEqual(d.learn)
  d.prefs.favorites = ['Brain Dump', 'Brain Dump']
  expect(() => readBackup(serializeBackup(d))).toThrow()
})
it('tracks local changes without copying content and keeps tombstones across restore', () => {
  const a = initial(false)
  const b = structuredClone(a)
  const row = newSeries({ ...blank('2026-12-15'), title: 'Private appointment' })
  b.series.push(row)
  const create = track(a, b, undefined, 'b')
  const key = 'series/' + row.id
  expect(records(b).get(key)).toEqual(row)
  expect(JSON.stringify(create)).not.toContain(row.task.title)
  const removed = track(b, a, create, 'c')
  expect(removed.records.find((r) => r.key === key)).toEqual({
    key,
    revision: 'c',
    base: 'b',
    deleted: true,
  })
  const restored = track(a, readBackup(serializeBackup(b)), removed, 'd')
  expect(restored.records.find((r) => r.key === key)).toEqual({
    key,
    revision: 'd',
    base: 'c',
    deleted: false,
  })
  expect(track(b, b, restored, 'e')).toEqual(restored)
})
it('classifies two independent offline edits and concurrent deletion without applying either', () => {
  const a = { key: 'prefs', revision: 'a', base: null, deleted: false, value: 'a' }
  const b = { ...a, revision: 'b', base: 'a', value: 'b' },
    c = { ...b, revision: 'c', value: 'c' }
  expect(reconcileChange(undefined, a).state).toBe('candidate')
  expect(reconcileChange(a, b).state).toBe('candidate')
  expect(reconcileChange(b, a).state).toBe('stale')
  expect(reconcileChange(b, b).state).toBe('duplicate')
  expect(reconcileChange(b, c)).toEqual({ state: 'conflict', local: b, incoming: c })
  expect(reconcileChange(b, { ...c, deleted: true, value: undefined }).state).toBe('conflict')
  expect(() => reconcileChange(a, { ...a, value: 'wrong' })).toThrow()
  expect(() => reconcileChange(a, { ...b, deleted: true })).toThrow()
})
it('isolates selected calendar occurrences, handles midnight and ignores free time', () => {
  const d = initial(false)
  localLibraries.add(d)
  const event = {
    id: '1',
    title: 'Sensitive',
    allDay: false,
    busy: true,
    start: +new Date(2026, 10, 1, 23, 50),
    end: +new Date(2026, 10, 2, 0, 15),
  }
  const rows = occurrences(
    [event, event, { ...event, id: '2', busy: false }, { ...event, end: 0 }],
    false,
  )
  expect(rows).toHaveLength(2)
  expect(JSON.stringify(rows)).not.toContain(event.title)
  publishCalendar(rows)
  expect(busyFor(d, '2026-11-01').map((x) => x.task.minutes)).toEqual([10])
  expect(busyFor(d, '2026-11-02')[0].task.minutes).toBe(15)
  expect(busyFor(structuredClone(d), '2026-11-02')).toEqual([])
  publishCalendar([])
  expect(busyFor(d, '2026-11-02')).toEqual([])
})
it('rejects unfamiliar fields before replacing any data', () => {
  const library = JSON.parse(serializeBackup(initial(false)))
  library.prefs.newerSetting = true
  expect(() => readBackup(JSON.stringify(library))).toThrow()
})

import { overlaps } from '../src/core/schedule'
import { summary } from '../src/core/iphone'
it('reserves external busy times and projects only the time with sharing enabled', () => {
  const d = initial(false)
  localLibraries.add(d)
  const start = +new Date(2026, 5, 2, 9)
  const e = {
    id: 'private-id',
    title: 'Confidential',
    busy: true,
    allDay: false,
    start,
    end: start + 3600000,
  }
  publishCalendar(occurrences([e, { ...e, start: start + 86400000, end: e.end + 86400000 }], true))
  const task = { ...blank('2026-06-02'), time: '09:30' }
  expect(overlaps(d, task)).toHaveLength(1)
  expect(overlaps(d, { ...task, day: '2026-06-03' })).toHaveLength(1)
  expect(summary(d, start - 60000).fixed).toBeUndefined()
  d.prefs.widgetShare = true
  const day = summary(d, start - 60000)
  expect(day.fixed).toBe(start)
  expect(JSON.stringify([day, serializeBackup(d)])).not.toMatch(/Confidential|private-id/)
  publishCalendar([])
  expect(overlaps(d, task)).toEqual([])
})
