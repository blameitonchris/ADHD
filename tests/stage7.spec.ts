import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { readBackup } from '../src/core/storage'
const hit = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
const open = async (p: Page) => {
  await hit(p, 'Quick actions')
  await hit(p, 'Talk It Out')
}
const capture =
  'Tomorrow call Sam for 10 minutes at 2 pm, and buy apples at Walmart and buy bread at Big Y'
async function backup(p: Page) {
  await hit(p, 'Settings')
  const wait = p.waitForEvent('download')
  await hit(p, 'Export backup')
  return readBackup(readFileSync(await (await wait).path(), 'utf8'))
}
test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
test('no speech until consent, denial leaves editable text', async ({ page: p }) => {
  await p.addInitScript(() =>
    Object.assign(window, {
      SpeechRecognition: class {
        onerror!: Function
        onend!: Function
        start() {
          document.title = 'mic started'
          this.onerror({ error: 'not-allowed' })
          this.onend()
        }
      },
    }),
  )
  await p.goto('/')
  await open(p)
  await hit(p, 'Speak')
  expect(await p.title()).not.toBe('mic started')
  await hit(p, 'Keep typing')
  await hit(p, 'Speak')
  await hit(p, 'I agree · Start listening')
  await expect(p.getByText(/Microphone permission denied/)).toBeVisible()
  await p.getByLabel('Your thoughts').fill(capture)
  await hit(p, 'Organize My Thoughts')
  await expect(p.locator('.talk7 section')).toHaveCount(3)
})
test('local recognition, live text, cancel, stop and correct', async ({ page: p }) => {
  await p.addInitScript(() =>
    Object.assign(window, {
      SpeechRecognition: class {
        static async available() {
          return 'available'
        }
        get processLocally() {
          return true
        }
        set processLocally(v: boolean) {
          if (!v) throw Error()
        }
        onresult!: Function
        onend!: Function
        start() {
          this.onresult({ results: [[{ transcript: 'buy pairs' }]] })
        }
        stop() {
          this.onend()
        }
        abort() {
          this.onend()
        }
      },
    }),
  )
  await p.goto('/')
  await open(p)
  await hit(p, 'Speak on device')
  await hit(p, 'Cancel listening')
  await expect(p.getByLabel('Your thoughts')).toHaveValue('')
  await hit(p, 'Speak on device')
  await hit(p, 'Stop listening')
  await expect(p.getByLabel('Your thoughts')).toHaveValue('buy pairs')
  await p.getByLabel('Your thoughts').fill('buy pears at Market')
  await hit(p, 'Organize My Thoughts')
  await expect(p.getByLabel('Name', { exact: true })).toHaveValue('pears')
})
test('offline draft, review cancellation, failed transaction and retry once', async ({
  page: p,
}) => {
  const external: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:')) external.push(r.url())
  })
  await p.addInitScript(() =>
    Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined }),
  )
  await p.goto('/')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await open(p)
  await expect(p.getByText(/Browser speech recognition unavailable/)).toBeVisible()
  await p.getByLabel('Your thoughts').fill(capture)
  await hit(p, 'Organize My Thoughts')
  await hit(p, 'Discard suggestions and edit text')
  await hit(p, 'Save draft')
  await expect(p.locator('dialog')).toHaveCount(0)
  const before = await backup(p)
  expect(before.drafts?.find((d) => d.id === 'talk')?.value).toContain(capture)
  expect(before.journey.outings).toHaveLength(0)
  await p.reload()
  await open(p)
  await expect(p.getByLabel('Your thoughts')).toHaveValue(capture)
  await hit(p, 'Organize My Thoughts')
  await expect(p.locator('.saveLine')).not.toHaveText('Saving…')
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = put
      throw new DOMException('Full', 'QuotaExceededError')
    }
  })
  await p.locator('[data-guide="approve"]').evaluate((el: HTMLButtonElement) => {
    el.click()
    el.click()
  })
  await expect(p.getByRole('dialog', { name: 'Unable to save' })).toBeVisible()
  await hit(p, 'Retry')
  await expect(p.locator('dialog')).toHaveCount(0)
  await p.reload()
  const after = await backup(p)
  expect(after.series.filter((s) => s.task.title === 'call Sam')).toHaveLength(1)
  expect(after.journey.outings[0].items?.map((x) => x.name)).toEqual(['apples', 'bread'])
  expect(after.journey.errands.map((x) => x.name)).toEqual(['Walmart', 'Big Y'])
  expect(after.drafts).toEqual([])
  expect(external).toEqual([])
})
test('glance hides titles, shares active time offline, and reflects approved appointments', async ({
  page: p,
}) => {
  await p.clock.setFixedTime(new Date('2026-12-24T10:00:00'))
  await p.goto('/')
  await hit(p, 'Custom focus timer')
  await p.getByPlaceholder('Quick focus').fill('Secret title')
  await p.getByRole('dialog').getByRole('button', { name: 'Start focus' }).click()
  await hit(p, 'Today')
  await hit(p, 'Quick actions')
  await hit(p, 'At a Glance')
  await expect(p.locator('body')).not.toContainText('Secret title')
  await hit(p, 'Always in View settings')
  await p.getByRole('switch', { name: 'Open At a Glance on startup' }).check()
  await hit(p, 'Close')
  await hit(p, 'Talk It Out')
  await p.getByLabel('Your thoughts').fill('Tomorrow appointment at 2 pm for 30 minutes')
  await hit(p, 'Organize My Thoughts')
  await p.locator('[data-guide="approve"]').click()
  await expect(p.locator('.glance7')).toContainText('2:00 PM')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await p.clock.setFixedTime(new Date('2026-12-24T10:03:00'))
  await p.reload()
  await expect(p.locator('.clock7')).toHaveText('22:00')
  await hit(p, 'Pause focus')
  await p.clock.setFixedTime(new Date('2026-12-24T10:09:00'))
  await p.reload()
  await expect(p.locator('.clock7')).toHaveText('22:00')
  await hit(p, 'Resume focus')
  await hit(p, 'Compact focus')
  await p.clock.setFixedTime(new Date('2026-12-24T10:10:00'))
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(p.locator('.mini7 .clock7')).toHaveText('21:00')
})
test('directory, shortcut and seven isolated connected steps', async ({ page: p }) => {
  await p.goto('/#glance')
  await hit(p, 'Back to Today')
  const before = await backup(p)
  await hit(p, 'Show Me Around')
  await p.locator('.learnLinks').getByRole('button', {name:"What's New"}).click()
  await p.getByRole('dialog').getByRole('searchbox').fill('Help me organize my thoughts')
  await expect(p.locator('.discovery')).toHaveCount(1)
  await p.locator('.discovery').getByText('Try it').click()
  await expect(p.getByRole('dialog', { name: 'Talk It Out' })).toBeVisible()
  await hit(p, 'Close')
  const news = p.getByRole('dialog', { name: "What's New" })
  await expect(news.getByRole('searchbox')).toHaveValue('Help me organize my thoughts')
  await news.getByRole('button', { name: 'Close', exact: true }).click()
  await hit(p, 'Try From Thought to Action')
  for (let i = 0; i < 7; i++) {
    await expect(p.locator('.tourRing')).toBeVisible()
    const a = await p.locator('.tourPanel').boundingBox(),
      b = await p.locator('.coach').boundingBox()
    expect(a && b && a.y + a.height <= b.y + 1).toBeTruthy()
    await p.locator('.tourRing').click()
    await hit(p, 'Return to tour')
    await p.locator('.coachActions .primary').click()
  }
  const after = await backup(p)
  expect(after.series).toEqual(before.series)
  expect(after.journey).toEqual(before.journey)
  expect(after.prefs).toEqual(before.prefs)
})
