import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { completeSteps } from '../src/ui/chapters'
const hit = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
const menu = (p: Page) => hit(p, 'Show Me Around')
const next = (p: Page) => p.locator('.tour .primary').click()
const exported = async (p: Page) => {
  await hit(p, 'Settings')
  const file = p.waitForEvent('download')
  await hit(p, 'Export backup')
  const data = JSON.parse(readFileSync(await (await file).path(), 'utf8'))
  delete data.exportedAt
  return data
}
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })
test('navigation stays visible at narrow and wide widths', async ({ page: p }) => {
  await p.goto('/')
  await hit(p, 'Settings')
  await p.getByRole('switch', { name: 'Larger text' }).click()
  for (const width of [320, 375, 390, 430, 768, 850, 851, 910, 1024, 1100, 1200, 1366]) {
    await p.setViewportSize({ width, height: 720 })
    await menu(p)
    await expect(p.getByRole('heading', { name: 'Find your direction' })).toBeVisible()
    const nav = await p.evaluate(() => {
      const items = [...document.querySelectorAll('nav button')].filter((b) => b.clientWidth > 0)
      const r = items.map((b) => b.getBoundingClientRect())
      return [
        items.map((b) => b.textContent).join(','),
        document.documentElement.scrollWidth <= innerWidth,
        r.every(
          (a, i) =>
            a.left >= 0 &&
            a.right <= innerWidth + 1 &&
            a.bottom <= innerHeight + 1 &&
            a.width >= 43 &&
            a.height >= 43 &&
            !r.some(
              (b, j) =>
                j !== i &&
                a.left < b.right - 0.1 &&
                a.right > b.left + 0.1 &&
                a.top < b.bottom - 0.1 &&
                a.bottom > b.top + 0.1,
            ),
        ),
      ]
    })
    expect.soft(nav[0]).toContain('Insights,Show Me Around')
    expect.soft(nav.slice(1), String(width)).toEqual([true, true])
    await hit(p, 'Today')
  }
})
test('all chapters spotlight real controls offline and change only tutorial state', async ({
  page: p,
}) => {
  test.setTimeout(160000)
  await p.goto('/')
  const before = await exported(p)
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await p.reload()
  await menu(p)
  await hit(p, 'Complete Guided Tour')
  for (const s of completeSteps) {
    await expect(p.locator('.tour h3')).toBeFocused()
    await expect(p.locator('.tour h3')).toHaveText(s.title)
    await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', s.target)
    await expect(p.locator('.tourRing')).toBeVisible()
    await expect(p.locator('.tourShade')).toHaveCSS('background-color', /rgba/)
    await expect(p.locator('.tour .primary')).toBeInViewport({ ratio: 0.98 })
    await next(p)
  }
  await expect(p.getByText('Complete Guided Tour complete')).toBeVisible()
  await hit(p, 'Explore More Features')
  const { learn, tour6, ...after } = await exported(p)
  expect(tour6).toBe('finished')
  expect(learn.done).toEqual(before.learn?.done ?? [])
  expect(after).toEqual(before)
})
test('practice toggles an example item without touching shopping data, resumes and restarts', async ({
  page: p,
}) => {
  await p.goto('/')
  await menu(p)
  await p.getByRole('checkbox', { name: 'Hands-on practice' }).check()
  await p.getByRole('button', { name: /Shopping trips and errands/ }).click()
  await p.locator('.tourRing').tap()
  await expect(p.locator('dialog[data-practice]')).toHaveAttribute(
    'aria-label',
    'Smart Errand Bundling',
  )
  await hit(p, 'Return to tour')
  await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', 'errands')
  await next(p)
  await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', 'newTrip')
  await hit(p, 'Pause tour')
  await p.reload()
  await menu(p)
  await p.getByRole('button', { name: /Continue My Tour/ }).click()
  await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', 'newTrip')
  await hit(p, 'Back')
  await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', 'errands')
  for (let i = 0; i < 9; i++) await next(p)
  await p.locator('.tourRing').tap()
  await expect(p.locator('.tourTarget input')).toBeChecked()
  await p.keyboard.press('Escape')
  await menu(p)
  await p.getByRole('button', { name: /Shopping trips and errands/ }).click()
  await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', 'errands')
  await hit(p, 'Skip Tour')
  const copy = await exported(p)
  expect(copy.journey.outings).toEqual([])
  expect(copy.learn.hands).toBe(true)
  expect(copy.learn.paused).toBe(true)
})
test('scroll, resize, hidden targets, directory chapters and ordinary language search', async ({
  page: p,
}) => {
  await p.goto('/')
  await menu(p)
  const field = p.getByRole('searchbox')
  for (const word of [
    'shopping',
    'reminders',
    'focus',
    'rest',
    'projects',
    'journal',
    'schedule',
    'relationships',
    'backups',
  ]) {
    await field.fill(word)
    await expect(p.locator('.learnResult').first()).toBeVisible()
  }
  await field.fill('shopping')
  await p
    .locator('.learnResult')
    .filter({ hasText: 'Plan a shopping trip' })
    .getByText('Open Planner')
    .click()
  await expect(p.locator('[data-guide="newTrip"]')).toBeVisible()
  await hit(p, 'Close')
  await hit(p, 'Close')
  await menu(p)
  await p.locator('.learnLinks').getByRole('button', {name:"What's New"}).click()
  await p.getByRole('searchbox').last().fill('shopping')
  await p.locator('.discovery').filter({has:p.getByRole('heading',{name:'Smart Errand Bundling',exact:true})}).locator('summary').click()
  await hit(p, 'Explore this chapter')
  await next(p)
  await p.setViewportSize({ width: 320, height: 568 })
  await p.locator('.tourTarget').evaluate((e) => e.closest('dialog')!.scrollBy(0, 18))
  await expect
    .poll(() =>
      p.evaluate(() =>
        Math.round(
          document.querySelector('.tourTarget')!.getBoundingClientRect().top -
            document.querySelector('.tourRing')!.getBoundingClientRect().top,
        ),
      ),
    )
    .toBe(5)
  await p.locator('.tourTarget').evaluate((e) => ((e as HTMLElement).style.display = 'none'))
  await expect(p.locator('.tourHint')).toBeVisible()
  await next(p)
  await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', 'Outing name')
  await p.keyboard.press('Escape')
})

test('first visit highlights the guide and explains the app before starting', async ({ page: p }) => {
  await p.goto('/')
  const invite = p.locator('nav [data-invite]')
  await expect(invite).toBeVisible()
  await menu(p)
  await expect(p.locator('.learnHero')).toContainText('a daily planner, focus timer, and journal')
  await expect(p.locator('.tourRing')).toHaveCount(0)
  await expect(invite).toHaveCount(0)
  await p.reload()
  await expect(p.locator('nav .learnNav')).toBeVisible()
  await expect(invite).toHaveCount(0)
})
