import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const stops = [
  ['Welcome to Your Day', 'overview'],
  ['Adding Something to Your Day', 'add'],
  ['Help When You Need It', 'quick'],
  ['When You Don’t Know What to Do Next', 'decide'],
  ['When Plans Change', 'reset'],
  ['Your Daily & Weekly Plan', 'planViews'],
  ['Plan an Activity', 'add'],
  ['Make Your Plan Work for You', 'taskType'],
  ['Planning More Than Tasks', 'planningTools'],
  ['Getting Started with Focus', 'focus'],
  ['Pause, Resume or Extend', 'sessionControls'],
  ['Save Your Progress', 'results'],
  ['A Place for Your Thoughts', 'add'],
  ['Capture Thoughts Without Organizing Them First', 'dump'],
  ['Look Back at What You’ve Done', 'historyFilters'],
  ['Understanding Your Progress', 'summaryCards'],
  ['Find What Works for You', 'insightRange'],
  ['Your Preferences, Your Experience', 'appearance'],
  ['Choose What Works for You', 'yours10'],
  ['Keep Your Information Safe', 'export'],
]
const button = (p: Page, name: string) =>
  (['Next', 'Back', 'Finish'].includes(name) ? p.locator('dialog.tour') : p).getByRole('button', {
    name,
    exact: true,
  })
const hit = (p: Page, name: string) => button(p, name).click()
async function snapshot(p: Page) {
  await hit(p, 'Settings')
  const file = p.waitForEvent('download')
  await hit(p, 'Export backup')
  const { learn, tour6, exportedAt, ...data } = JSON.parse(
    readFileSync(await (await file).path(), 'utf8'),
  )
  return data
}
test.use({ hasTouch: true })
for (const [layout, width, height] of [
  ['Simple & Focused', 375, 667],
  ['Daily Balance', 768, 1024],
  ['Everything', 1024, 437],
  ['Custom', 390, 844],
  ['Everything', 430, 932],
  ['Daily Balance', 1440, 900],
] as const) {
  test('read-only quick journey · ' + layout + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height })
    await p.emulateMedia({ reducedMotion: width === 768 ? 'no-preference' : 'reduce' })
    const errors: string[] = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.addInitScript(() => {
      const block = () => {
        localStorage.setItem('permissionAttempt', 'yes')
        throw Error('permission requested')
      }
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = block
      if (window.Notification) Notification.requestPermission = block
      Object.assign(window, { webkitSpeechRecognition: block, SpeechRecognition: block })
    })
    await p.goto('/')
    await hit(p, 'Settings')
    await hit(p, width < 400 ? 'Dark' : 'Light')
    if (width === 390) await p.getByRole('switch', { name: 'Larger text' }).click()
    await hit(p, 'Make ADHD Yours')
    const dialog = p.locator('dialog[open]').last()
    const choose = (name: string) => dialog.getByRole('button', { name, exact: true }).click()
    if (layout === 'Custom') {
      for (const [section, ...tools] of [
        [
          'Today Dashboard',
          'Upcoming activities',
          'Energy Check-in',
          'Quick actions',
          'Helpful suggestions',
        ],
        ['Voice & Connections', 'Talk It Out'],
        ['Shopping & Errands', 'Smart Errand Bundling'],
        ['Wellness & Nourish', 'Nourish'],
        ['Journaling & Reflection', 'Insights', 'Brain Dump'],
      ]) {
        await choose(section)
        for (const name of tools) await dialog.getByRole('switch', { name, exact: true }).click()
      }
    } else {
      await choose('Suggested layouts')
      await choose(layout)
      await choose('Apply layout')
      await expect(dialog).toContainText(layout + ' applied')
    }
    await choose('View Today')
    const before = await snapshot(p)
    await hit(p, 'Show Me Around')
    await hit(p, 'Quick Tour')
    for (const [i, [title, key]] of stops.entries()) {
      const section =
        i < 5
          ? 'Today'
          : i < 9
            ? 'Planner'
            : i < 12
              ? 'Focus'
              : i < 15
                ? 'Journal'
                : i < 17
                  ? 'Insights'
                  : 'Settings'
      const tour = p.getByRole('dialog', { name: title, exact: true })
      await expect(tour).toBeVisible()
      await expect(tour.getByRole('heading')).toBeFocused()
      await expect(tour).toHaveAccessibleDescription(/.{30}/)
      await expect(tour).toContainText('Step ' + (i + 1) + ' of 20 · ' + section)
      await expect(p.locator('dialog[open]')).toHaveCount([7, 11].includes(i) ? 2 : 1)
      await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', key)
      await expect(p.locator('.tourTarget')).toBeInViewport({ ratio: 0.96 })
      await expect(p.locator('.tourRing')).toBeVisible()
      await expect(tour.locator('.primary')).toBeInViewport({ ratio: 0.98 })
      await expect
        .poll(() =>
          p.evaluate(() => {
            const box = (s: string) => document.querySelector(s)!.getBoundingClientRect()
            const r = box('.tourRing'),
              c = box('.coach')
            return r.bottom <= c.top || c.bottom <= r.top || r.right <= c.left
          }),
        )
        .toBe(true)
      if (layout === 'Custom' && [0, 2, 3, 8, 13, 14, 15, 16].includes(i))
        await expect(tour).toContainText(/restore/i)
      await expect(tour.locator('.coachActions button').first()).toBeInViewport({ ratio: 0.98 })
      await expect(tour.locator('.coach')).toBeInViewport({ ratio: 0.99 })
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      if (i === 10) await expect(p.locator('.tourTarget')).toContainText('Extend')
      if (i === 11) await expect(p.locator('.tourTarget')).toContainText('Partially completed')
      await hit(p, i === 19 ? 'Finish' : 'Next')
    }
    await expect(p.locator('.quickComplete')).toContainText('Your day. Your path. Your pace.')
    await hit(p, 'Go to Today')
    await expect(p.locator('main')).toBeFocused()
    await expect(p.locator('[data-guide=todayDate]')).toBeVisible()
    expect(await snapshot(p)).toEqual(before)
    expect(await p.evaluate(() => localStorage.getItem('permissionAttempt'))).toBeNull()
    expect(errors).toEqual([])
  })
}
test('invitation, back, pause, reload, skip, resume and saved detailed guide', async ({
  page: p,
}) => {
  await p.goto('/')
  await hit(p, 'Start Quick Tour')
  await hit(p, 'Skip Tour')
  await hit(p, 'Show Me Around')
  await hit(p, 'Complete Guided Tour')
  await hit(p, 'Next')
  await hit(p, 'Pause tour')
  await hit(p, 'Settings')
  await hit(p, 'Replay Tour')
  for (let i = 0; i < 11; i++) await hit(p, 'Next')
  await hit(p, 'Pause tour')
  await p.reload()
  await hit(p, 'Show Me Around')
  await hit(p, 'Continue My Tour · Step 12')
  await expect(p.locator('.tour h3')).toHaveText(stops[11][0])
  await hit(p, 'Back')
  await expect(p.locator('.tour h3')).toHaveText(stops[10][0])
  await button(p, 'Next').focus()
  await p.keyboard.press('Enter')
  await hit(p, 'Next')
  await expect(p.locator('.tour h3')).toHaveText(stops[12][0])
  await p.keyboard.press('Escape')
  await hit(p, 'Show Me Around')
  await hit(p, 'Continue My Tour · Step 13')
  for (let i = 0; i < 7; i++) await hit(p, 'Next')
  await hit(p, 'Finish')
  await hit(p, 'Explore More Features')
  await hit(p, 'Resume previous guide · Step 2')
  await expect(p.locator('.coachFoot')).toContainText('Step 2 of ')
  await expect(p.locator('.coachHead')).toContainText('Section 1 of 6')
})

test('optional previews work offline in an empty library and return to the lesson', async ({
  page: p,
}) => {
  test.setTimeout(150000)
  await p.goto('/')
  await hit(p, 'Sample day')
  await p.getByRole('switch', { name: 'Include sample activities' }).click()
  await hit(p, 'Continue without samples')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.reload()
  await p.context().setOffline(true)
  const before = await snapshot(p)
  expect(before.series).toHaveLength(0)
  await hit(p, 'Show Me Around')
  await hit(p, 'Quick Tour')
  const panels: Record<number, string> = {
    2: 'Add task',
    3: 'Quick actions',
    4: 'Help Me Decide',
    5: 'Reset my day',
    7: 'Add task',
    10: 'Quick focus',
    13: 'New journal entry',
    14: 'Brain Dump',
    19: 'Make ADHD Yours',
  }
  for (let i = 1; i <= 20; i++) {
    if (panels[i]) {
      await p.locator('.previewButton').click()
      const modal = p.locator('dialog[data-practice]')
      await expect(modal).toHaveAttribute('aria-label', panels[i])
      if (i === 2 || i === 7)
        await expect(modal.getByLabel('Activity name')).toHaveValue('Return a library book')
      if (i === 2) await modal.getByRole('button', { name: 'Add to plan' }).click()
      if (i === 3) await expect(modal).toContainText('Talk It Out')
      if (i === 5) await expect(modal).toContainText('Preview')
      if (i === 10) await modal.getByRole('button', { name: 'Start focus' }).click()
      if (i === 13) await expect(modal.getByText('Voice memo')).toHaveCount(0)
      if (i === 19) await modal.getByRole('button', { name: 'Suggested layouts' }).click()
      await modal
        .getByRole('button', { name: i === 7 ? 'Close' : 'Return to tour', exact: true })
        .click()
      await expect(p.locator('.tour h3')).toBeFocused()
      await expect(p.locator('.tour h3')).toHaveText(stops[i - 1][0])
    }
    await hit(p, i === 20 ? 'Finish' : 'Next')
  }
  await hit(p, 'Go to Today')
  expect(await snapshot(p)).toEqual(before)
})

test('old quick progress maps to the same topic and protects private records', async ({
  page: p,
}) => {
  await p.goto('/')
  await p.waitForSelector('h1')
  await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open('all-days-have-direction')
      r.onsuccess = () => resolve(r.result)
    })
    const tx = db.transaction('local', 'readwrite'),
      store = tx.objectStore('local'),
      read = store.get('snapshot')
    read.onsuccess = () => {
      const snapshot = read.result
      snapshot.data.learn = {
        path: 'quick',
        step: 6,
        done: ['welcome'],
        paused: true,
        finished: false,
        dismissed: true,
        hands: true,
      }
      snapshot.data.entries.push({
        id: 'privateTest',
        at: Date.now(),
        group: null,
        title: null,
        text: 'Private fixture',
        media: [],
      })
      store.put(snapshot, 'snapshot')
    }
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve()
    })
    db.close()
  })
  await p.reload()
  const before = await snapshot(p)
  await hit(p, 'Show Me Around')
  await hit(p, 'Continue My Tour · Step 15')
  await expect(p.locator('.tour h3')).toHaveText(stops[14][0])
  await expect(p.locator('main')).not.toContainText('Private fixture')
  await hit(p, 'Pause tour')
  await p.reload()
  await hit(p, 'Show Me Around')
  await hit(p, 'Continue My Tour · Step 15')
  await hit(p, 'Skip Tour')
  expect(await snapshot(p)).toEqual(before)
})

test('a running focus session and private history survive the preview', async ({ page: p }) => {
  await p.goto('/')
  await hit(p, 'Journal')
  await hit(p, 'New entry')
  await p.getByLabel('Your thoughts').fill('Test library only')
  await hit(p, 'Save note')
  await hit(p, 'Today')
  await hit(p, '5 min')
  await p.getByRole('dialog').getByRole('button', { name: 'Start focus' }).click()
  const before = await snapshot(p)
  expect(before.timer.running).not.toBeNull()
  await hit(p, 'Show Me Around')
  await hit(p, 'Quick Tour')
  for (let i = 1; i <= 20; i++) {
    if (i === 11) await expect(p.locator('.hero')).toContainText('Return a library book')
    if (i === 15) await expect(p.locator('main')).not.toContainText('Test library only')
    await hit(p, i === 20 ? 'Finish' : 'Next')
  }
  await hit(p, 'Go to Today')
  expect(await snapshot(p)).toEqual(before)
})
