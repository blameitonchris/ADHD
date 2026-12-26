import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [320, 568],
  [375, 812],
  [390, 844],
  [430, 932],
  [844, 390],
]) {
  test('shared footer at ' + width + 'x' + height, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const hit = (name: string) => page.getByRole('button', { name, exact: true }).click()
    let today = 0
    for (const name of [
      'Today',
      'Planner',
      'Focus',
      'Journal',
      'Insights',
      'Settings',
      'Show Me Around',
      'At a Glance',
    ]) {
      if (name === 'At a Glance') {
        await hit('Today')
        await hit('Quick actions')
      }
      await hit(name)
      if (name !== 'At a Glance')
        await expect(page.locator('nav [aria-current=page]')).toHaveText(name)
      await expect(page.locator('main > :visible').first()).toBeVisible()
      await expect(page.locator('.routeLoading')).toHaveCount(0)
      await expect(page.locator('footer .creator')).toHaveText('Created by: C. Miller')
      const layout = await page.evaluate(async () => {
        await document.fonts.ready
        window.scrollTo(0, document.body.scrollHeight)
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        const main = rect('main'),
          footer = rect('footer'),
          credit = rect('.creator'),
          nav = rect('nav')
        const last = [...document.querySelectorAll('main > *')]
          .map((x) => x.getBoundingClientRect())
          .filter((x) => x.height)
          .at(-1)!
        return {
          count: document.body.innerText.split('Your day. Your path. Your pace.').length - 1,
          top: footer.top,
          gap: footer.top - main.bottom,
          last: footer.top - last.bottom,
          clearance: nav.top - credit.bottom,
          inset: innerWidth - credit.right,
        }
      })
      if (name === 'Today') today = layout.top
      expect(layout.count, name).toBe(1)
      expect(Math.abs(layout.top - today), name).toBeLessThanOrEqual(1)
      expect(layout.gap, name).toBe(32)
      if (width === 390 || name === 'Planner') expect(layout.last, name).toBe(32)
      expect(Math.abs(layout.clearance - 13.4), name).toBeLessThan(1)
      expect(Math.abs(layout.inset - width * 0.04), name).toBeLessThan(1)
    }
  })
}
