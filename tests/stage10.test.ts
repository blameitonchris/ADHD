import { describe, it, expect } from 'vitest'
import { initial, onDay } from '../src/core/schedule'
import { blank, cards, newSeries, schema, type Data } from '../src/core/model'
import { dayOf, shift, localDate } from '../src/core/time'
import { due } from '../src/core/reminders'
import { serializeBackup, readBackup } from '../src/core/storage'
import { project } from '../src/core/localShopping'
import { chapters } from '../src/ui/chapters'
import {
  parseMeal,
  food,
  meal,
  saveMeal,
  duplicate,
  ingredients,
  settings,
  totals,
  preset,
  layouts,
  visible,
  visibility,
  mealLead,
} from '../src/core/nourish'
function entry() {
  const m = meal('Breakfast')
  m.foods = [
    { ...food('Oats'), Calories: '25', Protein: '1.1' },
    { ...food('Milk'), Calories: '15' },
  ]
  m.mood = 'quiet morning'
  m.notes = 'sensitive text'
  return m
}
function library() {
  const d = initial(false)
  d.nourish = saveMeal(d, entry())
  d.energy = { day: dayOf(), level: 'Low' }
  d.prefs.favorites = ['Nourish', 'Focus Rescue', 'Talk It Out']
  return d
}
describe('Nourish and personalization', () => {
  it('opens older libraries without new records or prompts', () => {
    const d = readBackup(serializeBackup(initial(false)))
    expect(d.nourish).toBeUndefined()
    expect(settings(d).options).toEqual({})
    expect(visible(d, 'energy')).toBe(true)
  })
  it('guards edits, double saves, and separate copies', () => {
    const d = library(),
      m = d.nourish!.meals[0]
    expect(() => saveMeal(d, m)).toThrow()
    const copy = duplicate(m)
    expect(copy.notes + copy.mood).toBe('')
    expect(saveMeal(d, copy)?.meals).toHaveLength(2)
    expect(saveMeal(d, { ...m, label: 'Early' }, true)?.meals).toHaveLength(1)
  })
  it.each(['-1', 'NaN', '3..6', '1e8'])('rejects invalid nutrition %s', (v) => {
    const m = entry()
    m.foods[0].Protein = v
    expect(() => saveMeal(initial(false), m)).toThrow()
  })
  it('rejects duplicate meal IDs, invalid dates, times, and layout order', () => {
    const d = library(),
      m = d.nourish!.meals[0]
    for (const bad of [{ day: '2026-02-29' }, { time: '25:00' }, { foods: [food(' ')] }])
      expect(() => saveMeal(d, { ...m, ...bad }, true)).toThrow()
    expect(() =>
      readBackup(serializeBackup({ ...d, nourish: { version: 1, meals: [m, m] } })),
    ).toThrow()
    expect(schema.safeParse({ ...d, yours: { ...settings(d), order: [] } }).success).toBe(false)
  })
  it('totals entered values only with explicit preferences', () => {
    const d = library(),
      rows = d.nourish!.meals
    expect(totals(d, rows)).toEqual([])
    d.yours = { ...settings(d), options: { calories: true, macros: true } }
    expect(totals(d, rows, true)).toEqual([])
    expect(totals(d, rows)).toEqual(['Calories · 40', 'Protein · 1.1 g'])
  })
  it.each(layouts)('round trips %s, all toggles, energy and favorite records', (layout) => {
    let d = library()
    d = { ...d, ...preset(d, layout) }
    for (const key of [...cards, 'nourish', 'insights', 'errands', 'journey', 'voice', 'lab']) {
      d = { ...d, ...visibility(d, key, false) }
      expect(visible(d, key)).toBe(false)
    }
    d = readBackup(serializeBackup(d))
    expect(d.energy?.level).toBe('Low')
    expect(d.prefs.favorites?.[0]).toBe('Nourish')
    for (const key of [...cards, 'nourish', 'insights', 'errands', 'journey', 'voice', 'lab']) {
      d = { ...d, ...visibility(d, key, true) }
      expect(visible(d, key)).toBe(true)
    }
    expect(d.nourish?.meals[0].mood).toBe('quiet morning')
  })
  it('large library with midnight boundaries', () => {
    const d = library()
    d.nourish!.meals = Array.from({ length: 500 }, (_, i) => ({
      ...entry(),
      day: shift(dayOf(), -i),
      time: i % 2 ? '23:59' : '00:00',
    }))
    expect(readBackup(serializeBackup(d)).nourish?.meals).toEqual(d.nourish!.meals)
  })
  it('does not project private fields or unselected foods to shopping', () => {
    let d = library()
    d = {
      ...d,
      ...ingredients(
        d,
        [{ name: 'Oats', quantity: '1 bag', store: 'Market', trip: '' }],
        d.nourish!.meals[0].id,
      ),
    }
    const payload = JSON.stringify(
      project(
        d,
        d.journey.outings.map((t) => t.id),
      ),
    )
    expect(payload).toContain('Oats')
    expect(payload).not.toMatch(/quiet morning|sensitive text|Milk|Calories|nourish/i)
  })
  it('separates voice capture, plans, ambiguous times, and errands', () => {
    expect(
      parseMeal('I had oatmeal and a banana for breakfast.')?.meal?.foods.map((f) => f.name),
    ).toEqual(['oatmeal', 'banana'])
    expect(parseMeal('I ate a chicken sandwich around noon.')?.meal?.time).toBe('12:00')
    expect(parseMeal('I want to plan dinner for 6:30.')?.task?.time).toBeNull()
    expect(parseMeal('I need to remember to eat lunch tomorrow.')?.task?.day).toBe(
      shift(dayOf(), 1),
    )
    expect(parseMeal('I had a snack earlier because I was feeling stressed.')?.meal?.mood).toBe(
      'stressed',
    )
    expect(parseMeal('I had to buy milk')).toBeUndefined()
  })
  it('handles recurring plans, midnight, explicit alerts and snoozes without moving meals', () => {
    const d: Data = library()
    d.prefs.reminders = true
    const date = dayOf()
    const task = {
      ...blank(date),
      title: 'Private meal',
      meal: 'Snack' as const,
      time: '00:05',
      reminder: 10,
    }
    const series = newSeries(task)
    series.days = [localDate(date).getDay()]
    d.series = [series]
    expect(onDay(d, shift(date, 7))).toHaveLength(1)
    const now = +localDate(shift(date, -1), '23:55')
    expect(due(d, now)).toHaveLength(0)
    d.yours = { ...settings(d), options: { snackAlerts: true } }
    const [first] = due(d, now)
    expect(first.text).not.toContain(task.title)
    d.notices = [{ ...first, read: true, mealSnooze: now + 600000 }]
    expect(due(d, now + 590000)).toHaveLength(0)
    expect(due(d, now + 600000)).toHaveLength(1)
    expect(mealLead({ ...d, ...visibility(d, 'nourish', false) }, task)).toBeNull()
    expect(mealLead({ ...d, ...visibility(d, 'meals', false) }, task)).toBe(10)
  })
  it('retains preceding chapters and adds a connected walkthrough', () => {
    expect(chapters.slice(-2).map((c) => c.steps.length)).toEqual([24, 12])
  })
})
