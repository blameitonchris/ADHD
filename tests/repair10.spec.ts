import { test, expect, type Page } from '@playwright/test'
import { readBackup } from '../src/core/storage'
import { readFileSync } from 'node:fs'

const cards = [
  ['Nourish', 'Nourish', 'Quick Add Food'],
  ['Food Journal', 'Food Journal', 'All dates'],
  ['Mindful Eating', 'Mindful Eating', 'Mindful Eating preferences'],
  ['Meal Scheduling', 'Meal Schedule', 'Plan in Planner'],
  ['Food & Mood', 'Food & Mood', 'Food & Mood preferences'],
  ['Voice Food Logging', 'Voice Food Logging', 'Review my words'],
  ['Make ADHD Yours', 'Make ADHD Yours', 'Wellness & Nourish'],
  ['Customize Today', 'Make ADHD Yours', 'Restore recommended order'],
  ['Suggested Layouts', 'Make ADHD Yours', 'Daily Balance'],
]
const dialog = (p: Page) => p.locator('dialog[open]').last()
const title = (p: Page, name: string) => expect(dialog(p)).toHaveAttribute('aria-label', name)
const btn = (p: Page, name: string) => dialog(p).getByRole('button', { name, exact: true })
const hit = (p: Page, name: string) => btn(p, name).click()
const root = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first().click()
const toggle = (p: Page, name: string) =>
  dialog(p).getByRole('switch', { name, exact: true }).click()
const news = "What's New"
const feature = (p: Page, n: string) =>
  dialog(p)
    .locator('.discovery')
    .filter({ has: p.getByRole('heading', { name: n, exact: true }) })
async function open(p: Page, name: string) {
  await root(p, 'Settings')
  await root(p, name)
  await title(p, name)
}
const nourish = (p: Page) => open(p, 'Nourish')
async function exported(p: Page) {
  await p.reload()
  await root(p, 'Settings')
  const wait = p.waitForEvent('download')
  await root(p, 'Export backup')
  return readBackup(readFileSync(await (await wait).path(), 'utf8'))
}
test.use({
  viewport: { width: 390, height: 844 },
  reducedMotion: 'reduce',
  hasTouch: true,
  actionTimeout: 6000,
})
for (const [i, [width, height]] of [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [844, 390],
  [1024, 600],
  [1440, 900],
].entries()) {
  test('directory and layout round trips ' + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height })
    await p.goto('/')
    await root(p, 'Settings')
    await root(p, i % 2 ? 'Light' : 'Dark')
    if (i % 2 === 0) await p.getByRole('switch', { name: 'Larger text', exact: true }).click()
    await root(p, news)
    const d = dialog(p)
    await d.getByRole('combobox', { name: 'Stage', exact: true }).selectOption('10')
    await expect(d.locator('.discovery')).toHaveCount(9)
    const subset = width === 390 || width === 1024 ? cards : [cards[i % 6], cards[8]]
    for (const [idx, [name, destination, control]] of subset.entries()) {
      const card = feature(p, name)
      await card.locator('summary').click()
      const button = card.getByRole('button', { name: 'Try it' })
      await button.evaluate((b) => b.scrollIntoView({ block: 'center' }))
      const scroll = await d.evaluate((el) => el.scrollTop)
      await button.tap()
      await title(p, destination)
      await expect(btn(p, control)).toBeVisible()
      expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy()
      if (name === 'Suggested Layouts') {
        await hit(p, 'Simple & Focused')
        await expect(btn(p, 'Apply layout')).toBeInViewport({ ratio: 0.95 })
        await expect(btn(p, 'Cancel')).toBeInViewport({ ratio: 0.95 })
        await hit(p, 'Cancel')
        await expect(d).toContainText('Preview canceled')
      }
      const method = (i + idx) % 5
      if (method === 0) await hit(p, 'Close')
      if (method === 1) await hit(p, 'Back')
      if (method === 2) await p.keyboard.press('Escape')
      if (method === 3) await p.mouse.click(2, 2)
      if (method === 4) await p.goBack()
      await title(p, news)
      await expect(d.getByRole('combobox', { name: 'Stage', exact: true })).toHaveValue('10')
      await expect(card.locator('details')).toHaveAttribute('open', '')
      await expect(button).toBeFocused()
      expect(Math.abs((await d.evaluate((el) => el.scrollTop)) - scroll)).toBeLessThanOrEqual(2)
    }
    await d.getByRole('combobox', { name: 'Category', exact: true }).selectOption('Nourish')
    await d.getByRole('searchbox').fill('voice food')
    await feature(p, 'Voice Food Logging').getByRole('button', { name: 'Try it' }).click()
    await title(p, 'Voice Food Logging')
    await hit(p, 'Close')
    await title(p, news)
    await expect(d.getByRole('searchbox')).toHaveValue('voice food')
    await expect(d.getByRole('combobox', { name: 'Category', exact: true })).toHaveValue('Nourish')
  })
}
test('voice fallback, editable meal review offline, cancellation and shopping distinction', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined })
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined })
  })
  await p.goto('/')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await open(p, news)
  await feature(p, 'Voice Food Logging').getByRole('button', { name: 'Try it' }).click()
  const d = dialog(p)
  await expect(d).toContainText('Typing works offline')
  await hit(p, 'Keyboard dictation help')
  await d
    .getByLabel('Your thoughts')
    .fill('I had scrambled eggs, two slices of toast, and coffee for breakfast.')
  await hit(p, 'Review my words')
  await title(p, 'Quick Add Food')
  const names = d.getByLabel('Food name')
  await expect(names).toHaveCount(3)
  await expect(names.first()).toHaveValue('scrambled eggs')
  await expect(names.nth(1)).toHaveValue('toast')
  await expect(d.getByLabel('Quantity').nth(1)).toHaveValue('two slices')
  await expect(names.last()).toHaveValue('coffee')
  await expect(d.getByLabel('Meal category')).toHaveValue('Breakfast')
  await hit(p, 'Cancel')
  await title(p, 'Voice Food Logging')
  await hit(p, 'Review my words')
  await names.last().fill('Tea')
  await d.getByLabel('Quantity').last().fill('1 cup')
  await d.locator('input[type=time]').fill('08:20')
  await d.locator('input[type=date]').fill('2026-12-20')
  await d.locator('summary').filter({ hasText: 'Optional fields' }).click()
  await toggle(p, 'Food & Mood prompts')
  await d.getByLabel('Mood before').fill('Rested')
  await hit(p, 'Save meal')
  await title(p, 'Food Journal')
  await expect(d).toContainText('1 cup Tea')
  await hit(p, 'Back')
  await title(p, 'Voice Food Logging')
  await expect(d.getByLabel('Your thoughts')).toHaveValue('')
  await d.getByLabel('Your thoughts').fill('I need to buy eggs.')
  await hit(p, 'Review my words')
  await expect(d.getByLabel('Store', { exact: true })).toBeVisible()
  await hit(p, 'Cancel')
  await title(p, news)
  const data = await exported(p)
  expect(data.nourish?.meals).toHaveLength(1)
  expect(data.nourish?.meals[0]).toMatchObject({ mood: 'Rested', day: '2026-12-20', time: '08:20' })
  expect(data.journey.outings).toHaveLength(0)
})
test('one meal links check-ins, mood, nutrition, patterns, and edits', async ({ page: p }) => {
  await p.goto('/')
  await nourish(p)
  const d = dialog(p)
  await hit(p, 'Mindful Eating')
  await toggle(p, 'Hunger and influences')
  await toggle(p, 'Eating intention')
  await hit(p, 'Add a new meal')
  await d.getByLabel('Food name').fill('Yogurt')
  await hit(p, 'Add another food')
  await hit(p, 'Remove food 2')
  await d.getByLabel('How hungry').selectOption({ index: 3 })
  await d.getByLabel('Did this feel').selectOption('Yes')
  await hit(p, 'Save meal')
  await title(p, 'Mindful Eating')
  await expect(d).toContainText('Moderately hungry')
  await hit(p, 'Edit check-in')
  await hit(p, 'Back')
  await title(p, 'Mindful Eating')
  await hit(p, 'Close')
  await title(p, 'Nourish')
  await hit(p, 'Food & Mood')
  await toggle(p, 'Food & Mood prompts')
  await toggle(p, 'Fullness and feelings')
  await toggle(p, 'Show timing and food patterns')
  await hit(p, 'Add observation')
  await d.getByLabel('Mood before').fill('Calm')
  await d.getByLabel('How are you feeling').selectOption('Comfortable')
  await d.getByLabel('Personal notes').fill('At the park')
  await hit(p, 'Save meal')
  await title(p, 'Food & Mood')
  await hit(p, 'Daily')
  await expect(d).toContainText('calm × 1')
  await hit(p, 'Weekly')
  await expect(d).toContainText('After · Comfortable')
  await hit(p, 'Edit observation')
  await d.getByLabel('Mood before').fill('Happy')
  await hit(p, 'Save meal')
  await expect(d).toContainText('happy × 1')
  await hit(p, 'Food & Mood preferences')
  await title(p, 'Nourish settings')
  await p.keyboard.press('Escape')
  await title(p, 'Food & Mood')
  await hit(p, 'Back')
  await title(p, 'Nourish')
  await hit(p, 'Optional nutrition')
  await toggle(p, 'Show calories')
  await toggle(p, 'Show macronutrients')
  await toggle(p, 'Daily and weekly nutrition totals')
  await hit(p, 'Enter nutrition')
  for (const [label, v] of [
    ['Calories', '175'],
    ['Protein (g)', '8'],
    ['Carbohydrates (g)', '20'],
    ['Fat (g)', '4'],
  ])
    await d.getByLabel(label, { exact: true }).fill(v)
  await hit(p, 'Save meal')
  await title(p, 'Optional nutrition')
  await expect(d).toContainText('Weekly totals · Calories · 175')
  await hit(p, 'Daily')
  await expect(d).toContainText('Daily totals · Calories · 175')
  await toggle(p, 'Show calories')
  await expect(d).not.toContainText('175')
  await hit(p, 'Back')
  await title(p, 'Nourish')
  const data = await exported(p)
  expect(data.nourish?.meals).toHaveLength(1)
  expect(data.nourish?.meals[0]).toMatchObject({
    mood: 'Happy',
    after: 'Comfortable',
    intention: 'Yes',
    notes: 'At the park',
    foods: [{ Calories: '175', Fat: '4', Protein: '8', Carbohydrates: '20' }],
  })
})
test('apply, reopen and undo layouts', async ({ page: p }) => {
  await p.goto('/')
  for (const layout of ['Simple & Focused', 'Daily Balance', 'Everything']) {
    await open(p, 'Make ADHD Yours')
    await hit(p, 'Suggested layouts')
    await hit(p, layout)
    await hit(p, 'Apply layout')
    await expect(dialog(p)).toContainText(layout + ' applied')
    if (layout === 'Everything') {
      await hit(p, 'Undo layout')
      await expect(dialog(p)).toContainText('Current layout · Daily Balance')
      await hit(p, layout)
      await hit(p, 'Apply layout')
      await expect(dialog(p)).toContainText(layout + ' applied')
    }
    await hit(p, 'View Today')
    await p.reload()
    await expect(p.locator('[data-guide=energy]')).toHaveCount(
      layout === 'Simple & Focused' ? 0 : 1,
    )
    await expect(p.locator('[data-guide=quick]')).toHaveCount(layout === 'Simple & Focused' ? 0 : 1)
    await expect(p.locator('.lifeDoor').filter({ hasText: 'Nourish' })).toHaveCount(
      layout === 'Simple & Focused' ? 0 : 1,
    )
    if (layout === 'Daily Balance')
      await expect(p.locator('[data-card]').first()).toHaveAttribute('data-card', 'meals')
    const data = await exported(p)
    expect(data.yours?.layout).toBe(layout)
  }
})
test('nine Start Tutorial buttons launch matching hands-on lessons and return to their own step', async ({
  page: p,
}) => {
  await p.goto('/')
  for (const [name, destination, control] of cards) {
    await open(p, news)
    const card = feature(p, name)
    await card.locator('summary').click()
    await card.getByRole('button', { name: 'Start Tutorial' }).click()
    await expect(p.locator('#tourTitle')).toHaveText(name)
    await p.locator('.tourRing').tap()
    await title(p, destination)
    await expect(btn(p, control)).toBeVisible()
    await hit(p, 'Return to tour')
    await expect(p.locator('#tourTitle')).toHaveText(name)
    await root(p, 'Pause tour')
  }
  const data = await exported(p)
  expect(data.nourish).toBeUndefined()
  expect(data.yours).toBeUndefined()
})
test('Nourish links, reminder preferences and original recorded meals', async ({ page: p }) => {
  await p.goto('/')
  await nourish(p)
  const d = dialog(p)
  await hit(p, 'Meal Schedule')
  await hit(p, 'Reminder options')
  await toggle(p, 'Allow meal reminders')
  await hit(p, 'Back')
  await title(p, 'Meal Schedule')
  await hit(p, 'Plan in Planner')
  await d.locator('input[type=time]').first().fill('12:15')
  await d.getByRole('combobox', { name: 'Reminder', exact: true }).selectOption('5')
  await hit(p, 'Add to plan')
  await title(p, 'Meal Schedule')
  await d
    .getByRole('button', { name: /Lunch ·|Lunch .*12:15/ })
    .first()
    .click()
  await title(p, 'Activity details')
  await hit(p, 'Log this meal')
  await d.getByLabel('Food name').fill('Soup')
  await hit(p, 'Save meal')
  await title(p, 'Food Journal')
  await p.reload()
  await nourish(p)
  await d.getByRole('button', { name: /Soup/ }).click()
  await title(p, 'Edit meal')
  await hit(p, 'Cancel')
  await title(p, 'Nourish')
  await d.getByText('Connect your tools').click()
  for (const name of [
    'Talk It Out',
    'Brain Dump',
    'Routine Builder',
    'Habit Laboratory',
    'Mission Ready',
    'What-If Machine',
    'Help Me Get Unstuck',
    'My Personal Playbook',
  ]) {
    await hit(p, name)
    await title(p, name === 'Help Me Get Unstuck' ? 'Friction Detective' : name)
    await hit(p, 'Back')
    await title(p, 'Nourish')
  }
  const data = await exported(p)
  expect(data.nourish?.meals[0].plan).toBeTruthy()
  expect(data.yours?.options.mealAlerts).toBe(true)
  expect(data.series.find((x) => x.task.meal)?.task.reminder).toBe(5)
})
test('feature search opens working tools, including optional nutrition', async ({ page: p }) => {
  await p.goto('/')
  await root(p, 'Show Me Around')
  for (const [phrase, name] of [
    ['track calories', 'Optional nutrition'],
    ['log food with my voice', 'Voice Food Logging'],
    ['track food and mood', 'Food & Mood'],
    ['track hunger', 'Mindful Eating'],
  ]) {
    const search = p.getByRole('searchbox', { name: 'Search for help' })
    await search.fill(phrase)
    await root(p, 'Open ' + name)
    await title(p, name)
    await hit(p, 'Close')
    await expect(search).toHaveValue(phrase)
  }
})
test('personal setup, hidden tools and linked Insights affect their real screens', async ({
  page: p,
}) => {
  await p.goto('/')
  await open(p, 'Make ADHD Yours')
  const d = dialog(p)
  await hit(p, 'Suggested layouts')
  await d.locator('select').selectOption('Planning meals')
  await expect(d).toContainText('Preview · Daily Balance')
  await hit(p, 'Cancel')
  await hit(p, 'Planning & Focus')
  for (const key of ['Time budget', 'Projects', 'Focus Rescue', 'Just Two Minutes'])
    await toggle(p, key)
  await hit(p, 'Shopping & Errands')
  await toggle(p, 'Smart Errand Bundling')
  await hit(p, 'Journaling & Reflection')
  for (const key of ['Brain Dump', 'Weekly reflection', 'My Journey']) await toggle(p, key)
  await hit(p, 'Voice & Connections')
  await toggle(p, 'Talk It Out')
  await toggle(p, 'Voice Assistants & Connections')
  await hit(p, 'Wellness & Nourish')
  await toggle(p, 'Nourish in Insights')
  await toggle(p, 'Life Balance Garden')
  await hit(p, 'View Today')
  await root(p, 'Quick actions')
  for (const key of ['Focus Rescue', 'Just Two Minutes', 'Brain Dump', 'My Journey', 'Talk It Out'])
    await expect(btn(p, key)).toHaveCount(0)
  await hit(p, 'Close')
  await root(p, 'Planner')
  for (const key of ['Time budget', 'Projects', 'Smart Errand Bundling', 'Talk It Out'])
    await expect(p.getByRole('button', { name: key, exact: true })).toHaveCount(0)
  await root(p, 'Journal')
  for (const key of ['Brain Dump', 'Weekly reflection', 'My Journey'])
    await expect(p.getByRole('button', { name: key, exact: true })).toHaveCount(0)
  await root(p, 'Insights')
  await expect(p.getByRole('button', { name: 'Life Balance Garden' })).toHaveCount(0)
  await root(p, 'Nourish Insights')
  await title(p, 'Nourish Insights')
  await hit(p, 'Close')
  await root(p, 'Settings')
  await expect(p.getByRole('button', { name: 'Voice command guide' })).toHaveCount(0)
})

test('meal shortcuts stay aligned with Journal and Insights actions', async ({ page: p }) => {
  await p.goto('/')
  await open(p, 'Make ADHD Yours')
  await hit(p, 'Wellness & Nourish')
  await toggle(p, 'Nourish in Insights')
  await hit(p, 'View Today')
  for (const page of ['Journal', 'Insights']) {
    await root(p, page)
    const shortcut = page === 'Journal' ? 'Food Journal' : 'Nourish Insights'
    const neighbor = page === 'Journal' ? 'New entry' : 'My Life'
    const box = (name: string) => p.getByRole('button', { name, exact: true })
      .evaluate(el => el.getBoundingClientRect().toJSON())
    await p.evaluate(() => document.fonts.ready)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 800 })
      const meal = await box(shortcut)
      const next = await box(neighbor)
      if (page === 'Journal') {
        expect(meal.bottom).toBeLessThan(next.top)
        expect(Math.abs(meal.right - next.right)).toBeLessThan(1)
      } else {
        expect(meal.right).toBeLessThan(next.left)
        expect(meal.top).toEqual(next.top)
        expect(meal.height).toEqual(next.height)
      }
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    await root(p, shortcut)
    await title(p, shortcut)
    await hit(p, 'Close')
  }
})
