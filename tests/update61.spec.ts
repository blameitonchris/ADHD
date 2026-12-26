import { test, expect, chromium, type Page } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const hit = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
const menu = async (p: Page) => {
  await hit(p, 'Planner')
  await hit(p, 'Smart Errand Bundling')
}
const trip = async (p: Page) => {
  await menu(p)
  await p.getByRole('button', { name: /Shopping Trip/ }).click()
}
const lists = [
  ['Walmart', 'Dog food', 'Paper towels', 'Laundry detergent'],
  ['Big Y', 'Milk', 'Eggs', 'Bread', 'Vegetables'],
]
async function verify(p: Page, edited = false) {
  for (const [store, ...names] of lists) {
    const card = p.locator('.routeList article').filter({ hasText: store })
    await expect(card.getByRole('checkbox')).toHaveCount(names.length + 1)
    for (const name of names) {
      const item = card.getByRole('checkbox', {
        name: edited ? name.replace('Milk', 'Whole milk').replace('Dog food', 'Dry food') : name,
      })
      if (edited && ['Eggs', 'Paper towels'].includes(name)) await expect(item).toBeChecked()
      else await expect(item).not.toBeChecked()
    }
  }
}
test.use({ viewport: { width: 390, height: 844 } })
test('exact unscheduled shopping scenario with delayed commit, process restart, checks, edits and restore', async ({
  browser,
  baseURL,
}) => {
  const dir = mkdtempSync(join(tmpdir(), 'shopping-'))
  const launch = () =>
    chromium.launchPersistentContext(dir, {
      executablePath: '/usr/bin/chromium',
      viewport: { width: 375, height: 812 },
      hasTouch: true,
    })
  let ctx = await launch()
  try {
    let p = ctx.pages()[0]
    await p.goto(baseURL!)
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await menu(p)
    await hit(p, 'New shopping trip')
    await p.getByLabel('Outing name').fill('Shopping Trip')
    for (const [store, ...items] of lists) {
      await hit(p, 'Add destination')
      await p.getByLabel('Destination', { exact: true }).last().fill(store)
      for (const item of items) {
        await p.getByRole('button', { name: 'Add item', exact: true }).last().click()
        await p.getByLabel('Shopping item', { exact: true }).last().fill(item)
      }
    }

    await p.waitForTimeout(700)
    await p.evaluate(() => {
      const original = IDBTransaction.prototype.addEventListener
      IDBTransaction.prototype.addEventListener = function (
        type: string,
        listener: any,
        opt?: any,
      ) {
        original.call(
          this,
          type,
          type === 'complete'
            ? function (this: IDBTransaction, e: Event) {
                setTimeout(() => listener.call(this, e), 1300)
              }
            : listener,
          opt,
        )
      }
    })

    await p.locator('dialog form').evaluate((form: HTMLFormElement) => {
      for (let i = 0; i < 4; i++) form.requestSubmit()
    })
    await expect(p.getByRole('button', { name: 'Save outing' })).toBeDisabled()
    await expect(p.getByText('Shopping Trip saved', { exact: true })).toHaveCount(0)
    await expect(p.getByText('Shopping Trip saved', { exact: true })).toBeVisible()
    await expect(p.getByText('Saved successfully')).toBeVisible()
    console.log('4 submits, held until commit, confirmation visible')
    await verify(p)
    await hit(p, 'Close')
    await hit(p, 'Close')
    await hit(p, 'Close')
    await hit(p, 'Journal')
    await trip(p)
    await verify(p)
    await p.reload()
    await trip(p)
    await verify(p)
    await ctx.close()
    ctx = await launch()
    p = ctx.pages()[0]
    await p.goto(baseURL!)
    await trip(p)
    await verify(p)

    console.log('7 of 7 under correct stops after navigation, reload, and browser restart')
    for (const name of ['Paper towels', 'Eggs']) await p.getByRole('checkbox', { name }).click()
    await hit(p, 'Edit shopping lists')
    await p.getByLabel('Shopping item').nth(0).fill('Dry food')
    await p.getByLabel('Shopping item').nth(3).fill('Whole milk')
    await p.getByLabel('Quantity').first().fill('2 bags')
    await hit(p, 'Save outing')
    await expect(p.getByText('Shopping Trip saved', { exact: true })).toBeVisible()
    await p.reload()
    await trip(p)
    await verify(p, true)
    await ctx.setOffline(true)
    await p.reload()
    await trip(p)
    await verify(p, true)
    await expect(p.getByText('Dry food · 2 bags')).toBeVisible()
    console.log('both checks, both edits, quantity and other items intact online and offline')
    await p.reload()
    await hit(p, 'Settings')
    const dl = p.waitForEvent('download')
    await hit(p, 'Export backup')
    const file = await (await dl).path()
    const read = async (path: string) =>
      JSON.parse((await import('node:fs')).readFileSync(path, 'utf8'))
    const data = await read(file)
    expect(data.journey.outings).toHaveLength(1)
    expect(data.journey.outings[0].series).toBeNull()
    const q = await browser.newPage()
    await q.goto(baseURL!)
    await hit(q, 'Settings')
    await q.getByLabel('Import backup').setInputFiles(file)
    await hit(q, 'Replace my data')
    await trip(q)
    await verify(q, true)
    await expect(q.getByText('Dry food · 2 bags')).toBeVisible()
    await q.reload()
    await hit(q, 'Settings')
    const dl2 = q.waitForEvent('download')
    await hit(q, 'Export backup')
    const copy = await read(await (await dl2).path())
    expect(copy.journey).toEqual(data.journey)
    console.log('one unscheduled outing, restored journey exactly matches export')
    await q.close()
  } finally {
    await ctx.close()
  }
})
async function setup(p: Page) {
  await p.goto('/')
  await menu(p)
  await hit(p, 'New shopping trip')
  await p.getByLabel('Outing name').fill('Shopping Trip')
  await hit(p, 'Add destination')
  await p.getByLabel('Destination', { exact: true }).fill('Walmart')
  await hit(p, 'Add item')
  await p.getByLabel('Shopping item').fill('Dog food')
}
test('same trip edits in two tabs keep committed version and offer export', async ({
  page: p,
  context,
}) => {
  await setup(p)
  await hit(p, 'Save outing')
  await hit(p, 'Edit shopping lists')
  const q = await context.newPage()
  await q.goto('/')
  await trip(q)
  await hit(q, 'Edit shopping lists')
  await p.getByLabel('Shopping item').fill('Dry food')
  await hit(p, 'Save outing')
  await expect(p.getByRole('checkbox', { name: 'Dry food' })).toBeVisible()
  await q.getByLabel('Shopping item').fill('Second edit')
  await q.waitForTimeout(700)
  await expect(q.getByRole('alert')).toContainText('Another tab')
  await hit(q, 'Save outing')
  await expect(q.getByRole('button', { name: 'Export this copy' })).toBeVisible()
  await expect(q.getByText('Saved successfully')).toHaveCount(0)
  await p.reload()
  await trip(p)
  await expect(p.getByRole('checkbox', { name: 'Dry food' })).toBeVisible()
})
test('browser exit with unfinished trip recovers last committed draft', async ({ baseURL }) => {
  const dir = mkdtempSync(join(tmpdir(), 'draft61-'))
  const launch = () =>
    chromium.launchPersistentContext(dir, { executablePath: '/usr/bin/chromium', baseURL })
  let ctx = await launch()
  try {
    let p = ctx.pages()[0]
    await setup(p)
    await p.waitForTimeout(900)
    await ctx.close()
    ctx = await launch()
    p = ctx.pages()[0]
    await p.goto('/')
    await menu(p)
    await hit(p, 'Resume shopping trip')
    await hit(p, 'Resume Draft')
    await expect(p.getByLabel('Shopping item')).toHaveValue('Dog food')
    await expect(p.getByLabel('Destination', { exact: true })).toHaveValue('Walmart')
  } finally {
    await ctx.close()
  }
})
test('two tabs restoring one missed reminder converge without a second notification', async ({
  page: p,
  context,
}) => {
  const q = await context.newPage()
  for (const tab of [p, q]) await tab.clock.setFixedTime(new Date('2026-12-22T10:05:00'))
  await p.goto('/')
  await hit(p, 'Add task')
  await p.getByLabel('Activity name').fill('Appointment')
  await p.getByLabel('Start time').fill('10:20')
  await p.getByRole('combobox', { name: 'Reminder', exact: true }).selectOption('5')
  await hit(p, 'Add to plan')
  await expect(p.locator('.rowInfo').filter({ hasText: 'Appointment' })).toHaveCount(1)
  await q.goto('/')
  await expect(q.locator('.rowInfo').filter({ hasText: 'Appointment' })).toHaveCount(1)
  for (const tab of [p, q]) {
    await tab.clock.setFixedTime(new Date('2026-12-22T10:35:00'))
    await tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await tab.waitForTimeout(500)
    await expect(tab.getByRole('alert')).toHaveCount(0)
    await hit(tab, 'Reminders')
    await expect(tab.getByRole('dialog').getByText(/Appointment/)).toHaveCount(1)
  }
  await q.reload()
  await hit(q, 'Reminders')
  await expect(q.getByRole('dialog').getByText(/Appointment/)).toHaveCount(1)
})
