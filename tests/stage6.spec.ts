import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { dinnerData } from '../src/ui/practiceData'
import { readBackup, serializeBackup } from '../src/core/storage'
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
test.beforeEach(async ({ page: p }) => {
  await p.clock.setFixedTime(new Date('2026-12-24T08:00:00'))
  await p.goto('/')
})
async function exportData(p: Page) {
  await click(p, 'Settings')
  const download = p.waitForEvent('download')
  await click(p, 'Export backup')
  return readBackup(readFileSync(await (await download).path(), 'utf8'))
}
test('Dinner lesson pauses, resumes, goes back and never adds real data', async ({ page: p }) => {
  const before = await exportData(p)
  await click(p, 'Show Me Around')
  await click(p, 'Try the connected walkthrough')
  await p.locator('.tourRing').click()
  await p.getByRole('switch', { name: 'I need supplies or materials' }).click()
  await p.getByLabel('Missing item').fill('Pasta sauce')
  await expect(p.getByRole('button', { name: 'Add to Shopping List' })).toBeEnabled()
  await click(p, 'Return to tour')
  const next = () => p.locator('.coachActions .primary').click()
  await next()
  await click(p, 'Back')
  await next()
  await click(p, 'Pause tour')
  await p.reload()
  await click(p, 'Show Me Around')
  await p.getByRole('button', { name: /Continue My Tour/ }).click()
  for (const key of ['supply', 'whatif', 'checkReady', 'resumeDinner']) {
    await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', key)
    await p.locator('.tourRing').click()
    if (key === 'supply') {
      await click(p, 'Add to Shopping List')
      await click(p, 'Save item')
      await expect(p.locator('dialog[data-practice]')).toContainText('Pasta sauce')
    }
    if (key === 'whatif') {
      await expect(p.getByLabel('Activity or outing')).toHaveValue('example')
      await expect(p.locator('.possibilities article')).toHaveCount(3)
      await p.locator('.possibilities button').first().click()
      await click(p, 'Apply schedule')
      await expect(p.getByRole('button', { name: 'Undo schedule' })).toBeVisible()
    }
    if (key === 'checkReady') {
      for (const name of ['Pasta sauce', 'Get out a pot'])
        await p.getByRole('switch', { name }).click()
      await click(p, 'Save checklist')
      await expect(p.locator('dialog[data-practice]')).toContainText('All set')
    }
    if (key === 'resumeDinner')
      await expect(p.locator('dialog[data-practice]')).toContainText('Boil the water')
    if (key === 'resumeDinner')
      await expect(p.locator('dialog[data-practice]')).toContainText('Make spaghetti')
    await click(p, 'Return to tour')
    await next()
  }
  await expect(p.getByText('One obstacle. Five tools. A clear path forward.')).toBeVisible()
  const { learn, tour6, ...after } = await exportData(p)
  expect(after).toEqual(before)
})
test('linked supplies, preview, undo, checklist, backup and safety', async ({ page: p }) => {
  await click(p, 'Settings')
  await p
    .locator('input[type=file]')
    .last()
    .setInputFiles({
      name: 'project.json',
      mimeType: 'application/json',
      buffer: Buffer.from(serializeBackup(dinnerData())),
    })
  await click(p, 'Replace my data')
  await click(p, 'Quick actions')
  await click(p, 'Help Me Get Unstuck')
  await p.getByLabel('Activity or project').selectOption('dinner')
  await p.getByRole('switch', { name: 'I need supplies or materials' }).click()
  await p.getByRole('switch', { name: 'I ran out of time' }).click()
  await p.getByLabel('Optional note').fill('Dinner')
  await click(p, 'Save obstacle')
  await click(p, 'Edit obstacle')
  await p.getByLabel('Missing item').fill('Pasta sauce')
  await click(p, 'Add to Shopping List')
  await click(p, 'Save item')
  await click(p, 'What-If Machine')
  await expect(p.locator('.possibilities article')).toHaveCount(3)
  await p.locator('.possibilities button').first().click()
  await click(p, 'Go back')
  await p.locator('.possibilities button').last().click()
  await click(p, 'Apply schedule')
  await click(p, 'Undo schedule')
  await click(p, 'Planner')
  await click(p, 'Mission Ready')
  await p.getByLabel('Choose an activity or project').selectOption('dinner')
  await p.getByRole('switch', { name: 'Pasta sauce' }).click()
  await click(p, '+ Project')
  await p.getByText('Save reusable template').click()
  await p.getByLabel('Template name').fill('Dinner')
  await click(p, 'Save template')
  await click(p, 'Save checklist')
  await expect(p.getByText('Checklist saved', { exact: true })).toBeVisible()
  await p.reload()
  const d = await exportData(p)
  expect(d.proactive?.blocks[0].reasons.length).toBe(2)
  expect(d.proactive?.templates.length).toBe(1)
  const part = d.proactive!.lists[0].steps[0]
  expect(part.done).toBe(true)
  expect(d.journey.outings[0].items).toHaveLength(1)
  expect(d.journey.outings[0].items![0].id).toBe(part.product)
  expect(d.journey.outings[0].series).toBeNull()
  await click(p, 'The Safety Net')
  await expect(p.getByRole('dialog')).toContainText('Last download requested')
  await p.getByLabel('In-app backup prompt').selectOption('7')
  await click(p, 'Close')
  const saved = await exportData(p)
  expect(saved.proactive?.frequency).toBe(7)
  await p
    .locator('input[type=file]')
    .last()
    .setInputFiles({
      name: 'restored.json',
      mimeType: 'application/json',
      buffer: Buffer.from(serializeBackup(saved)),
    })
  await click(p, 'Replace my data')
  await expect(p.locator('.welcome')).toBeVisible()
  await p.reload()
  const restored = await exportData(p)
  expect(restored.proactive).toEqual(saved.proactive)
  expect(restored.journey).toEqual(saved.journey)
})
test('offline searches and standalone Stage 6 chapter', async ({ page: p }) => {
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await p.reload()
  await click(p, 'Show Me Around')
  await p.locator('.learnLinks').getByRole('button', {name:"What's New"}).click()
  const search = p.getByRole('searchbox').last()
  for (const [term, tool] of [
    ['I need supplies.', 'Friction Detective'],
    ['What if I change my schedule?', 'What-If Machine'],
    ['What do I need to bring?', 'Mission Ready'],
    ["I can't find my shopping trip.", 'The Safety Net'],
  ]) {
    await search.fill(term)
    await expect(p.locator('.discovery h3').filter({ hasText: tool })).toBeVisible()
  }
  await p.locator('.discovery summary').first().click()
  await click(p, 'Start Tutorial')
  await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', 'safety')
})
