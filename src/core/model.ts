import { proactive } from './proactive'
import { z } from 'zod'
import { dayOf, localDate } from './time'

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const key = z.string().regex(/^[a-zA-Z0-9_-]{1,80}_\d{4}-\d{2}-\d{2}$/)
const name = z.string().trim().min(1).max(160)
const date = z.iso
  .date()
  .refine((s) => s >= '1900-01-01' && s <= '9999-12-31' && dayOf(localDate(s)) === s)
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const minutes = z.int().min(1).max(1440)
const stamp = z.int().min(0).max(8640000000000000)
const energy = z.enum(['Low', 'Medium', 'High'])
const status = z.enum(['Planned', 'Completed', 'Partial', 'Postponed', 'Skipped'])
const category = z.object({
  id,
  name,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  icon: z.enum([
    'leaf',
    'coffee',
    'art',
    'book',
    'dog',
    'food',
    'work',
    'heart',
    'home',
    'run',
    'moon',
    'star',
  ]),
  hidden: z.boolean().optional(),
})
const task = z
  .object({
    title: name,
    day: date,
    time: time.nullable(),
    minutes,
    fixed: z.boolean(),
    category: id,
    priority: z.enum(['Normal', 'High', 'Low']),
    energy: energy.nullable(),
    notes: z.string().max(20000),
    reminder: z.int().min(0).max(1440).nullable(),
    steps: z
      .array(z.object({ id, title: name, done: z.boolean(), minutes: minutes.optional() }))
      .max(200),
    sample: z.boolean().optional(),
    meal: z.enum(['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Other']).optional(),
  })
  .refine(
    (t) => t.time !== null || (!t.fixed && t.reminder === null),
    'Choose a time for fixed events and reminders.',
  )
const series = z.object({
  id,
  group: id,
  task,
  days: z.array(z.int().min(0).max(6)).max(7),
  every: z.int().min(1).max(52),
  until: date.nullable(),
})
const item = z.object({ key, source: id, group: id, task, status, deleted: z.boolean().optional() })
const link = z.object({
  key: key.nullable(),
  group: id.nullable(),
  title: name,
  category: id,
  step: id.nullable(),
})
const rhythmSteps = z
  .array(
    z.object({
      id,
      title: name,
      minutes: minutes.nullable(),
      notes: z.string().max(2000),
      essential: z.boolean(),
      result: z.enum(['Done', 'Skipped']).optional(),
    }),
  )
  .min(1)
  .max(200)
  .refine((rows) => new Set(rows.map((s) => s.id)).size === rows.length)
const guide = z.object({ routine: id, steps: rhythmSteps, short: z.boolean(), since: stamp })
const timer = link.extend({
  guide: guide.optional(),
  companion: z.enum(['Quiet', 'Guided']).optional(),
  momentum: z.boolean().optional(),
  id,
  start: stamp,
  running: stamp.nullable(),
  bank: stamp,
  plan: stamp.positive(),
})
const session = link.extend({
  guide: guide.optional(),
  focused: z.boolean().optional(),
  id,
  start: stamp,
  end: stamp,
  ms: stamp,
  plan: stamp,
  outcome: z.enum([...status.options, 'Stopped']),
})
const media = z
  .object({
    kind: z.enum(['photo', 'audio']),
    data: z
      .string()
      .max(7500000)
      .regex(
        /^data:(image\/(jpeg|webp|png|gif)|audio\/(ogg|webm|mp4|mpeg|wav));base64,[a-zA-Z0-9+/]+={0,2}$/,
      ),
  })
  .refine((m) => m.data.startsWith(m.kind === 'photo' ? 'data:image/' : 'data:audio/'))
const entry = z.object({
  id,
  at: stamp,
  group: id.nullable(),
  title: name.nullable(),
  text: z.string().max(20000),
  media: z.array(media).max(4),
})
const notice = z.object({
  mealSnooze: stamp.optional(),
  id: z.string().max(512),
  text: z.string().max(500),
  at: stamp,
  read: z.boolean(),
})
const project = z
  .object({
    id,
    title: name,
    description: z.string().max(5000),
    category: id,
    start: date,
    target: date.nullable(),
    status: z.enum(['Active', 'On hold', 'Completed', 'Archived']),
    groups: z.array(id),
    milestones: z.array(z.object({ id, title: name, done: z.boolean() })),
    history: z.array(z.object({ at: stamp, text: z.string().max(500) })),
  })
  .refine((p) => !p.target || p.target >= p.start)
export type Project = z.infer<typeof project>
export const favorites = [
  'Talk It Out',
  'Smart Errand Bundling',
  'Focus Rescue',
  'At a Glance',
  'Brain Dump',
  'Friction Detective',
  'What-If Machine',
  'Mission Ready',
  'Help Me Decide',
  'Body Double',
  'Simplify My Day',
  'Time budget',
  'My Life',
  'My Journey',
  'Nourish',
] as const
export type Favorite = (typeof favorites)[number]
const prefs = z.object({
  favorites: z
    .array(z.enum(favorites))
    .max(3)
    .refine((v) => new Set(v).size === v.length)
    .optional(),
  hideFavorites: z.boolean().optional(),
  comebackDays: z.union([z.literal(0), z.literal(3), z.literal(7), z.literal(14)]).optional(),
  widgetTimeOnly: z.boolean().optional(),
  liveNames: z.boolean().optional(),
  widgetShare: z.boolean().optional(),
  widgetNames: z.boolean().optional(),
  liveFocus: z.boolean().optional(),
  iphoneAlerts: z.boolean().optional(),
  iphoneDetails: z.boolean().optional(),
  arrivals: z.boolean().optional(),
  glance: z
    .object({
      startup: z.boolean(),
      compact: z.boolean(),
      names: z.boolean(),
      appointments: z.boolean(),
      notes: z.boolean(),
      countdown: z.boolean(),
      next: z.boolean(),
      actions: z.boolean(),
    })
    .optional(),
  wake: time.optional(),
  sleep: time.optional(),
  room: z.enum(['valley', 'library', 'cafe', 'woods', 'calm']).optional(),
  volume: z.number().min(0).max(1).optional(),
  coach: z.boolean().optional(),
  ritual: z.boolean().optional(),
  routine: z.string().max(1000).optional(),
  pauseMinutes: z.int().min(0).max(120).optional(),
  name: z.string().max(50),
  theme: z.enum(['Light', 'Dark', 'Auto']),
  lightAt: time.optional(),
  darkAt: time.optional(),
  large: z.boolean(),
  reduce: z.boolean(),
  motivation: z.boolean(),
  reminders: z.boolean(),
  push: z.boolean(),
  sound: z.boolean(),
  quiet: z.boolean(),
  from: time,
  to: time,
  interval: z.int().min(0).max(1440),
  warning: z.boolean(),
  transition: z.boolean(),
  lead: z.int().min(1).max(1440).optional(),
  insights: z.boolean(),
  setup: z.boolean(),
})
const unique = <T extends { id: string }>(rows: T[]) =>
  new Set(rows.map((r) => r.id)).size === rows.length
const noteText = z.string().max(20000)
const attachments = z.array(media).max(4)
const area = z.object({
  id,
  name,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  priority: energy,
  target: z.number().min(0).max(100).nullable(),
  hidden: z.boolean(),
  groups: z.array(id),
  categories: z.array(id),
})
const letter = z
  .object({
    id,
    name,
    text: noteText,
    media: attachments,
    created: stamp,
    area: id.nullable(),
    project: id.nullable(),
    milestone: id.nullable(),
    day: date.nullable(),
    early: z.boolean(),
    opened: stamp.nullable(),
    archived: z.boolean(),
    notify: z.boolean(),
  })
  .refine((l) => !!l.day !== !!l.milestone && (!l.milestone || !!l.project))
const experiment = z
  .object({
    id,
    name,
    idea: noteText,
    why: noteText,
    start: date,
    end: date.nullable(),
    frequency: noteText,
    question: noteText,
    notes: noteText,
    link: id.nullable(),
    status: z.enum(['Active', 'Paused', 'Completed']),
    finding: noteText,
    routine: id.nullable(),
    strategy: id.nullable(),
    checks: z
      .array(
        z.object({
          id,
          at: stamp,
          tried: z.boolean(),
          feel: noteText,
          help: z.enum(['Yes', 'No', 'Unsure']),
          rating: z.int().min(1).max(5).nullable(),
          text: noteText,
          media: attachments,
        }),
      )
      .refine(unique),
  })
  .refine((x) => !x.end || x.end >= x.start)
const routine = z
  .object({
    id,
    name,
    description: noteText,
    category: id,
    icon: z.enum(['Sunrise', 'Moon', 'Coffee', 'Leaf']),
    steps: rhythmSteps,
    short: z.boolean(),
    schedule: id.nullable(),
  })
  .refine(
    (r) =>
      r.steps.some((s) => s.essential) && r.steps.reduce((n, s) => n + (s.minutes ?? 1), 0) <= 1440,
  )
const person = z.object({
  id,
  name,
  relation: noteText,
  notes: noteText,
  preference: noteText,
  media: attachments,
  dates: z.array(z.object({ day: date, label: name })),
  weekday: z.int().min(0).max(6).nullable(),
  time,
  notify: z.boolean(),
})
export type Area = z.infer<typeof area>
export type Letter = z.infer<typeof letter>
export type Experiment = z.infer<typeof experiment>
export type Routine = z.infer<typeof routine>
export type Person = z.infer<typeof person>
const life = z.object({
  version: z.literal(1),
  areas: z.array(area).refine(unique),
  letters: z.array(letter).refine(unique),
  experiments: z.array(experiment).refine(unique),
  routines: z.array(routine).refine(unique),
  people: z.array(person).refine(unique),
  disabled: z.array(z.enum(['compass', 'letters', 'lab', 'routines', 'people'])),
  guidance: z.boolean(),
})
export const newLife = (): z.infer<typeof life> => ({
  version: 1,
  areas: [],
  letters: [],
  experiments: [],
  routines: [],
  people: [],
  disabled: [],
  guidance: false,
})
const strategy = z.object({
  id,
  name,
  description: z.string().max(3000),
  category: name,
  link: id.nullable(),
  when: z.string().max(1000),
  notes: z.string().max(3000),
  created: stamp,
  pinned: z.boolean(),
  archived: z.boolean(),
  tool: z.enum(['Momentum', 'Steps', 'Focus environment', 'Journal']),
  reflections: z.array(
    z.object({
      at: stamp,
      tried: z.boolean(),
      help: z.enum(['Yes', 'No', 'Unsure']),
      again: z.boolean(),
      text: z.string().max(2000),
    }),
  ),
})
export type Strategy = z.infer<typeof strategy>
const companion = z.object({
  version: z.literal(1),
  strategies: z.array(strategy).refine(unique),
  pins: z.array(id),
  disabled: z.array(z.enum(['decide', 'bridge', 'playbook', 'simplify', 'waiting', 'suggestions'])),
  buffer: z.int().min(0).max(120),
  hidden: z.array(z.enum(['Progress', 'Notes', 'Media', 'Steps'])),
})
export const newCompanion = (): z.infer<typeof companion> => ({
  version: 1,
  strategies: [],
  pins: [],
  disabled: [],
  hidden: [],
  buffer: 3,
})
const reference = z.string().min(1).max(220)
const refs = z.array(reference).refine((xs) => new Set(xs).size === xs.length)
const detail = z.object({
  id,
  description: noteText,
  notes: noteText,
  media: attachments,
  estimate: minutes.nullable(),
  actual: z.int().min(0).max(999999).nullable(),
  link: reference.nullable(),
  target: date.nullable(),
})
export const landscapes = [
  'Enchanted Forest',
  'Mountain Expedition',
  'Ocean Voyage',
  'Golden Road',
] as const
const mapRecord = z.object({
  id,
  name,
  destination: noteText,
  theme: z.enum(landscapes),
  notes: noteText,
  media: attachments,
  target: date.nullable(),
  details: z.array(detail).refine(unique),
})
const errand = z.object({
  destination: z
    .object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      accuracy: z.number().nonnegative(),
      radius: z.int().min(100).max(1000),
      enabled: z.boolean(),
      outing: id,
    })
    .optional(),
  id,
  key: key.nullable(),
  name,
  description: noteText,
  place: noteText,
  address: noteText,
  priority: z.enum(['Low', 'Normal', 'High']),
  minutes,
  travel: z.int().min(0).max(1440),
  deadline: date.nullable(),
  shopping: noteText,
  notes: noteText,
  done: z.boolean(),
  category: id,
})
export const purchase = z.object({
  id,
  stop: id,
  name: z.string().max(160),
  quantity: z.string().max(40),
  done: z.boolean(),
})
export type Purchase = z.infer<typeof purchase>
const outing = z.object({
  items: z.array(purchase).refine(unique).optional(),
  id,
  name,
  stops: refs.refine((v) => v.length > 0),
  status: z.enum(['Saved', 'Active', 'Paused', 'Finished']),
  series: id.nullable(),
  completed: refs,
})
const win = z.object({
  id,
  name,
  day: date,
  description: noteText,
  text: noteText,
  area: id.nullable(),
  project: id.nullable(),
  source: reference.nullable(),
  media: attachments,
  favorite: z.boolean(),
})
const section = z.object({
  id,
  name,
  entries: z
    .array(
      z.object({
        id,
        name,
        text: noteText,
        link: reference.nullable(),
        pin: z.boolean(),
        archive: z.boolean(),
      }),
    )
    .refine(unique),
})
const chapter = z.object({
  id,
  name,
  day: date,
  intro: noteText,
  text: noteText,
  media: attachments,
  links: refs,
  archive: z.boolean(),
})
export type Adventure = z.infer<typeof mapRecord>
export type Landmark = z.infer<typeof detail>
export type Errand = z.infer<typeof errand>
export type Outing = z.infer<typeof outing>
export type Win = z.infer<typeof win>
export type Section = z.infer<typeof section>
export type Chapter = z.infer<typeof chapter>
const journey = z
  .object({
    version: z.literal(1),
    maps: z.array(mapRecord).refine(unique),
    errands: z.array(errand).refine(unique),
    outings: z.array(outing).refine(unique),
    wins: z.array(win).refine(unique),
    sections: z.array(section).refine(unique),
    chapters: z.array(chapter).refine(unique),
    disabled: z.array(z.enum(['maps', 'errands', 'wins', 'manual', 'chapters'])),
    suggest: z.boolean(),
    revisit: z.boolean(),
    group: z.boolean(),
  })
  .refine((j) => {
    const ids = new Set(j.errands.map((e) => e.id)),
      keys = j.errands.flatMap((e) => (e.key ? [e.key] : []))
    const active = j.outings.filter((o) => o.status !== 'Finished').flatMap((o) => o.stops)
    return (
      new Set(keys).size === keys.length &&
      new Set(active).size === active.length &&
      j.outings.every(
        (o) =>
          (o.items ?? []).every((i) => i.name.trim() && o.stops.includes(i.stop)) &&
          o.stops.every((s) => ids.has(s)) &&
          o.completed.every((s) => o.stops.includes(s)),
      )
    )
  })
export const newJourney = (): z.infer<typeof journey> => ({
  version: 1,
  maps: [],
  errands: [],
  outings: [],
  wins: [],
  sections: [],
  chapters: [],
  disabled: [],
  suggest: false,
  revisit: false,
  group: true,
})
export const mealKinds = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Other'] as const
export const measures = ['Calories', 'Protein', 'Carbohydrates', 'Fat'] as const
const numberText = z.string().max(12)
export const foodForm = z.object({
  id,
  name: z.string().max(160),
  quantity: z.string().max(40),
  portion: z.string().max(160),
  serving: z.string().max(160),
  Calories: numberText,
  Protein: numberText,
  Carbohydrates: numberText,
  Fat: numberText,
})
export const mealForm = z.object({
  id,
  kind: z.enum(mealKinds),
  label: z.string().max(160),
  day: z.string().max(10),
  time: z.string().max(5),
  foods: z.array(foodForm).min(1).max(80).refine(unique),
  notes: noteText,
  nutrition: noteText,
  why: z.string().max(500),
  mood: z.string().max(160),
  hunger: z.string().max(50),
  after: z.string().max(160),
  intention: z.string().max(80),
  photo: media.refine((x) => x.kind === 'photo').optional(),
  favorite: z.boolean(),
  created: stamp,
  updated: stamp,
  trip: id.optional(),
  plan: key.optional(),
})
export const mealSchema = mealForm
  .extend({ day: date, time })
  .refine((m) =>
    m.foods.every(
      (f) => f.name.trim() && measures.every((k) => !f[k] || /^\d+(\.\d+)?$/.test(f[k])),
    ),
  )
export type Meal = z.infer<typeof mealForm>
export type Food = Meal['foods'][number]
export const cards = [
  'favorites',
  'fast',
  'energy',
  'meals',
  'timeline',
  'progress',
  'reflection',
  'quick',
  'motivation',
  'suggestions',
] as const
export type Card = (typeof cards)[number]
export const flags = [
  'calories',
  'macros',
  'mood',
  'hunger',
  'fullness',
  'intent',
  'summary',
  'voiceFood',
  'ingredients',
  'mealAlerts',
  'snackAlerts',
  'totals',
  'patterns',
  'todayFood',
] as const
export type Flag = (typeof flags)[number]
const yours = z.object({
  version: z.literal(1),
  hidden: z.array(z.string().max(60)),
  order: z
    .array(z.enum(cards))
    .refine((a) => a.length === cards.length && new Set(a).size === a.length),
  layout: z.enum(['Simple & Focused', 'Daily Balance', 'Everything', 'Custom']),
  options: z.partialRecord(z.enum(flags), z.boolean()),
})
export type Yours = z.infer<typeof yours>

export const schema = z
  .object({
    version: z.literal(3),
    proactive: proactive.optional(),
    learn: z
      .object({
        quickVersion: z.literal(2).optional(),
        lessonId: z.string().optional(),
        previousGuide: z.object({
          lessonId: z.string().optional(),
          hands: z.boolean().optional(),
          path: z.string(),
          step: z.number().int().nonnegative(),
        }).optional(),
        path: z.string(),
        step: z.number().int().nonnegative(),
        done: z.array(z.string()),
        paused: z.boolean(),
        finished: z.boolean(),
        hands: z.boolean(),
        dismissed: z.boolean(),
      })
      .optional(),
    tour6: z.enum(['later', 'skip', 'started', 'finished']).optional(),
    drafts: z
      .array(z.object({ id: z.string().max(400), base: z.string(), value: z.string(), at: stamp }))
      .refine(unique)
      .optional(),
    companion: companion.default(newCompanion),
    life: life.default(newLife),
    journey: journey.default(newJourney),
    nourish: z
      .object({ version: z.literal(1), meals: z.array(mealSchema).refine(unique) })
      .optional(),
    yours: yours.optional(),
    thoughts: z
      .array(entry.extend({ state: z.enum(['Inbox', 'Processed', 'Archived']) }))
      .refine(unique),
    projects: z.array(project).refine(unique),
    prefs,
    categories: z.array(category).min(1).refine(unique),
    series: z.array(series).refine(unique),
    changes: z.array(item).refine((rows) => new Set(rows.map((r) => r.key)).size === rows.length),
    sessions: z.array(session).refine(unique),
    entries: z.array(entry).refine(unique),
    timer: timer.nullable(),
    notices: z.array(notice),
    energy: z.object({ day: date, level: energy }).nullable(),
  })
  .refine((d) => {
    const ids = new Set(d.categories.map((c) => c.id))
    return (
      ids.has('general') &&
      (d.prefs.lightAt ?? '07:00') !== (d.prefs.darkAt ?? '19:00') &&
      d.life.routines.every(
        (r) =>
          ids.has(r.category) &&
          (!r.schedule || !d.series.some((s) => s.id === r.schedule && s.group !== r.id)),
      ) &&
      (!d.timer?.guide || d.timer.group === d.timer.guide.routine) &&
      d.projects.every((p) => ids.has(p.category)) &&
      d.series.every((s) => ids.has(s.task.category)) &&
      d.changes.every((c) => ids.has(c.task.category)) &&
      d.sessions.every((s) => ids.has(s.category)) &&
      (!d.timer || ids.has(d.timer.category))
    )
  }, 'Unknown category')
  .refine(
    (d) =>
      d.series.every(
        (s) => (!s.until || s.until >= s.task.day) && new Set(s.days).size === s.days.length,
      ) && d.changes.every((i) => i.key.startsWith(i.source + '_')),
    'Invalid schedule',
  )
export type Data = z.infer<typeof schema>
export type Task = z.infer<typeof task>
export type Series = z.infer<typeof series>
export type Item = z.infer<typeof item>
export type Timer = z.infer<typeof timer>
export type Session = z.infer<typeof session>
export type Outcome = Exclude<Item['status'], 'Planned'>
export type Entry = z.infer<typeof entry>
export type Category = z.infer<typeof category>
export type Prefs = Data['prefs']
export type Notice = z.infer<typeof notice>
export type Energy = z.infer<typeof energy>
export const uid = () => crypto.getRandomValues(new Uint32Array(4)).join('-')
export const levels: Energy[] = ['Low', 'Medium', 'High']
export function blank(day: string): Task {
  return {
    day,
    title: '',
    minutes: 30,
    time: null,
    fixed: false,
    category: 'general',
    priority: 'Normal',
    reminder: null,
    steps: [],
    notes: '',
    energy: null,
  }
}
export function newSeries(task: Task, group = uid()): Series {
  return { id: uid(), group, task, days: [], every: 1, until: null }
}

// Validate recovered editor state before using any imported draft.
const editable = z.string().max(160)
export const draftForms = {
  trip: z.object({
    name: editable,
    ids: refs,
    added: z.array(errand.extend({ name: editable })).refine(unique),
    items: z.array(purchase).refine(unique),
  }),
  errand: errand.extend({ name: editable }),
  project: project.safeExtend({
    title: editable,
    milestones: z.array(z.object({ id, title: editable, done: z.boolean() })),
  }),
  note: z.object({ text: noteText, link: z.string(), media: z.array(media) }),
  task: z.object({
    t: task.safeExtend({
      title: editable,
      steps: z.array(
        z.object({ id, title: editable, done: z.boolean(), minutes: minutes.optional() }),
      ),
    }),
    days: series.shape.days,
    every: series.shape.every,
    until: z.string(),
  }),
}
