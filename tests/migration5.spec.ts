import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
test('Stage 4 browser library preserves dark mode, personal records and media across first Stage 5 edit', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('h1').waitFor()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.context().setOffline(true)
  const prior = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open('all-days-have-direction')
      req.onsuccess = () => resolve(req.result)
    })
    const tx = db.transaction('local', 'readwrite')
    const store = tx.objectStore('local'),
      req = store.get('snapshot')
    req.onsuccess = () => {
      const record = req.result
      delete record.data.journey
      record.data.prefs.theme = 'Dark'
      record.data.life.letters = [
        {
          id: 'old',
          name: 'Legacy letter',
          created: 1000,
          day: '2031-05-01',
          text: 'Private text',
          area: null,
          project: null,
          milestone: null,
          early: false,
          opened: null,
          archived: false,
          notify: false,
          media: [{ kind: 'audio', data: 'data:audio/webm;base64,AAAA' }],
        },
      ]
      store.put(record, 'snapshot')
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
    return req.result.data
  })
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'Dark')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('switch', { name: 'Little Wins Vault', exact: true }).uncheck()
  await page.locator('.saving').waitFor({ state: 'hidden' })
  await page.reload()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup', exact: true }).click()
  const current = JSON.parse(readFileSync(await (await download).path(), 'utf8'))
  expect(current.prefs.theme).toBe('Dark')
  expect(current.journey.disabled).toContain('wins')
  for (const key of ['life', 'companion', 'entries', 'series', 'changes', 'sessions', 'projects'])
    expect(current[key]).toEqual(prior[key])
})
