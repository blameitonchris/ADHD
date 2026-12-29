import AxeBuilder from '@axe-core/playwright'
import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { readBackup } from '../src/core/storage'
const hit = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first().click()
const toggle = (p: Page, name: string) =>
  p.locator('dialog').getByRole('switch', { name, exact: true }).first().click()
const open = async (p: Page, name = 'Nourish') => {
  await hit(p, 'Settings')
  await hit(p, name)
}
const back = async (p: Page) =>
  p.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  reducedMotion: 'reduce',
  actionTimeout: 4800,
})
test('offline full meal, editing, duplication, shopping, private backup and delete', async ({
  page: p,
}) => {
  const outside: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:')) outside.push(r.url())
  })
  await p.goto('/')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await open(p)
  await hit(p, 'Nourish settings')
  for (const n of [
    'Show calories',
    'Show macronutrients',
    'Food & Mood prompts',
    'Ingredient shopping suggestions',
    'Daily and weekly nutrition totals',
  ])
    await toggle(p, n)
  await back(p)
  await hit(p, 'Quick Add Food')
  await p.getByLabel('Meal category').selectOption('Breakfast')
  await p.getByLabel('Food name').fill('Oats')
  await p.locator('dialog').getByLabel('Calories', { exact: true }).fill('120')
  await p.getByLabel('Mood before').fill('content')
  await p.getByLabel('Personal notes').fill('private note')
  await toggle(p, 'Save as a favorite meal')
  await hit(p, 'Add another food')
  await p.getByLabel('Food name').last().fill('Milk')
  await hit(p, 'Save meal')
  await expect(p.locator('article').first()).toContainText('Oats, Milk')
  await hit(p, 'Edit meal')
  await p.getByLabel('Food name').last().fill('Apple')
  await hit(p, 'Save meal')
  await hit(p, 'Duplicate meal')
  await expect(p.getByLabel('Personal notes')).toHaveValue('')
  await hit(p, 'Save meal')
  await expect(p.locator('dialog article')).toHaveCount(2)
  await hit(p, 'Delete entry')
  await hit(p, 'Delete meal')
  await p.reload()
  await open(p)
  await hit(p, 'Weekly Overview')
  await expect(p.locator('dialog')).toContainText('120')
  await hit(p, 'Daily')
  await expect(p.locator('dialog')).toContainText('120')
  await back(p)
  await hit(p, 'Food Journal')
  await hit(p, 'Review ingredients for shopping')
  await toggle(p, 'Oats')
  await p.getByLabel('Store', { exact: true }).fill('Big Y')
  await hit(p, 'Confirm shopping items (1)')
  await expect(p.locator('dialog')).toContainText('Oats')
  await p.reload()
  await hit(p, 'Settings')
  const wait = p.waitForEvent('download')
  await hit(p, 'Export backup')
  const buffer = readFileSync(await (await wait).path())
  const d = readBackup(buffer.toString())
  expect(d.nourish?.meals).toHaveLength(1)
  expect(d.nourish?.meals[0]).toMatchObject({
    favorite: true,
    mood: 'content',
    notes: 'private note',
  })
  expect(JSON.stringify(d.journey)).not.toMatch(/private note|Apple|content/)
  await p
    .locator('input[type=file]')
    .last()
    .setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer })
  await hit(p, 'Replace my data')
  await hit(p, 'Journal')
  await hit(p, 'Food Journal')
  await expect(p.locator('dialog')).toContainText('private note')
  expect(outside).toEqual([])
})
for (const [width, height, theme] of [
  [320, 640, 'Light'],
  [430, 930, 'Dark'],
  [844, 390, 'Auto'],
] as const)
  test('dashboard persistence and accessibility ' + theme, async ({ page: p }) => {
    await p.setViewportSize({ width, height })
    await p.goto('/')
    await open(p, 'Make ADHD Yours')
    await hit(p, 'Appearance & Accessibility')
    await toggle(p, 'Larger text')
    await p.locator('dialog select').selectOption(theme)
    await hit(p, 'Today Dashboard')
    await toggle(p, 'Energy Check-in')
    await toggle(p, 'Nourish on Today')
    await p.getByRole('button', { name: 'Move up Nourish on Today' }).press('Enter')
    expect(
      await p.locator('dialog').evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    ).toBeTruthy()
    await hit(p, 'View Today')
    await p.reload()
    await expect(p.locator('[data-guide=energy]')).toHaveCount(0)
    await expect(p.locator('[data-card=meals]')).toBeVisible()
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    ).toBeTruthy()
    await open(p, 'Make ADHD Yours')
    await hit(p, 'Suggested layouts')
    await hit(p, 'Everything')
    await hit(p, 'Apply layout')
    await hit(p, 'Undo layout')
    await hit(p, 'Today Dashboard')
    await toggle(p, 'Energy Check-in')
    await hit(p, 'Restore recommended order')
    await hit(p, 'View Today')
    await expect(p.locator('[data-guide=energy]')).toBeVisible()
    await open(p)
    await hit(p, 'Log a snack')
    expect(
      await p.locator('dialog').evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    ).toBeTruthy()
    await expect(p.locator('dialog').getByLabel('Calories', { exact: true })).toHaveCount(0)
  })
test('voice review requires opt-in and correctable time', async ({ page: p }) => {
  await p.goto('/')
  await open(p)
  await hit(p, 'Nourish settings')
  await toggle(p, 'Voice food suggestions')
  await p.reload()
  await open(p, 'Open Talk It Out')
  await p.getByLabel('Your thoughts').fill('I had oatmeal and a banana for breakfast.')
  await hit(p, 'Organize My Thoughts')
  await expect(p.getByLabel('Food name').first()).toHaveValue('oatmeal')
  await p.locator('dialog input[type=time]').first().fill('08:10')
  await hit(p, 'Save meal')
  await expect(p.locator('dialog')).toContainText('banana')
})
test('recover snack draft, hide and restore through search, schedule a separate meal', async ({
  page: p,
}) => {
  await p.goto('/')
  await open(p)
  await hit(p, 'Log a snack')
  await p.getByLabel('Food name').fill('Banana')
  await p.waitForTimeout(750)
  await p.reload()
  await open(p)
  await hit(p, 'Quick Add Food')
  await hit(p, 'Resume Draft')
  await expect(p.getByLabel('Meal category')).toHaveValue('Snack')
  await hit(p, 'Save meal')
  await expect(p.locator('dialog')).toContainText('Banana')
  await p.reload()
  await open(p, 'Make ADHD Yours')
  await hit(p, 'Wellness & Nourish')
  await toggle(p, 'Nourish')
  await hit(p, 'View Today')
  await hit(p, 'Journal')
  await expect(p.getByRole('button', { name: 'Food Journal' })).toHaveCount(0)
  await open(p, "What's New")
  const cards = p.locator('[aria-labelledby=stage-10] article')
  await expect(cards).toHaveCount(9)
  for (const term of [
    'Hide Energy Check-in',
    'Track food and mood',
    'Set a dinner reminder',
    'Move dashboard cards',
    'Add ingredients to shopping',
    'Track my meals',
  ]) {
    await p.getByRole('searchbox').fill(term)
    await expect(cards.first()).toBeVisible()
  }
  await cards.first().getByRole('button', { name: 'Open Settings' }).click()
  await toggle(p, 'Nourish')
  await hit(p, 'View Today')
  await hit(p, 'Planner')
  await hit(p, 'Meal Schedule')
  await hit(p, 'Plan in Planner')
  await p.locator('dialog input[type=time]').first().fill('12:00')
  await hit(p, 'Add to plan')
  await expect(p.getByRole('dialog',{name:'Meal Schedule'})).toBeVisible()
  await p.reload()
  await open(p)
  await expect(p.locator('dialog')).toContainText('Lunch')
  await expect(p.locator('dialog')).toContainText('Banana')
})

test('practice settings and a practice snack stay out of backups', async ({ page: p }) => {
  await p.goto('/')
  await hit(p, 'Show Me Around')
  await p.getByRole('checkbox', { name: 'Hands-on practice' }).check()
  await p
    .getByRole('button', { name: /Make Your Day Your Own/ })
    .first()
    .click()
  const tryIt = () => p.locator('.tourRing').tap()
  await tryIt()
  await hit(p, 'Today Dashboard')
  await toggle(p, 'Energy Check-in')
  await hit(p, 'Return to tour')
  for (let i = 0; i < 4; i++) await p.locator('.tour .primary').click()
  await tryIt()
  await hit(p, 'Log a snack')
  await p.getByLabel('Food name').fill('Practice fruit')
  await hit(p, 'Save meal')
  await expect(p.locator('dialog[data-practice]')).toContainText('Practice fruit')
  await hit(p, 'Return to tour')
  await hit(p, 'Pause tour')
  await hit(p, 'Settings')
  const wait = p.waitForEvent('download')
  await hit(p, 'Export backup')
  const data = readBackup(readFileSync(await (await wait).path(), 'utf8'))
  expect(data.nourish).toBeUndefined()
  expect(data.yours).toBeUndefined()
  expect(JSON.stringify(data)).not.toContain('Practice fruit')
})
test('all optional cards hidden and hidden favorite restored', async ({ page: p }) => {
  await p.goto('/')
  await open(p, 'Make ADHD Yours')
  await hit(p, 'Today Dashboard')
  await hit(p, 'Edit My Favorites')
  const dialog = p.locator('dialog')
  await dialog
    .getByRole('button', { name: /^Remove / })
    .first()
    .click()
  await dialog.locator('select').selectOption('Nourish')
  await hit(p, 'Save favorites')
  await expect(p.getByRole('dialog',{name:'Make ADHD Yours'})).toBeVisible()
  await hit(p, 'Wellness & Nourish')
  await toggle(p, 'Nourish')
  await hit(p, 'View Today')
  await expect(p.locator('.pins8')).not.toContainText('Nourish')
  await open(p, 'Restore Nourish')
  await toggle(p, 'Nourish')
  await hit(p, 'View Today')
  await expect(p.locator('.pins8')).toContainText('Nourish')
  await open(p, 'Make ADHD Yours')
  await hit(p, 'Today Dashboard')
  for (const field of await dialog.getByRole('switch').all())
    if (await field.isChecked()) await field.click()
  await hit(p, 'View Today')
  await expect(p.locator('.pins8,.shortcuts,[data-guide=timeline],[data-guide=quick]')).toHaveCount(
    0,
  )
  await expect(p.getByRole('button', { name: 'Add task', exact: true })).toBeVisible()
  await open(p, 'Make ADHD Yours')
  await expect(dialog).toBeVisible()
})

for (const theme of ['Light', 'Dark'])
  test('accessible controls in Nourish and Today settings ' + theme, async ({ page: p }) => {
    await p.goto('/')
    await hit(p, 'Settings')
    await hit(p, theme)
    for (const name of ['Nourish', 'Quick Add Food', 'Make ADHD Yours', 'Today Dashboard']) {
      if (name === 'Make ADHD Yours') {
        await back(p)
        await back(p)
      }
      await hit(p, name)
      await expect(p.locator('dialog')).toBeVisible()
      const results = await new AxeBuilder({ page: p })
        .include('dialog[open]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      expect
        .soft(
          results.violations.map((v) => [v.id, v.nodes[0].failureSummary, v.nodes[0].target]),
          name,
        )
        .toEqual([])
    }
  })
