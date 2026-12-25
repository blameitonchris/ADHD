import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
test.use({ timezoneId: 'UTC', viewport: { width: 390, height: 844 } })
test.beforeEach(async ({ page: p }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:05:00Z'))
  await p.goto('/')
  await expect(p.locator('h1')).toContainText('Good morning')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
})
test('strategies, editing and reflections survive offline reload and backup', async ({
  page: p,
}) => {
  await click(p, 'Journal')
  await click(p, 'My Personal Playbook')
  await click(p, 'Add strategy')
  await p.getByLabel('Strategy name').fill('Short start')
  await click(p, 'Save strategy')
  await click(p, 'Edit')
  await p.getByLabel('Description').fill('One step')
  await click(p, 'Save strategy')
  await click(p, 'Try This Strategy')
  await p.getByRole('switch', { name: 'I tried this strategy' }).click()
  await p.getByLabel('Reflection', { exact: true }).fill('Worked today')
  await click(p, 'Save reflection')
  await click(p, 'Close')
  await click(p, 'Settings')
  const downloading = p.waitForEvent('download')
  await click(p, 'Export backup')
  const file = await (await downloading).path()
  await p.getByLabel('Import backup').setInputFiles(file)
  await click(p, 'Replace my data')
  await p.reload()
  await click(p, 'Journal')
  await click(p, 'My Personal Playbook')
  await expect(p.getByRole('dialog')).toContainText('One step')
  await p.getByText('Reflections (1)').click()
  await expect(p.getByText(/Worked today/)).toBeVisible()
  await click(p, 'Archive')
  await p.getByRole('switch', { name: 'Show archived' }).click()
  await click(p, 'Restore')
})
test('guided choices and waiting timer work offline', async ({ page: p }) => {
  await click(p, 'Help Me Decide')
  await expect(p.getByRole('dialog')).not.toContainText('Workout')
  await expect(p.getByRole('dialog').getByRole('article')).toHaveCount(3)
  await click(p, 'Another suggestion')
  const issues = (await new AxeBuilder({ page: p }).include('dialog').analyze()).violations
  expect(issues.map((i) => i.id)).toEqual([])
  await click(p, 'Not now')
  await click(p, 'Quick actions')
  await click(p, 'I Have a Few Minutes')
  await p.getByRole('dialog').getByRole('button', { name: '5 min', exact: true }).click()
  await expect(p.getByRole('dialog')).toContainText('No saved tasks')
  await p.getByLabel('Custom minutes').fill('30')
  await p.getByRole('dialog').getByRole('button', { name: 'Start focus', exact: true }).click()
  await click(p, 'Finish')
  await click(p, 'Save progress')
  await click(p, 'Journal')
  await expect(p.locator('.journal')).toContainText('Completed')
})
test('review, cancel, approve and undo a lighter day', async ({ page: p }) => {
  const open = async () => {
    await click(p, 'Quick actions')
    await click(p, 'Simplify My Day')
  }
  await open()
  await click(p, 'Cancel')
  await open()
  await p.getByRole('switch', { name: 'Keep today' }).first().click()
  await click(p, 'Review changes')
  await click(p, 'Apply changes')
  await click(p, 'Undo changes')
  await open()
  await expect(p.getByRole('dialog')).toContainText('Practice French')
  await p.setViewportSize({ width: 320, height: 640 })
  expect(await p.locator('.sheet').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
})
test('project handoff shows real milestones and next time notes after reload', async ({
  page: p,
}) => {
  await click(p, 'Planner')
  await click(p, 'Projects')
  await click(p, 'New project')
  await p.getByLabel('Project title').fill('Language')
  await click(p, 'Add milestone')
  await p.getByLabel('Milestone 1').fill('First lesson')
  await click(p, 'Save project')
  await p.getByRole('checkbox', { name: 'First lesson' }).check()
  await click(p, 'Pick Up Where You Left Off')
  await click(p, 'Resume Project')
  await click(p, 'Finish')
  await p.getByLabel(/Next Time/).fill('Repeat lesson two')
  await click(p, 'Save progress')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await p.reload()
  await click(p, 'Planner')
  await click(p, 'Projects')
  await p.locator('.project').click()
  await click(p, 'Pick Up Where You Left Off')
  await expect(p.getByRole('dialog')).toContainText('✓ First lesson')
  await expect(p.getByRole('dialog')).toContainText('Repeat lesson two')
  await click(p, 'Pin note & media')
  await expect(p.getByRole('button', { name: 'Unpin' })).toBeVisible()
})
test('optional tools stay disabled offline and empty plans never invent work', async ({
  page: p,
}) => {
  await click(p, 'Sample day')
  await p.getByRole('switch', { name: 'Include sample activities' }).click()
  await click(p, 'Continue without samples')
  await click(p, 'Help Me Decide')
  await expect(p.getByRole('dialog')).toContainText('No saved tasks')
  await click(p, 'Not now')
  await click(p, 'Settings')
  await p.getByRole('switch', { name: 'Help Me Decide' }).click()
  await p.locator('.saving').waitFor({ state: 'hidden' })
  await p.reload()
  await click(p, 'Quick actions')
  await expect(p.getByRole('button', { name: 'Help Me Decide' })).toHaveCount(0)
})

test('pre-stage 3 IndexedDB data receives safe defaults and persists on first edit', async ({
  page: p,
}) => {
  // The fixture runs in Playwright's isolated browser profile.
  await p.locator('.saving').waitFor({ state: 'hidden' })
  const prior = await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('all-days-have-direction')
      request.onsuccess = () => resolve(request.result)
    })
    const tx = db.transaction('local', 'readwrite')
    const store = tx.objectStore('local')
    const req = store.get('snapshot')
    req.onsuccess = () => {
      const snapshot = req.result
      delete snapshot.data.companion
      snapshot.data.entries = [
        {
          id: 'legacy',
          text: 'Old context',
          title: null,
          group: null,
          at: 1000,
          media: [{ kind: 'audio', data: 'data:audio/webm;base64,AAAA' }],
        },
      ]
      store.put(snapshot, 'snapshot')
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
    return req.result.data
  })
  await p.reload()
  await click(p, 'Settings')
  await p
    .getByRole('switch', { name: 'Waiting Mode' })
    .or(p.getByRole('switch', { name: 'I Have a Few Minutes' }))
    .click()
  await p.locator('.saving').waitFor({ state: 'hidden' })
  await p.reload()
  await click(p, 'Settings')
  const download = p.waitForEvent('download')
  await click(p, 'Export backup')
  const { readFileSync } = await import('node:fs')
  const backup = JSON.parse(readFileSync(await (await download).path(), 'utf8'))
  expect(backup.companion.disabled).toContain('waiting')
  expect(backup.entries).toEqual(prior.entries)
  expect(backup.series).toEqual(prior.series)
})
