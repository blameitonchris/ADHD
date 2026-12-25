import { describe, it, expect } from 'vitest'
import { blank, newSeries, schema, type Data } from '../src/core/model'
import {
  agenda,
  initial,
  occurs,
  onDay,
  overlaps,
  putItem,
  replan,
  suggest,
  removeSamples,
} from '../src/core/schedule'
import {
  begin,
  elapsed,
  extend,
  finish,
  pause,
  planned,
  remaining,
  resume,
} from '../src/core/timer'
import { due, quiet } from '../src/core/reminders'
import { readBackup } from '../src/core/storage'
import { shift, localDate, digital } from '../src/core/time'
import { stats } from '../src/core/insights'

const day = '2026-03-06'
const now = +localDate(day, '12:00')
const task = { ...blank(day), title: 'Paint', time: '12:00', minutes: 30 }
function plan() {
  const d = initial(false)
  d.series = [
    newSeries({ ...task }),
    newSeries({ ...task, title: 'Appointment', time: '12:20', fixed: true, minutes: 60 }),
  ]
  return d
}
describe('Local calendar', () => {
  it('repeats selected weekdays at a two-week interval, including the end date', () => {
    const s = { ...newSeries(task), days: [1, 5], every: 2, until: '2026-03-23' }
    const dates = Array.from({ length: 32 }, (_, i) => shift(day, i - 3)).filter((date) =>
      occurs(s, date),
    )
    expect(dates).toEqual([day, '2026-03-16', '2026-03-20'])
    expect(occurs({ ...s, every: 1 }, '2026-03-23')).toBe(true)
  })
  it('preserves a changed day when editing the whole series', () => {
    const d = plan()
    d.series[0].days = [5]
    const i = onDay(d, day)[0]
    d.changes = putItem(d, { ...i, task: { ...i.task, day: shift(day, 1) } })
    d.series[0].task = { ...task, title: 'Art' }
    expect(onDay(d, day)).toHaveLength(1)
    expect(onDay(d, shift(day, 1))[0].task.title).toBe('Paint')
    expect(onDay(d, shift(day, 7))[0].task.title).toBe('Art')
  })
  it('detects a conflict and prioritizes a live fixed event', () => {
    const d = plan()
    expect(overlaps(d, task, onDay(d, day)[0].key)).toHaveLength(1)
    expect(agenda(d, now + 21 * 60000).current.task.title).toBe('Appointment')
  })
  it('includes activities across midnight and excludes finished ones', () => {
    const d = plan()
    d.series[0].task.time = '23:55'
    const midnight = +localDate(shift(day, 1), '00:00')
    expect(agenda(d, midnight).current.task.title).toBe('Paint')
    d.changes = [{ ...onDay(d, day)[1], status: 'Completed' }]
    expect(agenda(d, midnight).current).toBeUndefined()
  })
  it('reset leaves fixed events and completed history untouched, fits around busy time', () => {
    const d = plan()
    d.series.push(newSeries({ ...task, title: 'Already done', time: null }))
    d.changes = [{ ...onDay(d, day)[2], status: 'Completed' }]
    const rows = onDay(d, day),
      before = structuredClone(d)
    const next = replan(d, new Date(now), rows, { [rows[0].key]: { minutes: 25, action: 'Fit' } })
    expect(next.map((i) => i.task.time)).toEqual(['13:20'])
    expect(d).toEqual(before)
    expect(suggest(rows, 'Low', 35)).toEqual([rows[0]])
  })
  it('does not move the active focus item during reset', () => {
    const d = plan(),
      rows = onDay(d, day)
    d.timer = begin('Paint', 60000, now, rows[0])
    expect(replan(d, new Date(now), rows, {})).toEqual([])
  })
  it('only removes sample activities', () => {
    const d = initial(true, new Date(now))
    d.series.push(newSeries(task))
    expect(onDay({ ...d, ...removeSamples(d) }, day)).toHaveLength(1)
  })
})
describe('Elapsed time and journal', () => {
  it('recovers after suspension, reload, pause and extension', () => {
    const t = begin('Reading', 60000, now)
    const paused = pause(t, now + 20000)
    const restored = resume(JSON.parse(JSON.stringify(paused)), now + 80000)
    expect(remaining(restored, now + 100000)).toBe(20000)
    expect(elapsed(restored, now + 145000)).toBe(85000)
    expect(remaining(extend(restored, 10, now + 145000), now + 145000)).toBe(600000)
    expect(digital(3602000)).toBe('01:00:02')
  })
  it('keeps partial progress and notes through export and reload', () => {
    const d = plan(),
      item = onDay(d, day)[0]
    d.timer = begin('Paint', 1800000, now, item)
    const next = { ...d, ...finish(d, item, d.timer, 'Partial', 60000, 'Do the sky', now + 60000) }
    const saved = readBackup(JSON.stringify(next))
    expect(saved.entries[0].text).toBe('Do the sky')
    expect(saved.timer).toBe(null)
    expect(onDay(saved, day)[0].status).toBe('Partial')
    expect(planned(saved, item)).toBe(29 * 60000)
    expect(stats(saved, day, 1).actual).toBe(60000)
  })
  it('records postponement and makes a related anytime activity for tomorrow', () => {
    const d = plan(),
      i = onDay(d, day)[0]
    const next = { ...d, ...finish(d, i, null, 'Postponed', 0, '', now) }
    expect(onDay(next, shift(day, 1))[0]).toMatchObject({ group: i.group, task: { time: null } })
  })
  it('rejects corrupt and invalid imports', () => {
    const d = plan()
    expect(() => readBackup('{')).toThrow()
    expect(() => readBackup('{"version":2}')).toThrow()
    d.series[0].task.minutes = -1
    expect(() => readBackup(JSON.stringify(d))).toThrow()
    expect(schema.safeParse(initial(true)).success).toBe(true)
  })
})
describe('Reminder delivery', () => {
  it('collects due reminders after wake without duplicate delivery', () => {
    const d: Data = plan()
    d.series[0].task.reminder = 5
    expect(due(d, now - 360000)).toHaveLength(0)
    d.notices = due(d, now)
    expect(d.notices).toHaveLength(1)
    expect(due(d, now + 5000)).toHaveLength(0)
  })
  it('checks the active clock, respects quiet hours and the reminder switch', () => {
    const d = plan()
    d.timer = begin('Break', 600000, now)
    expect(due(d, now + 300000)[0].text).toMatch(/Five/)
    expect(due(d, now + 600000)[0].text).toMatch(/planned time/)
    d.prefs.quiet = true
    expect(quiet(d.prefs, localDate(day, '23:50'))).toBe(true)
    expect(quiet(d.prefs, localDate(day, '06:00'))).toBe(true)
    expect(quiet(d.prefs, localDate(day, '11:00'))).toBe(false)
    d.prefs.reminders = false
    expect(due(d, now + 600000)).toHaveLength(0)
  })
})

it('rejects a timer detached from its plan', () => {
  const data = plan()
  data.timer = begin('Painting', 60000, now, onDay(data, day)[0])
  expect(readBackup(JSON.stringify(data)).timer?.title).toBe('Painting')
  data.series = []
  expect(() => readBackup(JSON.stringify(data))).toThrow('Invalid active timer')
})

import { windowBeforeFixed, guidance } from '../src/core/schedule'
import { upgrade } from '../src/core/storage'
it('upgrades the original snapshot with a paused timer, energy, notes and media', () => {
  const d = plan()
  d.energy = { day, level: 'Medium' }
  d.timer = pause(begin('Paint', 600000, now, onDay(d, day)[0]), now + 10000)
  d.entries.push({
    id: 'a',
    at: now,
    group: null,
    title: null,
    text: 'My work',
    media: [{ kind: 'audio', data: 'data:audio/webm;base64,YQ==' }],
  })
  const old = { ...d, version: 1, projects: undefined }
  expect(upgrade(old)).toEqual(d)
  expect(readBackup(JSON.stringify(old))).toEqual(d)
  expect(() => upgrade({ ...old, version: 3 })).toThrow()
})
it('ranks flexible activities inside the fixed window and explains the constraint', () => {
  const d = plan()
  d.series.push(
    newSeries({ ...task, title: 'Read', minutes: 8, energy: 'Low' }),
    newSeries({ ...task, title: 'Call', priority: 'High', minutes: 12 }),
  )
  const { limit } = windowBeforeFixed(d, now)
  expect(limit).toBe(20)
  expect(guidance(d, now)).toContain('20 min')
  expect(suggest(onDay(d, day), 'Low', limit).map((i) => i.task.title)).toEqual(['Call', 'Read'])
  expect(windowBeforeFixed(d, now + 21 * 60000).limit).toBe(0)
})
it('uses actual linked time once across repeated activities', () => {
  const d = plan(),
    i = onDay(d, day)[0]
  d.projects.push({
    title: 'Landscape',
    category: 'general',
    description: '',
    id: 'art',
    status: 'Archived',
    start: day,
    target: null,
    groups: [i.group],
    milestones: [],
    history: [],
  })
  Object.assign(d, finish(d, i, null, 'Partial', 71000, 'Next steps', now))
  Object.assign(d, finish(d, i, null, 'Completed', 22000, 'Done', now))
  const restored = readBackup(JSON.stringify(d))
  expect(stats(restored, day, 7).projects[0].ms).toBe(93000)
  expect(stats(restored, shift(day, -1), 7).projects).toEqual([])
})
it('respects custom transition leads and repeated prompts without duplicate alerts', () => {
  const d = plan()
  d.prefs.transition = true
  d.prefs.lead = 5
  expect(due(d, now - 6 * 60000)).toHaveLength(0)
  expect(due(d, now - 5 * 60000)).toHaveLength(1)
  d.prefs.transition = false
  d.prefs.interval = 2
  d.timer = begin('Rest', 600000, now)
  d.notices = due(d, now + 120000)
  expect(d.notices).toHaveLength(1)
  expect(due(d, now + 121000)).toHaveLength(0)
  expect(due(d, now + 240000)[0].text).toContain('4 minutes')
})

import { budget, week, estimate, rescue, nextFixed } from '../src/core/everyday'
it('allocates overlapping minutes once and reports both conflicts', () => {
  const b = budget(plan(), day)
  expect(b.overlap).toBe(10)
  expect(b.conflicts.size).toBe(2)
  expect(b.totals).toMatchObject({ Fixed: 60, Flexible: 20, Free: b.capacity - 80 })
})
it('rescues the last activity and counts actual session minutes for reflection and coaching', () => {
  const d = plan(),
    i = onDay(d, day)[0]
  for (const n of [41, 180, 43, 42]) {
    const ms = n * 60000
    Object.assign(
      d,
      finish(d, i, begin('Paint', 1800000, now, i), 'Completed', ms, 'Paint ' + n, now + ms),
    )
    if (n === 43) expect(estimate(d, i.group)).toBeNull()
  }
  expect(estimate(d, i.group)).toEqual({ minutes: 45, count: 3, median: 42 })
  expect(rescue(d).item?.key).toBe(i.key)
  expect(rescue(d).note?.text).toBe('Paint 42')
  expect(week(d, day).actual).toBe(306 * 60000)
})
it('upgrades v2 and restores thoughts, routines and an active momentum timer', () => {
  const d = plan()
  expect(readBackup(JSON.stringify({ ...d, version: 2, thoughts: undefined }))).toEqual(d)
  d.timer = { ...begin('Try', 120000, now), momentum: true }
  d.prefs.ritual = true
  d.thoughts.push({
    id: 'idea',
    state: 'Inbox',
    text: 'Try',
    at: now,
    media: [],
    title: null,
    group: null,
  })
  expect(readBackup(JSON.stringify(d))).toEqual(d)
})
it('finds the next fixed appointment after a skipped repeat', () => {
  const d = plan()
  d.series[1].days = [5]
  d.changes = [{ ...onDay(d, day)[1], status: 'Skipped' }]
  expect(nextFixed(d, now).fixed.task.day).toBe(shift(day, 7))
})

import { recommend, garden, message } from '../src/core/companion'
it('previews with transition buffers, cutoff and no fixed changes', () => {
  const d = plan(),
    rows = onDay(d, day),
    original = structuredClone(d)
  const choices = { [rows[0].key]: { minutes: 17, action: 'Fit' as const } }
  expect(replan(d, new Date(now), rows, choices, 5, '14:00').map((i) => i.task.time)).toEqual([
    '13:25',
  ])
  expect(replan(d, new Date(now), rows, choices, 5, '13:30')[0].task.time).toBeNull()
  expect(d).toEqual(original)
})
it('prioritizes important work then energy fit without losing breaks', () => {
  const i = onDay(plan(), day)[0]
  const hard = { ...i, task: { ...task, energy: 'High' as const } },
    rest = { ...i, task: { ...task, category: 'break' } },
    urgent = { ...i, task: { ...task, priority: 'High' as const } }
  expect(recommend([hard, rest, i, urgent], 'Low')).toEqual([urgent, rest, i, hard])
})
it('garden uses only logged time and backups preserve companion options', () => {
  const d = plan()
  expect(garden(d).every((x) => !x.growth)).toBe(true)
  d.timer = { ...begin('Read', 120000, now), companion: 'Guided', category: 'learn' }
  d.prefs.room = 'woods'
  d.prefs.volume = 0.17
  expect(readBackup(JSON.stringify(d))).toEqual(d)
  Object.assign(d, finish(d, undefined, d.timer, 'Stopped', 30000, '', now + 30000))
  expect(garden(d).map((x) => x.ms)).toEqual([0, 30000, 0, 0, 0])
  expect(garden(d)[1].growth).toBeGreaterThan(0)
})
it('formats only selected progress fields', () => {
  expect(message('Starting', '', '', '')).toBe('Starting')
  expect(message('', 'Reading', '', 'See you')).toBe('Activity · Reading\nSee you')
})

import { inspectBackup, serializeBackup } from '../src/core/storage'
it('dates backups, validates legacy versions, and rejects duplicate and corrupt records', () => {
  const d = plan()
  const raw = serializeBackup(d),
    copy = JSON.parse(raw)
  expect(copy.backupVersion).toBe(1)
  expect(Date.parse(inspectBackup(raw).exportedAt!)).toBeGreaterThan(0)
  expect(inspectBackup(JSON.stringify(d)).exportedAt).toBeUndefined()
  for (const patch of [
    { backupVersion: 9 },
    { exportedAt: 'bad' },
    { series: [...d.series, d.series[0]] },
    {
      entries: [
        {
          id: 'n',
          group: null,
          title: null,
          at: now,
          text: 'a',
          media: [{ kind: 'audio', data: 'data:audio/webm;base64,ab' }],
        },
      ],
    },
  ]) {
    expect(() => readBackup(JSON.stringify({ ...copy, ...patch }))).toThrow()
  }
})
it('reconciles changed or canceled recurring appointments without firing old times', () => {
  const d = plan()
  d.series[1].days = [5]
  d.series[1].task.reminder = 5
  const item = onDay(d, day)[1]
  d.changes = [{ ...item, task: { ...item.task, time: '13:00' } }]
  expect(due(d, now + 15 * 60000)).toEqual([])
  d.notices = due(d, now + 55 * 60000)
  expect(d.notices).toHaveLength(1)
  expect(due(readBackup(serializeBackup(d)), now + 56 * 60000)).toEqual([])
  d.changes = [{ ...item, deleted: true }]
  expect(due(d, now + 15 * 60000)).toEqual([])
  expect(due(d, +localDate(shift(day, 7), '12:15'))).toHaveLength(1)
})
it('uses original completion time after sleep and avoids late five-minute alerts', () => {
  const d = plan()
  d.timer = begin('Read', 600000, now)
  expect(due(d, now + 550000)).toEqual([])
  expect(due(d, now + 900000)[0].at).toBe(now + 600000)
})

import { options, bridge, simplify, applyPlan } from '../src/core/intelligence'
describe('Intelligent companion', () => {
  const now = +new Date(day + 'T10:00:00')
  function sample() {
    const d = initial(false)
    d.series = [
      newSeries({
        ...task,
        title: 'Painting',
        steps: [
          { id: 'a', title: 'Sketch', minutes: 7, done: false },
          { id: 'b', title: 'Unknown', done: false },
        ],
      }),
      newSeries({ ...task, title: 'Visit', fixed: true, time: '10:10' }),
    ]
    return d
  }
  it('uses saved step durations, buffers and genuine availability', () => {
    const d = sample(),
      original = structuredClone(d)
    expect(options(d, now, 10).picks.map((p) => p.title)).toEqual(['Sketch'])
    expect(options(d, now).picks[0].reason).toContain('unfinished')
    expect(options(d, now, 6).picks).toEqual([])
    expect(options(d, now + 600000).limit).toBe(0)
    expect(d).toEqual(original)
    d.prefs.ritual = true
    expect(options(d, now).limit).toBe(4)
  })
  it('filters high demand, completed items and closed steps', () => {
    const d = sample()
    d.energy = { day, level: 'Low' }
    d.series[0].task.energy = 'High'
    expect(options(d, now).picks).toEqual([])
    d.energy = null
    d.series[0].task.steps[0].done = true
    expect(options(d, now).picks).toEqual([])
    d.changes = [{ ...onDay(d, day).find((i) => !i.task.fixed)!, status: 'Completed' }]
    expect(options(d, now + 3600000).picks).toEqual([])
  })
  it('protects overlapping fixed blocks and postpones only approved occurrences', () => {
    const d = sample()
    d.series.push(newSeries({ ...task, fixed: true, time: '10:15' }))
    const prior = structuredClone(d),
      plan = simplify(d, now, new Set())
    expect(plan.changes).toHaveLength(1)
    expect(simplify(d, now, new Set([plan.changes[0].key])).changes[0].task.time).toBe('10:50')
    const patch = applyPlan(d, plan.changes, day)
    expect(d).toEqual(prior)
    expect(patch.changes[0].status).toBe('Postponed')
    expect(patch.series.at(-1)?.group).toBe(d.series[0].group)
    expect(onDay({ ...d, ...patch }, day).filter((i) => i.task.fixed)).toEqual(
      plan.rows.filter((i) => i.task.fixed),
    )
  })
  it('migrates v3 media and keeps only real linked project progress', () => {
    const d = sample()
    const p: Data['projects'][number] = {
      id: 'p',
      title: 'Project',
      description: '',
      start: day,
      target: null,
      category: 'general',
      status: 'Active',
      history: [{ at: now, text: 'Saved' }],
      groups: [d.series[0].group],
      milestones: [{ id: 'm', title: 'First', done: true }],
    }
    d.projects = [p]
    expect(bridge(d, p, day).last).toBeUndefined()
    d.entries = [
      {
        id: 'n',
        at: now,
        group: p.groups[0],
        title: null,
        text: 'Next time',
        media: [
          { kind: 'photo', data: 'data:image/png;base64,AAAA' },
          { kind: 'audio', data: 'data:audio/webm;base64,AAAA' },
        ],
      },
    ]
    const old = { ...d, companion: undefined }
    const restored = upgrade(old)
    expect(restored).toEqual(d)
    const b = bridge(restored, p, day)
    expect(b.notes).toEqual(d.entries)
    expect(b.done).toEqual(p.milestones)
    expect(b.progress).toEqual(p.history)
    restored.companion.pins = ['n']
    restored.companion.disabled = ['waiting']
    restored.companion.strategies = [
      {
        name: 'Slow',
        description: '',
        when: '',
        category: 'Ideas',
        created: now,
        notes: '',
        id: 's',
        archived: false,
        pinned: true,
        tool: 'Momentum',
        link: p.id,
        reflections: [{ at: now, tried: true, help: 'Yes', again: true, text: 'Useful' }],
      },
    ]
    expect(readBackup(serializeBackup(restored))).toEqual(restored)
    expect(() => upgrade({ ...d, companion: { ...d.companion, version: 2 } })).toThrow()
  })
})

import {
  balance,
  assign,
  after,
  anniversary,
  ready,
  findings,
  guideTimer,
  routineTask,
} from '../src/core/life'
import { type Routine, type Letter, type Experiment } from '../src/core/model'
describe('Life Companion', () => {
  const at = +new Date(day + 'T10:00:00')
  const routine: Routine = {
    id: 'morning',
    name: 'Morning',
    category: 'general',
    icon: 'Sunrise',
    short: true,
    description: '',
    schedule: null,
    steps: [
      { id: 'water', title: 'Water', minutes: 2, essential: true, notes: '' },
      { id: 'read', title: 'Read', minutes: 8, essential: false, notes: '' },
    ],
  }
  const letter: Letter = {
    id: 'mail',
    name: 'Private',
    text: 'Secret',
    media: [
      { kind: 'audio', data: 'data:audio/webm;base64,AAAA' },
      { kind: 'photo', data: 'data:image/png;base64,AAAA' },
    ],
    day,
    opened: null,
    archived: false,
    early: false,
    notify: true,
    project: null,
    milestone: null,
    area: null,
    created: at - 86400000,
  }
  it('shows planned and unassigned time separately, never counts overlapping minutes twice', () => {
    const d = initial(false)
    d.series = [newSeries(task)]
    d.life.areas = [
      {
        name: 'Art',
        id: 'art',
        categories: [],
        groups: [],
        priority: 'High',
        target: 30,
        hidden: false,
        color: '#348123',
      },
    ]
    d.life.areas = assign(d.life.areas, 'art', 'groups', d.series[0].group)
    const item = onDay(d, day)[0]
    for (const [n, minutes] of [0, 15, 45].entries()) {
      const start = at + minutes * 60000,
        t = begin('Paint', 1800000, start, n === 2 ? undefined : item)
      Object.assign(d, finish(d, undefined, t, 'Stopped', 1800000, '', start + 1800000))
    }
    const [a, b] = balance(d, day, 7)
    expect(a.planned).toBe(1800000)
    expect(a.actual).toBe(2700000)
    expect(a.percent).toBe(60)
    expect(b.actual).toBe(1800000)
    expect(b.id).toBe('')
    expect(readBackup(serializeBackup(d)).life.areas).toEqual(d.life.areas)
  })
  it('opens only on a due date or a genuinely completed milestone and keeps alerts generic', () => {
    const d = initial(false)
    d.life.letters = [letter]
    expect(ready(d, letter, '2026-03-05')).toBe(false)
    expect(ready(d, letter, '2027-03-05')).toBe(true)
    expect(after('2024-01-31', 1, true)).toBe('2024-02-29')
    expect(after('2024-01-31', 2, false)).toBe('2024-02-02')
    const m = { ...letter, day: null, project: 'p', milestone: 'step' }
    d.projects = [
      {
        id: 'p',
        title: 'Project',
        description: '',
        category: 'general',
        start: day,
        target: null,
        status: 'Active',
        groups: [],
        history: [],
        milestones: [{ id: 'step', title: 'Goal', done: false }],
      },
    ]
    expect(ready(d, m, day)).toBe(false)
    d.projects[0].milestones[0].done = true
    expect(ready(d, m, day)).toBe(true)
    d.notices = due(d, at)
    expect(d.notices).toHaveLength(1)
    expect(d.notices[0].text).not.toMatch(/Private|Secret/)
    expect(due(d, at)).toEqual([])
  })
  it('summarizes observed days separately from check-ins', () => {
    const check = {
      at,
      tried: true,
      help: 'Yes' as const,
      rating: null,
      text: '',
      media: [],
      feel: '',
    }
    const x: Experiment = {
      id: 'x',
      name: 'Walk',
      idea: 'Walk',
      why: '',
      start: day,
      end: null,
      frequency: '',
      question: '',
      notes: '',
      link: null,
      status: 'Paused',
      finding: '',
      routine: null,
      strategy: null,
      checks: [
        { ...check, id: 'a' },
        { ...check, id: 'b', help: 'No' },
        { ...check, id: 'c', tried: false, at: at + 86400000 },
      ],
    }
    expect(findings(x)).toEqual({ days: 1, count: 2, helpful: 1 })
  })
  it('shortens only with consent and keeps step outcomes in timer history', () => {
    const d = initial(false)
    d.life.routines = [routine]
    d.series = [newSeries(routineTask(routine, day), routine.id)]
    const item = onDay(d, day)[0],
      keys = new Set([item.key])
    expect(simplify(d, at, keys).changes[0].task.minutes).toBe(10)
    expect(simplify(d, at, keys, keys).changes[0].task.minutes).toBe(2)
    const t = guideTimer(routine, true, at, item)
    expect(t.plan).toBe(120000)
    t.guide.steps[0].result = 'Skipped'
    Object.assign(d, finish(d, item, t, 'Partial', 60000, '', at + 60000))
    expect(readBackup(serializeBackup(d)).sessions[0].guide?.steps[0].result).toBe('Skipped')
  })
  it('migrates older data, checks annual dates, restores private media and suppresses disabled reminders', () => {
    const d = initial(false)
    expect(upgrade({ ...d, life: undefined })).toEqual(d)
    expect(anniversary('2000-02-29', '2026-01-03')).toBe('2026-02-28')
    d.life.people = [
      {
        id: 'friend',
        name: 'Private',
        notes: 'Secret',
        preference: '',
        relation: 'Friend',
        weekday: null,
        time: '09:00',
        notify: true,
        dates: [{ day: '2001-03-06', label: 'Event' }],
        media: letter.media,
      },
    ]
    expect(due(d, at)[0].text).not.toMatch(/Private|Secret/)
    d.life.disabled = ['people']
    expect(due(d, at)).toEqual([])
    d.life.letters = [letter]
    const restored = inspectBackup(serializeBackup(d))
    expect(restored.photos).toBe(2)
    expect(restored.recordings).toBe(2)
    expect(restored.data.life).toEqual(d.life)
    expect(() => upgrade({ ...d, life: { ...d.life, version: 2 } })).toThrow()
    expect(() =>
      readBackup(JSON.stringify({ ...d, life: { ...d.life, letters: [letter, letter] } })),
    ).toThrow()
  })
})

import { themeAt, nextSwitch } from '../src/core/appearance'
import {
  stopFrom,
  markStop,
  endTrip,
  scheduleTrip,
  bundles,
  stopInfo,
  memories,
  recap,
  references,
} from '../src/core/journey'
import type { Outing } from '../src/core/model'
describe('Personal Journey', () => {
  it.each([
    ['06:59', 'Dark'],
    ['07:00', 'Light'],
    ['12:00', 'Light'],
    ['18:59', 'Light'],
    ['19:00', 'Dark'],
    ['23:00', 'Dark'],
    ['02:00', 'Dark'],
  ])('auto at %s uses %s', (time, value) => {
    const prefs = initial(false).prefs
    expect(themeAt({ ...prefs, theme: 'Auto' }, new Date(day + 'T' + time))).toBe(value)
  })
  it('supports overnight daytime, exact boundaries and unchanged manual modes', () => {
    const p = { ...initial(false).prefs, theme: 'Auto' as const, lightAt: '20:30', darkAt: '06:30' }
    const at = new Date(day + 'T20:29:30')
    expect(nextSwitch(p, at)).toBe(30000)
    expect(themeAt(p, at)).toBe('Dark')
    expect(themeAt(p, new Date(day + 'T00:05'))).toBe('Light')
    expect(themeAt({ ...p, theme: 'Dark' }, new Date(day + 'T01:00'))).toBe('Dark')
    expect(themeAt({ ...p, theme: 'Light' }, at)).toBe('Light')
  })
  it('reads stage 4 snapshots without forcing Auto and rejects invalid schedules', () => {
    for (const theme of ['Dark', 'Light']) {
      const d = initial(false),
        legacy = { ...d, journey: undefined, prefs: { ...d.prefs, theme } }
      const migrated = upgrade(legacy)
      expect(migrated.prefs.theme).toBe(theme)
      expect(migrated.journey.wins).toEqual([])
      expect(() => upgrade({ ...d, prefs: { ...d.prefs, lightAt: '19:00' } })).toThrow()
      expect(() => upgrade({ ...d, journey: { version: 1 } })).toThrow()
    }
  })
  it('combines a single occurrence and preserves each other recurring date and actual history', () => {
    const d = initial(false)
    d.series = [
      { ...newSeries(task), days: [0, 1, 2, 3, 4, 5, 6] },
      newSeries({ ...task, title: 'Pens', time: null }),
    ]
    d.journey.errands = onDay(d, day).map((i, n) => ({
      ...stopFrom(i, 'e' + n),
      place: n ? 'market' : 'Market',
      travel: 5,
    }))
    const o: Outing = {
      id: 'trip',
      name: 'Supplies',
      series: null,
      status: 'Saved',
      stops: ['e0', 'e1'],
      completed: [],
    }
    expect(bundles(d.journey.errands)[0][1]).toHaveLength(2)
    Object.assign(d, scheduleTrip(d, o, day, '12:00', true))
    expect(onDay(d, day).map((i) => i.task.minutes)).toEqual([70])
    expect(onDay(d, '2026-03-07')).toHaveLength(1)
    Object.assign(d, markStop(d, d.journey.errands[0], true))
    expect(stopInfo(d, d.journey.errands[0]).done).toBe(true)
    Object.assign(d, endTrip(d, d.journey.outings[0]))
    expect(d.journey.outings[0].completed).toEqual(['e0'])
    expect(d.sessions).toEqual([])
    expect(onDay(d, day).find((i) => i.task.title === 'Pens')).toBeDefined()
    expect(onDay(d, day).reduce((n, i) => n + i.task.minutes, 0)).toBe(70)
    expect(readBackup(serializeBackup(d)).journey).toEqual(d.journey)
  })
  it('rejects bundling fixed commitments and malformed references', () => {
    const d = initial(false)
    d.series = [newSeries({ ...task, fixed: true })]
    d.journey.errands = [stopFrom(onDay(d, day)[0], 'fixed')]
    const o: Outing = {
      id: 'bundle',
      series: null,
      name: 'Trip',
      stops: ['fixed'],
      status: 'Saved',
      completed: [],
    }
    expect(() => scheduleTrip(d, o, day, '12:00', false)).toThrow()
    d.journey.outings = [{ ...o, stops: ['missing'] }]
    expect(() => readBackup(serializeBackup(d))).toThrow()
  })
  it('restores chapter references and original media, handles deleted sources and excludes unopened letters', () => {
    const d = initial(false),
      j = d.journey
    d.prefs.theme = 'Auto'
    d.prefs.lightAt = '06:30'
    d.prefs.darkAt = '20:30'
    d.prefs.room = 'library'
    const media: Data['entries'][number]['media'] = [
      { kind: 'photo', data: 'data:image/png;base64,AAAA' },
      { kind: 'audio', data: 'data:audio/webm;base64,AAAA' },
    ]
    d.life.letters = [
      {
        id: 'private',
        name: 'Hidden',
        day: '2030-01-01',
        media: [],
        created: 1,
        area: null,
        milestone: null,
        project: null,
        early: false,
        opened: null,
        notify: false,
        archived: false,
        text: 'Private',
      },
    ]
    j.wins = [
      {
        id: 'w',
        name: 'First',
        day,
        media,
        area: null,
        project: null,
        description: '',
        text: 'Good',
        favorite: true,
        source: null,
      },
    ]
    j.chapters = [
      {
        id: 'c',
        day,
        name: 'Story',
        text: '',
        intro: '',
        archive: false,
        media: [],
        links: ['win:w'],
      },
    ]
    j.sections = [
      {
        id: 's',
        name: 'Focus',
        entries: [{ id: 'e', name: 'Place', link: 'room', text: '', pin: true, archive: false }],
      },
    ]
    const restored = inspectBackup(serializeBackup(d))
    expect(restored.data).toEqual(d)
    expect(restored.photos).toBe(1)
    expect(restored.recordings).toBe(1)
    expect(references(d).get('room')).toContain('library')
    expect(recap([...memories(d, day).values()])).toBe('Win · 1')
    j.wins = []
    expect(memories(d, day).size).toBe(0)
  })
})
it('retains Stage 5 maps, media, saved trips, handbook links and automatic preferences together', () => {
  const d = initial(false)
  const media: Data['entries'][number]['media'] = [
    { kind: 'audio', data: 'data:audio/webm;base64,AAAA' },
    { kind: 'photo', data: 'data:image/png;base64,AAAA' },
  ]
  const p: Data['projects'][number] = {
    id: 'project',
    title: 'Hike',
    start: day,
    target: null,
    category: 'general',
    description: '',
    groups: [],
    history: [],
    status: 'Active',
    milestones: [{ id: 'goal', title: 'Summit', done: true }],
  }
  d.projects = [p]
  d.journey.maps = [
    {
      id: p.id,
      name: 'Mountains',
      theme: 'Mountain Expedition',
      notes: '',
      target: null,
      destination: 'Summit',
      media: [],
      details: [
        {
          id: 'goal',
          description: 'Walk',
          notes: 'Pack',
          estimate: 50,
          actual: 60,
          link: null,
          target: day,
          media,
        },
      ],
    },
  ]
  const goal = 'goal:project:goal'
  d.journey.wins = [
    {
      id: 'award',
      name: 'Climbed',
      description: '',
      text: '',
      source: goal,
      media: [],
      project: p.id,
      area: null,
      day,
      favorite: true,
    },
  ]
  d.journey.chapters = [
    {
      id: 'chapter',
      day,
      name: 'Hiking',
      links: [goal, 'win:award'],
      intro: '',
      text: '',
      archive: false,
      media: [],
    },
  ]
  d.journey.sections = [
    {
      id: 'guide',
      name: 'Rules',
      entries: [{ id: 'break', name: 'Rest', link: 'pause', text: '', archive: false, pin: true }],
    },
  ]
  d.prefs.pauseMinutes = 8
  d.prefs.theme = 'Auto'
  d.prefs.lightAt = '06:15'
  d.prefs.darkAt = '21:15'
  d.series = [newSeries(task)]
  d.journey.errands = [stopFrom(onDay(d, day)[0], 'stop')]
  d.journey.outings = [
    { id: 'trip', name: 'Trip', stops: ['stop'], series: null, status: 'Paused', completed: [] },
  ]
  const parsed = inspectBackup(serializeBackup(d))
  expect(parsed.data).toEqual(d)
  expect(parsed.photos).toBe(1)
  expect(parsed.recordings).toBe(1)
  expect(memories(parsed.data, day).get(goal)?.media).toEqual(media)
  parsed.data.projects[0].milestones[0].done = false
  expect(memories(parsed.data, day).has(goal)).toBe(false)
  expect(() =>
    upgrade({
      ...d,
      journey: { ...d.journey, chapters: [{ ...d.journey.chapters[0], links: [goal, goal] }] },
    }),
  ).toThrow()
})

it('adds store-specific lists to a legacy outing without replacing its notes, links or IDs', () => {
  const d = initial()
  const first = onDay(d, d.series[0].task.day)[0]
  const e = { ...stopFrom(first, 'market'), shopping: 'legacy text' }
  d.journey.errands = [e]
  d.journey.outings = [
    {
      id: 'old',
      name: 'Old shopping trip',
      stops: [e.id],
      completed: [],
      status: 'Saved',
      series: null,
    },
  ]
  const copy = inspectBackup(serializeBackup(d)).data
  expect(copy).toEqual(d)
  const o = copy.journey.outings[0]
  const x = { id: 'fruit', stop: e.id, name: 'Apple', quantity: '3', done: true }
  o.items = [x]
  copy.tour6 = 'finished'
  copy.drafts = [
    {
      id: 'journal-new',
      value: JSON.stringify({ text: 'draft', link: '', media: [] }),
      at: 123,
      base: 'null',
    },
  ]
  expect(inspectBackup(serializeBackup(copy)).data).toEqual(copy)
  o.items = [x, x]
  expect(() => inspectBackup(serializeBackup(copy))).toThrow()
  o.items = [{ ...x, stop: 'unknown' }]
  expect(() => inspectBackup(serializeBackup(copy))).toThrow()
})

it('preserves tutorial progress and accepts libraries without the new preference', () => {
  const original = plan()
  const learn = {
    path: 'shopping',
    step: 4,
    done: ['welcome'],
    paused: true,
    finished: false,
    hands: true,
    dismissed: true,
  }
  expect(readBackup(serializeBackup({ ...original, learn })).learn).toEqual(learn)
  expect(readBackup(serializeBackup(original)).learn).toBeUndefined()
})

import { proactive, windowsFor, lead } from '../src/core/proactive'
describe('Proactive Companion', () => {
  const day = '2026-12-24',
    now = +localDate(day, '09:00')
  function fixture() {
    const d = initial(false, new Date(now))
    d.prefs.sleep = '18:00'
    d.companion.buffer = 5
    d.prefs.reminders = true
    d.series = ['15:00', '15:30'].map((time) =>
      newSeries({ ...blank(day), title: 'Appointment', time, minutes: 60, fixed: true }),
    )
    const ref = onDay(d, day)[0].key
    d.proactive = proactive.parse({
      lists: [
        {
          id: 'prep',
          name: 'Visit',
          ref,
          notify: true,
          travel: 30,
          buffer: 10,
          steps: [{ name: 'Documents', minutes: 20, done: false }],
        },
      ],
    })
    return d
  }
  it('merges overlapping commitments and protects travel, prep and transition time', () => {
    const d = fixture(),
      snapshot = JSON.stringify(d)
    const { free, slots } = windowsFor(d, now, 30, '')
    expect(free).toBe(380)
    expect(slots).toHaveLength(3)
    expect(
      slots.every((t) => t + 1800000 <= +localDate(day, '13:55') || t >= +localDate(day, '16:35')),
    ).toBe(true)
    expect(windowsFor(d, now, 300, '').slots).toEqual([])
    expect(JSON.stringify(d)).toBe(snapshot)
  })
  it('reminds once at 14:00 for a 15:00 event and respects preferences', () => {
    const d = fixture(),
      at = +localDate(day, '14:00')
    expect(lead(d.proactive!.lists[0])).toBe(60)
    expect(due(d, at - 1).some((n) => n.id.startsWith('prep-'))).toBe(false)
    d.notices = due(d, at)
    expect(d.notices.filter((n) => n.id.startsWith('prep-'))).toHaveLength(1)
    expect(due(d, at)).toEqual([])
    d.notices = []
    d.prefs.reminders = false
    expect(due(d, at)).toEqual([])
  })
  it('reads old libraries and rejects invalid prep data', () => {
    const d = fixture()
    expect(readBackup(JSON.stringify(d)).proactive).toEqual(d.proactive)
    expect(readBackup(JSON.stringify({ ...d, proactive: undefined })).proactive).toBeUndefined()
    d.proactive!.lists[0].travel = -1
    expect(() => readBackup(JSON.stringify(d))).toThrow()
  })
})

import { applyPlan as approvePlan, organize, issue, emptyRow } from '../src/core/talk'
describe('Everyday Companion', () => {
  it('keeps local calendar dates, separate stores and uncertain times', () => {
    const rows = organize(
      'Tomorrow I need to pick up dog food at Walmart, buy milk and eggs at Big Y, call Mom, spend an hour on my garden project, and remember my appointment at three.',
      '2026-12-31',
    )
    expect(rows.map((x) => [x.title, x.store])).toEqual([
      ['dog food', 'Walmart'],
      ['milk', 'Big Y'],
      ['eggs', 'Big Y'],
      ['call Mom', ''],
      ['my garden project', ''],
      ['appointment at three', ''],
    ])
    expect(rows.every((x) => x.day === '2027-01-01')).toBe(true)
    expect(rows[4].minutes).toBe(60)
    expect(rows[5].kind).toBe('Appointment')
    expect(rows[5].time).toBe('')
    expect(issue(rows[5])).toContain('time')
  })
  it('uses explicit dates, avoids guessing, and handles noon', () => {
    expect(organize('Appointment at three')[0]).toMatchObject({ day: '', time: '' })
    expect(
      organize('Tomorrow call Sam for 10 minutes at 2 pm, and buy apples at the market'),
    ).toMatchObject([
      { title: 'call Sam', minutes: 10, time: '14:00' },
      { store: 'the market', title: 'apples' },
    ])
    expect(organize('Appointment at 12 pm')[0].time).toBe('12:00')
    expect(organize('Maybe a meeting at 3')[0].kind).not.toBe('Appointment')
  })
  it('round trips new records, project work, checklists, preferences and drafts', () => {
    const d = initial(false)
    Object.assign(d, approvePlan(d, [emptyRow('Garden', 'Project')]))
    const project = d.projects[0].id
    const rows = [
      ...organize('buy apples at Walmart and buy eggs at Big Y'),
      { ...emptyRow('Dig'), day, project, minutes: 30 },
      { ...emptyRow('Gloves', 'Preparation'), project },
      { ...emptyRow('No shovel', 'Obstacle'), project },
      { ...emptyRow('Morning', 'Routine'), sequence: 'Shower\nBreakfast' },
    ]
    const patch = approvePlan(d, rows, 'original')
    expect(d.series).toHaveLength(0)
    const saved = {
      ...d,
      ...patch,
      drafts: [{ id: 'talk', base: 'v1', value: '{}', at: now }],
      prefs: {
        ...d.prefs,
        glance: {
          startup: true,
          names: false,
          appointments: false,
          countdown: true,
          compact: true,
          actions: true,
          notes: false,
          next: true,
        },
      },
    }
    const restored = readBackup(JSON.stringify(saved))
    expect(restored).toEqual(saved)
    expect(restored.projects[0].groups).toContain(restored.series[0].group)
    expect(restored.proactive?.lists[0].steps[0].name).toBe('Gloves')
    expect(restored.proactive?.blocks[0].note).toBe('No shovel')
    expect(restored.life.routines[0].steps).toHaveLength(2)
    expect(restored.journey.outings[0].items).toHaveLength(2)
    expect(() =>
      approvePlan(restored, [{ ...rows[0], trip: restored.journey.outings[0].id }]),
    ).toThrow(/already/)
    expect(() => approvePlan(d, [{ ...rows[2], project: 'missing' }])).toThrow()
  })
})
it('preserves routine order, reminders and refuses a repeated approval', () => {
  const routine = organize('Routine: Morning, wash, dress, feed cat')
  expect(routine).toHaveLength(1)
  expect(routine[0].sequence).toBe('wash\ndress\nfeed cat')
  const d = initial(false)
  const rows = organize('Today remind me to call Sam at 4 pm for 10 minutes')
  Object.assign(d, approvePlan(d, rows))
  expect(d.series[0].task).toMatchObject({
    title: 'call Sam',
    time: '16:00',
    minutes: 10,
    reminder: 0,
  })
  expect(() => approvePlan(d, rows)).toThrow(/already planned/)
})
