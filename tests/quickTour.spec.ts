import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const stops = [
  ['Today & At a Glance', 'timeline'],
  ['Talk It Out & Brain Dump', 'talk'],
  ['Planner', 'add'],
  ['Focus', 'focus'],
  ['Smart Errand Bundling', 'errands'],
  ['Nourish', 'nourish10'],
  ['Journal & Insights', 'add'],
  ['Make ADHD Yours', 'yours10'],
  ['Safety Net & What’s New', 'safety'],
]
const button = (p: Page, name: string) =>
  (['Next', 'Back', 'Return to Today'].includes(name) ? p.locator('dialog.tour') : p).getByRole(
    'button',
    { name, exact: true },
  )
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
] as const) {
  test('read-only quick journey · ' + layout, async ({ page: p }) => {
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
    await hit(p, 'Make ADHD Yours')
    const dialog = p.locator('dialog[open]').last()
    const choose = (name: string) => dialog.getByRole('button', { name, exact: true }).click()
    if (layout === 'Custom') {
      for (const [section, ...tools] of [
        ['Today Dashboard', 'Upcoming activities', 'Energy Check-in'],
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
      const target =
        layout === 'Custom' ? (['todayDate', 'yours10', 'add', 'focus', 'yours10'][i] ?? key) : key
      const tour = p.getByRole('dialog', { name: title, exact: true })
      await expect(tour).toBeVisible()
      await expect(tour.getByRole('heading')).toBeFocused()
      await expect(tour).toHaveAccessibleDescription(/.{30}/)
      await expect(tour).toContainText('Step ' + (i + 1) + ' of 9')
      await expect(p.locator('dialog[open]')).toHaveCount(1)
      await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', target)
      await expect(p.locator('.tourTarget')).toBeInViewport({ ratio: 0.96 })
      await expect(p.locator('.tourRing')).toBeVisible()
      await expect(tour.locator('.primary')).toBeInViewport({ ratio: 0.98 })
      await expect
        .poll(() =>
          p.evaluate(() => {
            const box = (s: string) => document.querySelector(s)!.getBoundingClientRect()
            const r = box('.tourRing'),
              c = box('.coach')
            return r.bottom <= c.top || c.bottom <= r.top
          }),
        )
        .toBe(true)
      if (layout === 'Custom' && [1, 4, 5, 6].includes(i))
        await expect(tour).toContainText(/restore/i)
      if (i === 8) await expect(tour).toContainText('Your day. Your path. Your pace.')
      await hit(p, i === 8 ? 'Return to Today' : 'Next')
    }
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
  for (let i = 0; i < 5; i++) await hit(p, 'Next')
  await hit(p, 'Back')
  await expect(p.locator('.tour h3')).toHaveText(stops[4][0])
  await p.keyboard.press('Escape')
  await p.reload()
  await hit(p, 'Show Me Around')
  await hit(p, 'Continue My Tour · Step 5')
  await expect(p.locator('.tour h3')).toHaveText(stops[4][0])
  await button(p, 'Next').focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('.tour h3')).toHaveText('Nourish')
  await hit(p, 'Pause tour')
  await hit(p, 'Show Me Around')
  await hit(p, 'Continue My Tour · Step 6')
  for (let i = 0; i < 3; i++) await hit(p, 'Next')
  await hit(p, 'Return to Today')
  await hit(p, 'Show Me Around')
  await hit(p, 'Resume previous guide · Step 2')
  await expect(p.locator('.coachFoot')).toContainText('Step 2 of ')
  await expect(p.locator('.coachHead')).toContainText('Chapter 1')
})
