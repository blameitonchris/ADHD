import { test, expect } from '@playwright/test'

for (const [width, height] of [
  [1440, 900],
  [1024, 437],
  [851, 600],
  [390, 844],
  [320, 568],
]) {
  test('Find each main destination before using it at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const hit = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await hit('Show Me Around')
    await hit('Quick Tour')
    for (let i = 1; i <= 18; i++) {
      const dest = new Map([
        [1, 'Today'],
        [6, 'Planner'],
        [10, 'Focus'],
        [13, 'Journal'],
        [16, 'Insights'],
        [18, 'Settings'],
      ]).get(i)
      if (dest) {
        const tab = page.locator('[data-waypoint]:visible')
        await expect(tab).toHaveAccessibleName(dest)
        await expect(tab).toBeInViewport({ ratio: 0.99 })
        await expect(tab).toHaveCSS('color', 'rgb(255, 253, 239)')
        const style = await tab.evaluate(el => {
          const frame = getComputedStyle(el, '::before')
          return [frame.borderTop, frame.borderRadius, frame.boxShadow]
        })
        const ring = await page.locator('.tourRing').evaluate(el => {
          const frame = getComputedStyle(el)
          return [frame.borderTop, frame.borderRadius, frame.boxShadow]
        })
        expect(style).toEqual(ring)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        await expect(page.locator('.tourPath span:visible')).toContainText(
          width > 850 ? (dest === 'Settings' ? 'gear' : 'Top menu') : 'Bottom bar',
        )
        const nav = await tab.boundingBox()
        for (const item of ['.coach', '.tourRing']) {
          const box = await page.locator(item).boundingBox()
          expect(
            nav && box && (width > 850 ? nav.y + nav.height <= box.y : box.y + box.height <= nav.y),
          ).toBeTruthy()
        }
      }
      if (i < 18) await page.locator('.coachActions .primary').click()
    }
    await hit('Skip Tour')
    await hit('Settings')
    await expect(page.locator('main > .firstUse p')).toBeVisible()
  })
}
test('First-use help is separate per tool, remembered, and can be reopened', async ({ page }) => {
  await page.goto('/')
  const hit = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await hit('Planner')
  await expect(page.locator('main > .firstUse p')).toContainText('Pick a date')
  await hit('Add task')
  const help = page.locator('dialog .firstUse')
  await expect(help.locator('p')).toBeVisible()
  await help.locator('summary').click()
  await expect(help.locator('p')).not.toBeVisible()
  await hit('Close')
  await hit('Time budget')
  await expect(help.locator('p')).toBeVisible()
  await page.reload()
  await hit('Planner')
  await expect(page.locator('main > .firstUse p')).not.toBeVisible()
  await hit('Add task')
  await expect(help.locator('p')).not.toBeVisible()
  await help.locator('summary').click()
  await expect(help.locator('p')).toBeVisible()
})
