import { test, expect, type Page } from '@playwright/test'
import { chapters, completeSteps, sections, route, allSteps, quick } from '../src/ui/chapters'
import { legacyLesson } from '../src/ui/course'
import { initial } from '../src/core/schedule'
import { meal, food, preset, visibility } from '../src/core/nourish'
import { schema, type Data } from '../src/core/model'
import { dinnerData } from '../src/ui/practiceData'

test('six sections, stable destinations and separate journeys', () => {
  expect(sections.map((s) => s.page)).toEqual([
    'Today',
    'Planner',
    'Focus',
    'Journal',
    'Insights',
    'Settings',
  ])
  expect(route('quick')).toBe(quick)
  expect(quick.length).toBe(20)
  expect(allSteps.length).toBe(162)
  const ids = new Set(completeSteps.map((s) => s.id))
  expect(ids.size).toBe(completeSteps.length)
  for (const native of [false, true]) {
    for (let i = 0; i < (native ? 198 : 162); i++) {
      const id = legacyLesson(i, native)
      expect(id).toBeTruthy()
      expect(ids.has(id), i + ' ' + id).toBeTruthy()
    }
  }
  for (const path of [
    'connected',
    'thought',
    'ownDay',
    'kitchen',
    'own',
    'shopping',
    'talk',
    'voice',
    'nourish',
  ]) {
    expect(route(path).length).toBeGreaterThan(2)
    expect(route(path).every((s) => allSteps.includes(s as (typeof allSteps)[number]))).toBeTruthy()
  }
})
const hit = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
async function snapshot(p: Page, data?: Data) {
  return p.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open('all-days-have-direction')
      r.onsuccess = () => resolve(r.result)
    })
    const tx = db.transaction('local', 'readwrite'),
      store = tx.objectStore('local'),
      read = store.get('snapshot')
    read.onsuccess = () => {
      if (data) store.put({ ...read.result, data }, 'snapshot')
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    db.close()
    return read.result.data as Data
  }, data)
}
async function seed(p: Page, d: Data) {
  await p.goto('/')
  await p.waitForSelector('h1')
  await snapshot(p, schema.parse(d))
  await p.reload()
  await hit(p, 'Show Me Around')
}
test('legacy progress, interrupted practice, restart and existing chapter completion', async ({
  page: p,
}) => {
  const d = initial(false)
  d.learn = {
    path: 'complete',
    step: 32,
    done: ['welcome'],
    finished: false,
    paused: true,
    dismissed: true,
    hands: true,
  }
  await seed(p, d)
  const n = completeSteps.findIndex((s) => s.id === 'projects.projects')
  await hit(p, 'Continue My Tour · Step ' + (n + 1))
  await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', 'projects')
  await p.locator('.tourRing').click()
  await expect(p.locator('dialog[data-practice]')).toHaveAttribute('aria-label', 'Projects')
  await expect.poll(async () => (await snapshot(p)).learn?.lessonId).toBe('projects.projects')
  await p.reload()
  await hit(p, 'Show Me Around')
  await hit(p, 'Continue My Tour · Step ' + (n + 1))
  await expect(p.locator('.tourRing')).toBeEnabled()
  await hit(p, 'Pause tour')
  await hit(p, 'Show Me Around')
  await hit(p, 'Restart Complete Guided Tour')
  await expect(p.locator('.tour h3')).toHaveText('Welcome to Today')
  await expect.poll(async () => (await snapshot(p)).learn?.lessonId).toBe('today')
  expect((await snapshot(p)).learn?.done).toEqual(['welcome'])
})
for (const [layout, width] of [
  ['Simple & Focused', 320],
  ['Daily Balance', 768],
  ['Everything', 1366],
  ['Custom', 390],
] as const) {
  test('Complete Tour · ' + layout, async ({ page: p }) => {
    test.setTimeout(180000)
    await p.setViewportSize({ width, height: width === 320 ? 568 : 820 })
    await p.emulateMedia({ reducedMotion: 'reduce' })
    const d = layout === 'Custom' ? dinnerData() : initial(false)
    d.prefs.setup = true
    if (layout === 'Custom') {
      d.series = initial().series
      d.prefs.large = true
      d.prefs.theme = 'Dark'
      d.nourish = { version: 1, meals: [{ ...meal('Breakfast'), foods: [food('Toast')] }] }
      const now = Date.now()
      d.sessions = [
        {
          id: 'private',
          title: 'Private fixture',
          category: 'general',
          start: now - 60000,
          end: now,
          plan: 60000,
          ms: 60000,
          key: null,
          group: 'dinner',
          step: null,
          outcome: 'Completed',
        },
      ]
      for (const k of [
        'insights',
        'quick',
        'energy',
        'nourish',
        'projects',
        'dump',
        'talk',
        'life',
        'decide',
        'lab',
        'voice',
        'errands',
        'journey',
      ])
        Object.assign(d, visibility(d, k, false))
    } else Object.assign(d, preset(d, layout))
    await seed(p, d)
    const records = async () => {
      const { learn, tour6, ...rest } = await snapshot(p)
      return rest
    }
    const before = await records()
    const errors: string[] = []
    p.on('pageerror', (e) => errors.push(e.message))
    await hit(p, 'Complete Guided Tour')
    for (const [index, s] of completeSteps.entries()) {
      const title = p.locator('.tour h3')
      await expect(title).toHaveText(s.title)
      await expect(p.locator('.tourTarget'), s.title).toHaveAttribute('data-guide', s.target)
      await expect(p.locator('.tourRing'), s.title).toBeVisible()
      await expect(p.locator('.coachHead')).toContainText(s.page)
      if (layout === 'Custom' && s.page === 'Insights')
        await expect(p.locator('div.tourPath')).toContainText('hidden')
      if (layout === 'Custom' && s.target === 'quick')
        await expect(p.locator('.setupHint')).toContainText('Hidden')
      const fits = await p.evaluate(() => {
        const rect = (s: string) => document.querySelector(s)!.getBoundingClientRect()
        const box = rect('.coach'),
          r = rect('.tourRing')
        return (
          box.top >= -1 &&
          box.bottom <= innerHeight + 1 &&
          box.right <= innerWidth + 1 &&
          box.left >= -1 &&
          (r.bottom <= box.top + 1 || r.right <= box.left + 1 || box.bottom <= r.top + 1) &&
          document.documentElement.scrollWidth <= innerWidth
        )
      })
      expect.soft(fits, s.title).toBe(true)
      if (index && layout === 'Daily Balance') {
        await p.locator('.coachActions .outline').click()
        await expect(title).toHaveText(completeSteps[index - 1].title)
        await p.locator('.coachActions .primary').click()
        await expect(title).toHaveText(s.title)
      }
      await p.locator('.coachActions .primary').click()
    }
    await expect(p.locator('#completeTitle')).toBeFocused()
    if (layout === 'Custom') {
      await hit(p, 'Go to Today')
      await expect(p.locator('main')).toBeFocused()
      await expect(p.locator('[data-guide=todayDate]')).toBeVisible()
    } else {
      await hit(p, 'Explore More Features')
      await expect(p.locator('#chapterList')).toBeVisible()
    }
    await expect.poll(async () => (await snapshot(p)).learn?.finished).toBe(true)
    expect(await records()).toEqual(before)
    expect(errors).toEqual([])
  })
}

test.describe('phone navigation', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  test('touch search, keyboard Back, Escape and Skip', async ({ page: p }) => {
    await seed(p, initial(false))
    await expect(p.locator('#iphone-guide')).toHaveText('Get started on iPhone')
    await p.getByRole('searchbox').fill('Meet your planner')
    await p.locator('.learnResult button').tap()
    const title = p.locator('#tourTitle')
    await expect(title).toHaveText('Meet your planner')
    await expect(title).toBeFocused()
    await p.locator('.coachActions .primary').tap()
    await expect(title).toHaveText('Day or Week?')
    await p.locator('.coachActions .outline').press('Enter')
    await expect(title).toHaveText('Meet your planner')
    await p.keyboard.press('Escape')
    await hit(p, 'Show Me Around')
    await p.getByRole('button', { name: /Continue My Tour/ }).tap()
    await expect(title).toHaveText('Meet your planner')
    await p.getByRole('button', { name: 'Skip Tour' }).tap()
    await expect(title).toHaveCount(0)
    await expect.poll(async () => (await snapshot(p)).learn?.paused).toBe(true)
  })
  test('chapter directory and optional walkthrough destinations', async ({ page: p }) => {
    await seed(p, initial(false))
    for (const id of ['projects', 'shopping', 'voice', 'nourish', 'kitchen', 'own', 'ownDay']) {
      const c = chapters.find((c) => c.id === id)!
      if (['kitchen', 'own', 'ownDay'].includes(id)) {
        await p.getByRole('button', { name: 'Practice · ' + c.name, exact: true }).tap()
      } else await p.locator('.learnChapters button').filter({ hasText: c.name }).tap()
      for (const step of c.steps) {
        await expect(p.locator('#tourTitle')).toHaveText(step.title)
        await expect(p.locator('.tourTarget'), step.title).toHaveAttribute(
          'data-guide',
          step.target,
        )
        await p.locator('.coachActions .primary').tap()
      }
      await expect(p.locator('#chapterList')).toBeVisible()
    }
  })
})
