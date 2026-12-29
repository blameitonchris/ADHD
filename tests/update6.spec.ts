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
test('two store checklist persists across process restart, offline edits and a new profile backup restore', async ({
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
    await p.getByLabel('Quantity').first().fill('2 bags')
    await hit(p, 'Save outing')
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
    await ctx.setOffline(true)
    await p.reload()
    await trip(p)
    await verify(p)
    await hit(p, 'Edit shopping lists')
    await p.getByLabel('Shopping item').nth(0).fill('Dry food')
    await p.getByLabel('Shopping item').nth(3).fill('Whole milk')
    await hit(p, 'Save outing')
    const label=p.locator('.shoppingCheck').filter({hasText:'Paper towels'})
    await label.locator('span').click()
    await expect(label.locator('span')).toHaveCSS('text-decoration-line','line-through')
    await expect(p.getByRole('progressbar',{name:'Items collected'})).toHaveAttribute('value','1')
    await label.locator('input').press('Space')
    await expect(label.locator('input')).not.toBeChecked()
    for (const name of ['Eggs', 'Paper towels']) await p.getByRole('checkbox', { name }).click()
    await expect(p.getByText('Saved successfully').last()).toBeVisible()
    await p.reload()
    await trip(p)
    await verify(p, true)
    await p.reload()
    await hit(p, 'Settings')
    const dl = p.waitForEvent('download')
    await hit(p, 'Export backup')
    const file = await (await dl).path()
    const q = await browser.newPage()
    await q.goto(baseURL!)
    await hit(q, 'Settings')
    await q.getByLabel('Import backup').setInputFiles(file)
    await hit(q, 'Replace my data')
    await trip(q)
    await verify(q, true)
    await expect(q.getByText('Dry food · 2 bags')).toBeVisible()
    await q.close()
  } finally {
    await ctx.close()
  }
})
test('interrupted trip, duplicate names, cancellation, discard, empty list and removal', async ({
  page: p,
}) => {
  await p.goto('/')
  await menu(p)
  await hit(p, 'New shopping trip')
  await p.getByLabel('Outing name').fill('Shopping Trip')
  await hit(p, 'Add destination')
  await p.getByLabel('Destination', { exact: true }).fill('Market')
  for (let i = 0; i < 2; i++) {
    await hit(p, 'Add item')
    await p.getByLabel('Shopping item').last().fill('Pear')
  }
  await p.waitForTimeout(700)
  await p.reload()
  await menu(p)
  await hit(p, 'Resume shopping trip')
  await hit(p, 'Review Draft')
  await hit(p, 'Resume Draft')
  await hit(p, 'Save outing')
  await expect(p.getByRole('checkbox', { name: 'Pear' })).toHaveCount(2)
  await hit(p, 'Edit shopping lists')
  await p.getByText('Remove item').first().click()
  await hit(p, 'Save outing')
  await expect(p.getByRole('checkbox', { name: 'Pear' })).toHaveCount(1)
  await hit(p, 'Close')
  await hit(p, 'New shopping trip')
  await p.getByLabel('Outing name').fill('Other')
  await hit(p, 'Close')
  await hit(p, 'Resume shopping trip')
  await hit(p, 'Discard Draft')
  await hit(p, 'Discard draft')
  await p.getByLabel('Outing name').fill('Other trip')
  await hit(p, 'Add destination')
  await p.getByLabel('Destination', { exact: true }).fill('Market')
  await hit(p, 'Save outing')
  await hit(p, 'Close')
  await expect(p.getByRole('button', { name: /Shopping Trip Saved|Other trip Saved/ })).toHaveCount(
    2,
  )
})
test('synchronous quota error keeps trip and allows retry once', async ({ page: p }) => {
  await p.goto('/')
  await menu(p)
  await hit(p, 'New shopping trip')
  await p.getByLabel('Outing name').fill('Shopping Trip')
  await hit(p, 'Add destination')
  await p.getByLabel('Destination', { exact: true }).fill('Market')
  await p.waitForTimeout(700)
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = put
      throw new DOMException('Full', 'QuotaExceededError')
    }
  })
  await hit(p, 'Save outing')
  await expect(p.getByRole('alert')).toContainText('Unable to save')
  await expect(p.locator('input[value="Market"]')).toHaveCount(1)
  await expect(p.getByText('Saved successfully')).toHaveCount(0)
  await hit(p, 'Retry')
  await expect(p.getByRole('button', { name: 'Start outing' })).toBeVisible()
  await p.reload()
  await trip(p)
  await expect(p.locator('.routeList')).toContainText('Market')
})

test('directory searches by purpose and opens all 20 tools offline', async ({ page: p }) => {
  await p.goto('/')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  const targets = [
    'Friction Detective',
    'What-If Machine',
    'Mission Ready',
    'The Safety Net',
    'Adventure Map',
    'Smart Errand Bundling',
    'Little Wins Vault',
    'My Personal Operating Manual',
    'Your Life in Chapters',
    'Auto',
    'Life Compass',
    'Future Me',
    'Habit Laboratory',
    'Routine Builder',
    'Connection Keeper',
    'Help Me Decide',
    'Memory Bridge',
    'My Personal Playbook',
    'Simplify My Day',
    'I Have a Few Minutes',
  ]
  for (const [i, target] of targets.entries()) {
    await hit(p, "What's New")
    await expect(p.locator('.discovery')).toHaveCount(43)
    if (!i) {
      const stages = ['Stage 10', 'Stage 9', 'Stage 8', 'Stage 7', 'Stage 6', 'Stage 5', 'Stage 4', 'Stage 3']
      await expect(p.locator('.stageGroup > h3 span')).toHaveText(stages)
      await expect(p.locator('.discoveryFilters select').first().locator('option')).toHaveText(['All', ...stages])
      await hit(p, 'See Stage 10')
      await expect(p.locator('.stageGroup > h3 span')).toHaveText(['Stage 10'])
      await hit(p, 'Clear filters')
      await expect(p.locator('.discovery')).toHaveCount(43)
      const search = p.getByRole('searchbox')
      await search.fill('I need to go shopping')
      await expect(p.locator('.discovery')).toContainText('Smart Errand Bundling')
      await search.fill('')
      await p.getByRole('combobox', { name: 'Stage', exact: true }).selectOption('4')
      await expect(p.locator('.discovery')).toHaveCount(5)
      await p.getByRole('combobox', { name: 'Stage', exact: true }).selectOption('')
    }
    await p.locator('.stageGroup:not([aria-labelledby="stage-10"]):not([aria-labelledby="stage-9"]):not([aria-labelledby="stage-7"]):not([aria-labelledby="stage-8"]) .discovery').nth(i).getByRole('button').click()
    if (target === 'Auto') {
      await expect(p.getByRole('button', { name: 'Auto', exact: true })).toBeVisible()
      await p.reload()
    } else {
      await expect(p.getByRole('dialog', { name: target, exact: true })).toBeVisible()
      await p.reload()
    }
  }
})
test('mobile tour focuses steps, skips, replays and remembers completion', async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 680 })
  await p.goto('/')
  await hit(p, 'Maybe Later')
  await p.reload()
  await hit(p, 'Settings')
  await hit(p, 'Replay Tour')
  await hit(p, 'Next')
  await hit(p, 'Back')
  await hit(p, 'Skip Tour')
  await p.reload()
  await expect(p.locator('h1')).toBeVisible()
  await expect(p.locator('.invitation')).toHaveCount(0)
  await hit(p, 'Settings')
  await p.getByRole('switch', { name: 'Larger text' }).click()
  await hit(p, 'Replay Tour')
  for (let i = 1; i <= 8; i++) {
    await expect(p.locator('.tour h3')).toBeFocused()
    await expect(p.locator('.tour')).toContainText('Step ' + i + ' of 8')
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    await p
      .locator('.tour')
      .getByRole('button', { name: i === 8 ? 'Finish' : 'Next', exact: true })
      .click()
  }
  await p.reload()
  await hit(p, 'Settings')
  const dl = p.waitForEvent('download')
  await hit(p, 'Export backup')
  const data = JSON.parse((await import('node:fs')).readFileSync(await (await dl).path(), 'utf8'))
  expect(data.tour6).toBe('finished')
  expect(data.series).toHaveLength(7)
  expect(data.journey.outings).toEqual([])
  await hit(p, "What's New")
  await expect(p.locator('.discovery')).toHaveCount(43)
})
test('blocked database reports unavailable without creating a replacement', async ({ page: p }) => {
  await p.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('Denied', 'SecurityError')
    }
  })
  await p.goto('/')
  await expect(p.getByRole('alert')).toContainText('No data was replaced')
})
test('aborted write allows retry without duplicate task', async ({ page: p }) => {
  await p.goto('/')
  await hit(p, 'Add task')
  await p.getByLabel('Activity name').fill('Interrupt')
  await p.waitForTimeout(650)
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args: Parameters<typeof put>) {
      const req = put.apply(this, args)
      IDBObjectStore.prototype.put = put
      this.transaction.abort()
      return req
    }
  })
  await hit(p, 'Add to plan')
  await expect(p.getByRole('alert')).toContainText('Storage failed')
  await hit(p, 'Retry')
  await expect(p.locator('.rowInfo').filter({ hasText: 'Interrupt' })).toHaveCount(1)
  await p.reload()
  await expect(p.locator('.rowInfo').filter({ hasText: 'Interrupt' })).toHaveCount(1)
})
test('task and journal draft recovery and duplicate submission guard', async ({ page: p }) => {
  await p.goto('/')
  for (const journal of [false, true]) {
    const open = async () => {
      if (journal) await hit(p, 'Journal')
      await hit(p, journal ? 'New entry' : 'Add task')
    }
    await open()
    const field = journal ? p.locator('dialog textarea') : p.getByLabel('Activity name')
    await field.fill('Unfinished example')
    await p.waitForTimeout(750)
    await p.reload()
    await open()
    await hit(p, 'Resume Draft')
    await expect(field).toHaveValue('Unfinished example')
    await p.locator('dialog form').evaluate((f: HTMLFormElement) => {
      f.requestSubmit()
      f.requestSubmit()
    })
    await expect(p.getByRole('dialog')).toHaveCount(0)
    await p.reload()
    if (journal) await hit(p, 'Journal')
    await expect(
      p.locator(journal ? '.journalRow' : '.rowInfo').filter({ hasText: 'Unfinished example' }),
    ).toHaveCount(1)
  }
})

test('closed connection reopens on retry, newer trip changes block stale drafts, confirmed deletion keeps errands', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const original = IDBDatabase.prototype.transaction
    IDBDatabase.prototype.transaction = function (...args: Parameters<typeof original>) {
      if (document.body?.dataset.closeOnce) {
        delete document.body.dataset.closeOnce
        this.close()
      }
      return original.apply(this, args)
    }
  })
  await p.goto('/')
  await menu(p)
  await hit(p, 'New shopping trip')
  await p.getByLabel('Outing name').fill('Shopping Trip')
  await hit(p, 'Add destination')
  await p.getByLabel('Destination', { exact: true }).fill('Shop')
  await hit(p, 'Add item')
  await p.getByLabel('Shopping item').fill('Apples')
  await p.waitForTimeout(800)
  await p.evaluate(() => {
    document.body.dataset.closeOnce = 'yes'
  })
  await hit(p, 'Save outing')
  await expect(p.getByRole('alert')).toContainText('Storage failed')
  await hit(p, 'Retry')
  await hit(p, 'Edit shopping lists')
  await p.getByLabel('Shopping item').fill('Oranges')
  await hit(p, 'Close')
  await p.getByRole('button', { name: /Shopping Trip Saved/ }).click()
  await p.getByRole('checkbox', { name: 'Apples' }).click()
  await hit(p, 'Edit shopping lists')
  await expect(p.getByText(/cannot be safely resumed/)).toBeVisible()
  await expect(p.getByText('Resume Draft')).toHaveCount(0)
  await hit(p, 'Discard Draft')
  await hit(p, 'Discard draft')
  await expect(p.getByLabel('Shopping item')).toHaveValue('Apples')
  await hit(p, 'Close')
  await p.getByRole('button', { name: /Shopping Trip Saved/ }).click()
  await hit(p, 'Delete outing')
  await p
    .getByRole('dialog', { name: 'Delete this outing?' })
    .getByRole('button', { name: 'Delete outing' })
    .click()
  await expect(p.getByText('No outings yet.', { exact: false })).toBeVisible()
  await expect(p.getByText('Edit errand')).toBeVisible()
})
test('slow IndexedDB completion holds editor open until commit acknowledgement', async ({
  page: p,
}) => {
  await p.goto('/')
  await menu(p)
  await hit(p, 'New shopping trip')
  await p.getByLabel('Outing name').fill('Shopping Trip')
  await hit(p, 'Add destination')
  await p.getByLabel('Destination', { exact: true }).fill('Market')
  await p.waitForTimeout(700)
  await p.evaluate(() => {
    const original = IDBTransaction.prototype.addEventListener
    IDBTransaction.prototype.addEventListener = function (type: string, listener: any, opt?: any) {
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
  await hit(p, 'Save outing')
  await expect(p.getByRole('status').filter({ hasText: 'Saving…' })).toBeVisible()
  await expect(p.getByRole('button', { name: 'Save outing' })).toBeDisabled()
  await expect(p.getByText('Saved successfully')).toHaveCount(0)
  await expect(p.getByRole('button', { name: 'Start outing' })).toBeVisible()
  await expect(p.getByText('Saved successfully')).toBeVisible()
})

test('draft failure leaves text editable and retries with the final record', async ({
  page: p,
}) => {
  await p.goto('/')
  await hit(p, 'Journal')
  await hit(p, 'New entry')
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = put
      throw new DOMException('Full', 'QuotaExceededError')
    }
  })
  const field = p.getByLabel('Your thoughts')
  await field.fill('Interrupted note')
  await expect(p.getByRole('alert')).toContainText('Unable to save draft')
  await expect(field).toHaveValue('Interrupted note')
  await expect(p.getByText('Export unfinished copy')).toBeVisible()
  await field.fill('Recovered note')
  await hit(p, 'Save note')
  await expect(p.getByText('Recovered note')).toBeVisible()
  await p.reload()
  await hit(p, 'Journal')
  await expect(p.getByText('Recovered note')).toBeVisible()
})

test('resume Brain Dump, project and errand drafts from a restored backup', async ({
  page: p,
  browser,
  baseURL,
}) => {
  await p.goto('/')
  const forms = [
    {
      open: async (q: Page) => {
        await hit(q, 'Quick actions')
        await hit(q, 'Brain Dump')
      },
      label: 'Your thoughts',
    },
    {
      open: async (q: Page) => {
        await hit(q, 'Planner')
        await hit(q, 'Projects')
        await hit(q, 'New project')
      },
      label: 'Project title',
    },
    {
      open: async (q: Page) => {
        await menu(q)
        await hit(q, 'New errand')
      },
      label: 'Errand name',
    },
  ]
  for (const f of forms) {
    await f.open(p)
    await p.getByLabel(f.label).fill('Unfinished ' + f.label)
    await hit(p, 'Close')
    await p.waitForTimeout(450)
    await p.reload()
  }
  await hit(p, 'Settings')
  const dl = p.waitForEvent('download')
  await hit(p, 'Export compressed backup')
  const file = await (await dl).path()
  const q = await browser.newPage()
  await q.goto(baseURL!)
  await hit(q, 'Settings')
  await q.getByLabel('Import backup').setInputFiles(file)
  await expect(q.getByRole('dialog')).toContainText('3 drafts')
  await hit(q, 'Replace my data')
  for (const f of forms) {
    await f.open(q)
    await hit(q, 'Resume Draft')
    await expect(q.getByLabel(f.label)).toHaveValue('Unfinished ' + f.label)
    await hit(q, 'Close')
    await q.waitForTimeout(400)
    await q.reload()
  }
  await q.close()
})

test('unrecognized snapshot stops startup without replacing the stored revision', async ({
  page: p,
}) => {
  await p.goto('/')
  await p.locator('h1').waitFor()
  const fixture = await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('all-days-have-direction')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const tx = db.transaction('local', 'readwrite')
    const store = tx.objectStore('local')
    const req = store.get('snapshot')
    req.onsuccess = () => {
      req.result.data.version = 999
      store.put(req.result, 'snapshot')
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    db.close()
    return req.result
  })
  await p.reload()
  await expect(p.getByRole('alert')).toContainText('No data was replaced')
  const stored = await p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('all-days-have-direction')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const snapshot = db.transaction('local').objectStore('local').get('snapshot')
          snapshot.onsuccess = () => {
            resolve(snapshot.result)
            db.close()
          }
          snapshot.onerror = () => reject(snapshot.error)
        }
      }),
  )
  expect(stored).toEqual(fixture)
})
