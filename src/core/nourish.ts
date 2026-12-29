import {
  cards,
  measures,
  uid,
  mealSchema,
  mealKinds,
  blank,
  type Meal,
  type Food,
  type Yours,
  type Data,
  type Task,
  type Flag,
} from './model'
import { dayOf, localDate, wall, nowMinute } from './time'
import { applyPlan, emptyRow } from './talk'
export const cardNames = {
  fast: 'Quick focus',
  energy: 'Energy Check-in',
  favorites: 'My Favorites',
  meals: 'Nourish on Today',
  timeline: 'Upcoming activities',
  progress: 'Daily progress',
  reflection: 'Personal reflection',
  quick: 'Quick actions',
  motivation: 'Encouraging messages',
  suggestions: 'Helpful suggestions',
}
export const sections = [
  [
    'Planning & Focus',
    ['budget', 'Time budget'],
    ['projects', 'Projects'],
    ['rescue', 'Focus Rescue'],
    ['momentum', 'Just Two Minutes'],
  ],
  ['Wellness & Nourish', ['nourish', 'Nourish'], ['garden', 'Life Balance Garden']],
  [
    'Journaling & Reflection',
    ['dump', 'Brain Dump'],
    ['reflect', 'Weekly reflection'],
    ['insights', 'Insights'],
    ['journey', 'My Journey'],
  ],
  ['Shopping & Errands', ['errands', 'Smart Errand Bundling']],
  [
    'Personal Growth',
    ['life', 'My Life'],
    ['lab', 'Habit Laboratory'],
    ['routines', 'Routine Builder'],
    ['compass', 'Life Compass'],
    ['letters', 'Future Me'],
    ['people', 'Connection Keeper'],
  ],
  [
    'Companion Tools',
    ['decide', 'Help Me Decide'],
    ['simplify', 'Simplify My Day'],
    ['waiting', 'I Have a Few Minutes'],
    ['playbook', 'My Personal Playbook'],
    ['bridge', 'Memory Bridge'],
  ],
  ['Voice & Connections', ['talk', 'Talk It Out'], ['voice', 'Voice Assistants & Connections']],
] as const
export const optionNames: Record<Flag, string> = {
  calories: 'Show calories',
  macros: 'Show macronutrients',
  mood: 'Food & Mood prompts',
  hunger: 'Hunger and influences',
  fullness: 'Fullness and feelings',
  intent: 'Eating intention',
  summary: 'Nourish in Insights',
  voiceFood: 'Voice food suggestions',
  ingredients: 'Ingredient shopping suggestions',
  mealAlerts: 'Allow meal reminders',
  snackAlerts: 'Allow snack reminders',
  totals: 'Daily and weekly nutrition totals',
  patterns: 'Show timing and food patterns',
  todayFood: 'Show food names on Today',
}
export function settings(d: Data): Yours {
  return (
    d.yours ?? {
      version: 1,
      hidden: ['meals', 'reflection'],
      order: [...cards],
      layout: 'Custom',
      options: {},
    }
  )
}
export const option = (d: Data, k: Flag) => !!settings(d).options[k]
export function visible(d: Data, k: string) {
  if (k === 'favorites') return !d.prefs.hideFavorites
  if (k === 'insights' || k === 'motivation') return d.prefs[k]
  if (k === 'errands') return !d.journey.disabled.includes(k)
  if (['lab', 'routines', 'compass', 'letters', 'people'].includes(k))
    return !d.life.disabled.some((x) => x === k)
  if (['decide', 'simplify', 'waiting', 'playbook', 'bridge', 'suggestions'].includes(k))
    return !d.companion.disabled.some((x) => x === k)
  return !settings(d).hidden.includes(k)
}
export function visibility(d: Data, k: string, on: boolean): Partial<Data> {
  const s = settings(d)
  const patch: Partial<Data> = { yours: { ...s, layout: 'Custom' } }
  function toggle<T extends string>(list: T[]) {
    return on ? list.filter((x) => x !== k) : [...new Set([...list, k as T])]
  }
  if (k === 'favorites') patch.prefs = { ...d.prefs, hideFavorites: !on }
  else if (k === 'insights' || k === 'motivation') patch.prefs = { ...d.prefs, [k]: on }
  else if (k === 'errands') patch.journey = { ...d.journey, disabled: toggle(d.journey.disabled) }
  else if (['lab', 'routines', 'compass', 'letters', 'people'].includes(k))
    patch.life = { ...d.life, disabled: toggle(d.life.disabled) }
  else if (['decide', 'simplify', 'waiting', 'playbook', 'bridge', 'suggestions'].includes(k))
    patch.companion = { ...d.companion, disabled: toggle(d.companion.disabled) }
  else patch.yours = { ...s, layout: 'Custom', hidden: toggle(s.hidden) }
  return patch
}
export const layouts = ['Simple & Focused', 'Daily Balance', 'Everything'] as const
export function preset(d: Data, layout: (typeof layouts)[number]): Partial<Data> {
  const order =
    layout === 'Daily Balance'
      ? ([
          'meals',
          'favorites',
          'timeline',
          'progress',
          'reflection',
          'energy',
          'fast',
          'quick',
          'motivation',
          'suggestions',
        ] as const)
      : cards
  const patch: Partial<Data> = {}
  for (const key of cards)
    Object.assign(
      patch,
      visibility(
        { ...d, ...patch },
        key,
        layout === 'Everything' ||
          (layout === 'Daily Balance' ? key !== 'suggestions' : ['timeline', 'fast'].includes(key)),
      ),
    )
  return { ...patch, yours: { ...patch.yours!, order: [...order], layout } }
}
export const mealLead = (d: Data, t: Task) =>
  t.meal
    ? visible(d, 'nourish') && option(d, t.meal === 'Snack' ? 'snackAlerts' : 'mealAlerts')
      ? t.reminder
      : null
    : (t.reminder ?? (d.prefs.transition ? (d.prefs.lead ?? 15) : null))
// Snoozes belong to a particular reminder, not the Planner occurrence.
// Rescheduling the task creates a different root reminder.
export function mealAlarm(d: Data, key: string, at: number) {
  const root = key + '@' + at
  return d.notices.find((n) => (n.id === root || n.id.startsWith(root + '~')) && n.mealSnooze)
    ?.mealSnooze
}
export function food(name = '', quantity = ''): Food {
  return {
    id: uid(),
    name,
    quantity,
    portion: '',
    serving: '',
    Calories: '',
    Protein: '',
    Carbohydrates: '',
    Fat: '',
  }
}
export function meal(kind: Meal['kind'] = 'Other', date = new Date()): Meal {
  return {
    id: uid(),
    day: dayOf(date),
    time: wall(nowMinute(date)),
    created: +date,
    updated: +date,
    kind,
    label: '',
    foods: [food()],
    notes: '',
    nutrition: '',
    why: '',
    hunger: '',
    after: '',
    mood: '',
    intention: '',
    favorite: false,
  }
}
export function duplicate(m: Meal): Meal {
  return {
    ...meal(m.kind),
    label: m.label,
    foods: m.foods.map((f) => ({ ...f, id: uid() })),
    nutrition: m.nutrition,
  }
}
export function saveMeal(d: Data, m: Meal, editing = false): Data['nourish'] {
  if (!mealSchema.safeParse(m).success)
    throw Error('Check each food name, date, time and number. Use non-negative numbers.')
  if (wall(nowMinute(localDate(m.day, m.time))) !== m.time)
    throw Error('This local time does not exist. Check the clock change.')
  const list = d.nourish?.meals ?? []
  if (list.some((x) => x.id === m.id) !== editing)
    throw Error('This meal changed. Reopen Food Journal.')
  return {
    version: 1,
    meals: [{ ...m, updated: Date.now() }, ...list.filter((x) => x.id !== m.id)],
  }
}
export function totals(d: Data, meals: Meal[], summary = false) {
  if (summary && !option(d, 'totals')) return []
  return measures.flatMap((k) => {
    if (!option(d, k === 'Calories' ? 'calories' : 'macros')) return []
    const vals = meals.flatMap((m) => m.foods.map((f) => f[k])).filter(Boolean)
    return vals.length
      ? [
          k +
            ' · ' +
            Number(vals.reduce((n, v) => n + Number(v), 0).toFixed(3)) +
            (k === 'Calories' ? '' : ' g'),
        ]
      : []
  })
}
export function parseMeal(text: string) {
  const s = text.trim().replace(/[.!?]+$/, '')
  const kind = mealKinds.find((k) => new RegExp('\\b' + k + '\\b', 'i').test(s)) ?? 'Other'
  const time = s.match(/\b(\d{1,2})(?::(\d\d))?\s*(am|pm)\b/i)
  const clock = /\bnoon\b/i.test(s)
    ? '12:00'
    : time && +time[1] <= 12 && +time[1] > 0 && +(time[2] ?? 0) < 60
      ? wall(((+time[1] % 12) + (/pm/i.test(time[3]) ? 12 : 0)) * 60 + Number(time[2] || 0))
      : null
  const day = new Date()
  if (/\btomorrow\b/i.test(s)) day.setDate(day.getDate() + 1)
  if (/\byesterday\b/i.test(s)) day.setDate(day.getDate() - 1)
  if (
    /^(?:i )?(?:want to plan|plan|need to remember to eat|remind me to eat)\b/i.test(s) &&
    kind !== 'Other'
  )
    return { task: { ...blank(dayOf(day)), title: kind, meal: kind, time: clock } }
  if (
    !/^(?:i )?(?:ate|had|logged|snacked on)\s/i.test(s) ||
    /\b(?:buy|pick up|call|appointment|meeting)\b/i.test(s)
  )
    return
  const m = meal(kind, day)
  m.time = clock ?? ''
  m.mood = s.match(/feeling (.+)$/i)?.[1].slice(0, 160) ?? ''
  const words = s
    .replace(/^(?:i )?(?:ate|had|logged|snacked on)\s+/i, '')
    .replace(
      /\s+(?:because|around|at|today|yesterday|feeling|earlier|for (?:a )?(?:breakfast|lunch|dinner|snack))\b.*/i,
      '',
    )
  m.foods = words.split(/,\s*(?:and )?| and /i).map((w) => {
    const kcal = w.match(/\b(\d+(?:\.\d+)?)\s*(?:calories|kcal)/i)
    const cleaned = w.replace(kcal?.[0] ?? '', '').trim()
    const q=cleaned.match(/^((?:\d+(?:\.\d+)?|a|an|one|two|three|four|five|six)(?:\s+(?:slices?|cups?|pieces?|bowls?|glasses?|servings?)(?= of ))?)\s+(?:of )?(.+)$/i)
    const f = food(q?.[2] ?? cleaned, q?.[1] ?? '')
    f.Calories = kcal?.[1] ?? ''
    return f
  })
  return { meal: m }
}
export function ingredients(
  d: Data,
  rows: { name: string; quantity: string; store: string; trip: string }[],
  mealId?: string,
) {
  if (!rows.length) throw Error('Select at least one ingredient.')
  const patch = applyPlan(
    d,
    rows.map((r) => ({ ...emptyRow(r.name, 'Shopping'), ...r })),
  )
  const trip = rows[0].trip || patch.journey?.outings.at(-1)?.id
  if (mealId && d.nourish && trip)
    patch.nourish = {
      ...d.nourish,
      meals: d.nourish.meals.map((m) => (m.id === mealId ? { ...m, trip } : m)),
    }
  return patch
}
