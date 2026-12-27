import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { readBackup } from '../src/core/storage'
const hit = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' })
test('offline grocery capture, review, shared checkmarks, backup and restore', async ({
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
  await hit(p, 'Settings')
  await hit(p, 'Open Talk It Out')
  await p
    .getByLabel('Your thoughts')
    .fill('I need dog food and paper towels from Walmart, and milk and eggs from Big Y.')
  await hit(p, 'Organize My Thoughts')
  await expect(p.getByLabel('Store', { exact: true })).toHaveCount(4)
  await p.getByLabel('Quantity', { exact: true }).nth(2).fill('2 gallons')
  await p.getByLabel('New trip name for all unassigned items').fill('Weekend')
  await p.getByRole('switch', { name: /Keep original/ }).click()
  await hit(p, 'Confirm and save plan (4)')
  await expect(p.locator('dialog')).toHaveCount(0)
  await p.reload()
  await hit(p, 'Settings')
  await hit(p, 'Voice command guide')
  await hit(p, 'Review shopping list')
  await expect(p.locator('dialog')).toContainText('2 gallons milk')
  await p.getByRole('combobox', { name: 'Action', exact: true }).selectOption('check')
  await p.getByRole('combobox', { name: 'Trip', exact: true }).selectOption({ index: 1 })
  await p.getByLabel('Original item').selectOption({ index: 3 })
  await hit(p, 'Confirm · Mark item purchased')
  await expect(p.getByRole('dialog', { name: 'Weekend' })).toBeVisible()
  await p.reload()
  await hit(p, 'Settings')
  const wait = p.waitForEvent('download')
  await hit(p, 'Export backup')
  const buffer = readFileSync(await (await wait).path())
  const d = readBackup(buffer.toString())
  expect(d.journey.outings[0].items![2]).toMatchObject({
    done: true,
    name: 'milk',
    quantity: '2 gallons',
  })
  expect(d.thoughts[0].text).toContain('dog food')
  await p
    .locator('input[type=file]')
    .last()
    .setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer })
  await hit(p, 'Replace my data')
  await hit(p, 'Planner')
  await hit(p, 'Smart Errand Bundling')
  await p.locator('[data-guide=reopen]').first().click()
  await expect(p.locator('[data-guide^=check-] input:checked')).toHaveCount(1)
  expect(outside).toEqual([])
})
test('newest stage, six usable cards, status and command search at 320px', async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 600 })
  await p.goto('/')
  await hit(p, 'Settings')
  await hit(p, 'Dark')
  await p.getByRole('switch', { name: 'Larger text' }).click()
  await hit(p, "What's New")
  const search = p.getByRole('searchbox')
  for (const phrase of [
    'Connect Alexa',
    'Use Siri with my shopping list',
    'Tell my phone to add milk',
    'Read my grocery list aloud',
    'Mark groceries purchased by voice',
    'Remove an item by voice',
    'Move groceries to another store',
    'Create a shopping trip by voice',
    'Connect my shopping lists',
    "Why didn't my Alexa item appear?",
    'How do I organize my grocery list?',
  ]) {
    await search.fill(phrase)
    await expect(p.locator('[aria-labelledby=stage-9] article').first()).toBeVisible()
  }
  await search.fill('')
  for (const [i, title] of [
    'Voice Assistants & Connections',
    'Talk It Out',
    'Voice-Powered Errands',
    'Siri Shopping Assistant',
    'Alexa Shopping Assistant',
    'Connected Shopping',
  ].entries()) {
    if (i) {
      await p.reload()
      await hit(p, 'Settings')
      await hit(p, "What's New")
    }
    await p
      .locator('[aria-labelledby=stage-9] article')
      .nth(i)
      .getByRole('button', { name: 'Try it' })
      .click()
    const dialog = p.getByRole('dialog', { name: title, exact: true })
    await expect(dialog).toBeVisible()
    expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
    if (i === 5) await expect(dialog).toContainText('Not connected')
  }
})
test('Brain Dump hands off editable text, and cancel keeps the original draft', async ({
  page: p,
}) => {
  await p.goto('/')
  const text = 'Add two gallons of milk to Big Y.'
  await hit(p, 'Journal')
  await hit(p, 'Brain Dump')
  await hit(p, 'Capture thought')
  await p.getByLabel('Your thoughts').fill(text)
  await hit(p, 'Review text in Talk It Out')
  await expect(p.getByLabel('Your thoughts')).toHaveValue(text)
  await hit(p, 'Organize My Thoughts')
  await expect(p.getByLabel('Quantity', { exact: true })).toHaveValue('two gallons')
  await hit(p, 'Discard suggestions and edit text')
  await hit(p, 'Save draft')
  await p.reload()
  await hit(p, 'Journal')
  await hit(p, 'Brain Dump')
  await hit(p, 'Capture thought')
  await hit(p, 'Resume Draft')
  await expect(p.getByLabel('Your thoughts')).toHaveValue(text)
})
