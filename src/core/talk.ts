import { insert, change } from './shopping'
import { project, importTrips } from './localShopping'
import { z } from 'zod'
import { blank, newSeries, schema, uid, type Data } from './model'
import { proactive } from './proactive'
import { dayOf, shift, pad, localDate } from './time'
import { onDay, openItem } from './schedule'

export const kinds = [
  'Task',
  'Appointment',
  'Reminder',
  'Shopping',
  'Note',
  'Project',
  'Preparation',
  'Obstacle',
  'Routine',
] as const
const proposal = z.object({
  kind: z.enum(kinds),
  title: z.string(),
  day: z.string(),
  time: z.string(),
  minutes: z.number(),
  priority: z.enum(['Normal', 'High', 'Low']),
  category: z.string(),
  project: z.string(),
  store: z.string(),
  quantity: z.string().max(40).optional(),
  tripName: z.string().max(160).optional(),
  move: z.boolean().optional(),
  from: z.string().optional(),
  travel: z.number().int().min(0).max(1440).optional(),
  trip: z.string(),
  source: z.string(),
  sequence: z.string(),
  ambiguous: z.boolean(),
})
export type Proposal = z.infer<typeof proposal>
export const capture = z.object({
  text: z.string().max(20000),
  rows: z.array(proposal),
  retain: z.boolean(),
  partial: z.boolean(),
})
export type Capture = z.infer<typeof capture>
export function emptyRow(title = '', kind: Proposal['kind'] = 'Task'): Proposal {
  return {
    kind,
    title,
    day: '',
    time: '',
    minutes: 0,
    priority: 'Normal',
    category: 'general',
    project: '',
    store: '',
    trip: '',
    source: title,
    sequence: '',
    ambiguous: false,
  }
}
export const timed = (r: Proposal) => ['Appointment', 'Reminder', 'Task'].includes(r.kind)
export function organize(text: string, today = dayOf()): Proposal[] {
  let day = ''
  const rows: Proposal[] = []
  const commands =
    '(?:buy|get|pick up|call|phone|email|send|walk|make|clean|do|take|pay|book|spend|work|remember|remind|schedule|meet|follow up|write|visit|pack|bring|prepare|finish|start|appointment|go|wash|feed|return|check|read|my appointment|I need)'
  const boundary = new RegExp(
    '(?:,\\s*(?:and |then )?|\\s+(?:and |then ))(?=(?:today |tomorrow )?' + commands + '\\b)',
    'i',
  )
  const parts = text
    .split(/[;\n]+|[.!?](?:\s+|$)/)
    .flatMap((line) => (/^\s*(routine|note|obstacle):/i.test(line) ? [line] : line.split(boundary)))
  for (const piece of parts) {
    let s = piece
      .trim()
      .replace(/^(?:and |then )/i, '')
      .replace(/[, .]+$/, '')
    if (!s) continue
    if (/^(routine|note|project|obstacle):/i.test(s)) day = ''
    const date = s.match(/\b(today|tomorrow|\d{4}-\d\d-\d\d)\b/i)
    if (date) {
      day = /tomorrow/i.test(date[0]) ? shift(today, 1) : /today/i.test(date[0]) ? today : date[0]
      s = s.replace(date[0], '').trim().replace(/^,\s*/, '')
    }
    s = s.replace(/^(?:I (?:need|have|want) to|please|remember (?:my |to )?)\s*/i, '').trim()
    if (!s || /^(?:i need to|and|then|i|i have to|remember my|remember|i want to)$/i.test(s))
      continue
    const weekday = s.match(/\bon (Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b/i)
    if (weekday && !date) {
      const n = 'sun mon tue wed thu fri sat'
        .split(' ')
        .indexOf(weekday[1].slice(0, 3).toLowerCase())
      day = shift(today, (n - localDate(today, '12:00').getDay() + 7) % 7)
      s = s.replace(weekday[0], '').trim()
    }
    const move = s.match(/^move (.+?) to (?:my next |my )?(.+?)(?: trip| list)?$/i)
    if (move) {
      rows.push({
        ...emptyRow(move[1], 'Shopping'),
        move: true,
        store: move[2],
        source: piece.trim(),
      })
      continue
    }
    s=s.replace(/^i need to buy\s+/i,'buy ')
    const shop = s.match(/^(buy|get|pick up|i need|add|don['’]t forget)\s+(.+)$/i)
    if (
      shop &&
      (!/^(i need|don['’]t forget|add) /i.test(s) ||
        /\b(from|at|to|and|milk|eggs?|groceries|bread|dog food|paper towels|detergent)\b|,/i.test(
          shop[2],
        )) &&
      !/^i need (?:supplies|help|to )/i.test(s) &&
      !/(?: at \d| to (?:do|call|make) )/i.test(s)
    ) {
      const body = shop[2].replace(/ when I go to /gi, ' from ')
      // Accumulate the preceding products until a store closes their group.
      const groups: string[] = []
      let pending: string[] = []
      for (const token of body.split(/,\s*(?:and )?|\s+and\s+/i)) {
        pending.push(token)
        if (/\s(?:from|at|to)\s/i.test(token)) {
          groups.push(pending.join(', '))
          pending = []
        }
      }
      if (pending.length) groups.push(pending.join(', '))
      for (const group of groups) {
        const [names, dest = ''] = group.split(/\s+(?:from|at|to)\s+/i, 2)
        const trip = dest.match(/^(?:my )?(.+) trip$/i)
        for (const raw of names.split(/,\s*(?:and )?|\s+and\s+/i).filter(Boolean)) {
          const q = raw.match(
            /^(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|a dozen)(?:\s+(gallons?|liters?|pounds?|lbs?|kg|bags?|packs?|boxes|box|cans?|bottles?|cartons?|rolls?|dozen))?\s+(?:of )?(.+)$/i,
          )
          rows.push({
            ...emptyRow((q?.[3] || raw).trim(), 'Shopping'),
            day,
            quantity: q ? [q[1], q[2]].filter(Boolean).join(' ') : '',
            store: trip ? '' : dest.replace(/^my | list$/gi, '').trim(),
            tripName: trip?.[1],
            source: piece.trim(),
          })
        }
      }
      continue
    }
    const r = emptyRow(s)
    r.day = day
    r.kind = /^remind me/i.test(s)
      ? 'Reminder'
      : /^(?:my |doctor.?s |dentist |a |an )?(?:appointment|meeting|interview|dentist)\b/i.test(s)
        ? 'Appointment'
        : /^(?:note|idea|maybe|i think)\b/i.test(s)
          ? 'Note'
          : /^routine:/i.test(s)
            ? 'Routine'
            : /^(new )?project:/i.test(s)
              ? 'Project'
              : /^(pack|bring|prepare|prep:)\b/i.test(s)
                ? 'Preparation'
                : /^(i.m stuck|i need supplies|blocked|obstacle|i can.t)/i.test(s)
                  ? 'Obstacle'
                  : 'Task'
    if (['Note', 'Routine', 'Preparation', 'Obstacle', 'Project'].includes(r.kind)) {
      r.title = s.replace(/^(?:(?:new )?project|note|obstacle|routine):\s*/i, '') || s
      if (r.kind === 'Routine') {
        const [title, ...steps] = r.title.split(/\s*(?:,|>)\s*/)
        r.title = title
        r.sequence = steps.join('\n')
      }
      rows.push(r)
      continue
    }
    const t = s.match(/\bat\s+(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\b/i)
    if (t && (t[3] ? +t[1] >= 1 && +t[1] <= 12 : +t[1] < 24 && (+t[1] > 12 || +t[1] === 0))) {
      r.time = pad(t[3] ? (+t[1] % 12) + (/pm/i.test(t[3]) ? 12 : 0) : +t[1]) + ':' + (t[2] || '00')
      s = s.replace(t[0], '').trim()
    } else
      r.ambiguous =
        /\bat (?:\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)/i.test(s)
    const length = s.match(
      /\b(?:spend |for )?(an?|one|\d+) (hours?|hrs?|minutes?|mins?)\b(?: on )?/i,
    )
    if (length) {
      r.minutes = (Number(length[1]) || 1) * (/^h/i.test(length[2]) ? 60 : 1)
      s = s.replace(length[0], '').trim()
    }
    r.title = s.replace(/^remind me to /i, '').trim() || r.source
    rows.push(r)
  }
  return rows
}
export function issue(r: Proposal) {
  if (
    (timed(r) || r.kind === 'Shopping' || r.kind === 'Project') &&
    r.day &&
    (!z.iso.date().safeParse(r.day).success || r.day < '1900-01-01')
  )
    return 'Check the date.'
  if (!r.title.trim() || r.title.trim().length > 160) return 'Enter a name up to 160 characters.'
  if (r.kind === 'Shopping' && (!r.store.trim() || r.store.trim().length > 160))
    return 'Which store?'
  if (r.kind === 'Shopping' && r.quantity && /^(?:0+(?:\.0+)?)(?: |$)/.test(r.quantity.trim()))
    return 'Check the quantity.'
  if (r.kind === 'Shopping' && r.move && !r.from) return 'Select the item to move.'
  if (['Preparation', 'Obstacle'].includes(r.kind) && !r.project)
    return 'Choose an activity or project.'
  if (r.kind === 'Routine' && !r.sequence.trim()) return 'Add the steps in order.'
  if (timed(r)) {
    if (!r.day) return 'Choose a date.'
    if (!r.time && (r.kind !== 'Task' || r.ambiguous))
      return 'Confirm the time, including AM or PM.'
    if (r.time && localDate(r.day, r.time).getHours() !== Number(r.time.slice(0, 2)))
      return 'Check this local time.'
    if (!Number.isInteger(r.minutes) || r.minutes < 1 || r.minutes > 1440)
      return 'Choose a duration in minutes.'
    if (r.time && dayOf(localDate(r.day, r.time)) !== r.day) return 'Check the date.'
  }
  return ''
}
export function subjects(d: Data) {
  const dates = new Set([
    dayOf(),
    ...d.series.map((s) => s.task.day),
    ...d.changes.map((i) => i.task.day),
  ])
  return [
    ...d.projects.map((p) => ({ id: p.id, name: p.title })),
    ...[...dates]
      .filter((x) => x >= dayOf())
      .flatMap((day) =>
        onDay(d, day)
          .filter(openItem)
          .map((i) => ({ id: i.key, name: i.task.title + ' · ' + day })),
      ),
  ]
}
export function applyPlan(data: Data, rows: Proposal[], original = ''): Partial<Data> {
  rows = structuredClone(rows)
  const d = structuredClone(data)
  const now = Date.now()
  const thought = (text: string) =>
    d.thoughts.unshift({
      id: uid(),
      at: now,
      text,
      group: null,
      title: null,
      media: [],
      state: 'Inbox',
    })
  if (original) thought(original)
  for (const r of rows) {
    const problem = issue(r)
    if (problem) throw Error(problem)
    const title = r.title.trim(),
      category = r.category
    if (timed(r)) {
      if (
        onDay(d, r.day).some(
          (i) =>
            openItem(i) &&
            i.task.title.toLowerCase() === title.toLowerCase() &&
            i.task.time === (r.time || null),
        )
      )
        throw Error(
          title +
            ' is already planned for this date and time. Change the time or remove the duplicate.',
        )
      const series = newSeries({
        ...blank(r.day),
        title,
        time: r.time || null,
        minutes: r.minutes,
        priority: r.priority,
        category,
        fixed: r.kind === 'Appointment',
        reminder: r.kind === 'Reminder' ? 0 : null,
      })
      if (r.project) {
        const p = d.projects.find((p) => p.id === r.project)
        if (!p) throw Error('Select an existing project.')
        p.groups.push(series.group)
      }
      d.series.push(series)
    } else if (r.kind === 'Note') thought(title)
    else if (r.kind === 'Shopping') {
      if (r.move) {
        const old = d.journey.outings.find(
          (o) =>
            o.status === 'Saved' &&
            o.items?.some((i) => i.id === r.from && i.name.toLowerCase() === title.toLowerCase()),
        )
        if (!old) throw Error('Select the original item again.')
        const lists = project(d, [old.id])
        const stop = lists[0].stops.find(
          (s) => s.name.toLowerCase() === r.store.trim().toLowerCase(),
        )
        d.journey = importTrips(
          d,
          change(lists, {
            action: 'move',
            trip: old.id,
            item: r.from,
            ...(stop ? { stop: stop.id } : { store: r.store }),
          }),
        )
        continue
      }
      let trip = d.journey.outings.find((o) => o.id === r.trip && o.status === 'Saved')
      if (r.trip && !trip) throw Error('Choose a saved shopping trip.')
      if (!trip) {
        trip = {
          id: uid(),
          name: r.tripName?.trim() || 'Shopping · ' + (r.day || r.store.trim().slice(0, 140)),
          status: 'Saved',
          series: null,
          completed: [],
          stops: [],
          items: [],
        }
        d.journey.outings.push(trip)
        for (const item of rows)
          if (
            item.kind === 'Shopping' &&
            !item.trip &&
            !item.move &&
            item.tripName === r.tripName &&
            item.day === r.day
          )
            item.trip = trip.id
      }
      const name = r.store.trim()
      let stop = d.journey.errands.find(
        (e) => trip.stops.includes(e.id) && e.name.toLowerCase() === name.toLowerCase(),
      )
      if (!stop) {
        stop = {
          id: uid(),
          name,
          place: name,
          priority: r.priority,
          category,
          key: null,
          minutes: 15,
          travel: r.travel ?? 0,
          deadline: r.day || null,
          shopping: '',
          notes: '',
          description: '',
          address: '',
          done: false,
        }
        d.journey.errands.push(stop)
        trip.stops.push(stop.id)
      }
      trip.items = insert(trip.items ?? [], {
        id: uid(),
        stop: stop.id,
        name: title,
        quantity: r.quantity || '',
        done: false,
      })
    } else if (r.kind === 'Project') {
      d.projects.push({
        id: uid(),
        title,
        category,
        start: r.day || dayOf(),
        target: null,
        status: 'Active',
        groups: [],
        milestones: [],
        history: [],
        description: '',
      })
    } else if (r.kind === 'Routine') {
      d.life.routines.push({
        id: uid(),
        name: title,
        category,
        icon: 'Leaf',
        description: '',
        short: false,
        schedule: null,
        steps: r.sequence
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean)
          .map((title) => ({ id: uid(), title, essential: true, minutes: null, notes: '' })),
      })
    } else {
      const ref = r.project,
        name = subjects(d).find((x) => x.id === ref)?.name
      if (!name) throw Error('Select an available activity or project.')
      const state = (d.proactive ??= proactive.parse({}))
      if (r.kind === 'Obstacle')
        state.blocks.unshift({
          id: uid(),
          ref,
          name,
          reasons: ['Something else'],
          note: title,
          action: '',
          at: now,
          resolved: false,
        })
      else {
        let list = state.lists.find((l) => l.ref === ref)
        if (!list) {
          list = { id: uid(), ref, name, steps: [], buffer: 0, travel: 0, notify: false }
          state.lists.push(list)
        }
        list.steps.push({ name: title, minutes: 0, done: false })
      }
    }
  }
  if (!schema.safeParse(d).success)
    throw Error('Check dates, categories and routine step lengths before saving.')
  return {
    series: d.series,
    projects: d.projects,
    thoughts: d.thoughts,
    journey: d.journey,
    life: d.life,
    proactive: d.proactive,
  }
}
