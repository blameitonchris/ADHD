import { test, expect } from '@playwright/test'

test('feature actions stay together at the bottom of every tile', async ({ page }) => {
  await page.goto('/')
  const hit = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await hit('Settings')
  await hit('Dark')
  await hit("What's New")
  const cards = page.locator('.directory .discovery')
  await expect(cards).toHaveCount(43)
  const chapters = cards.filter({ hasText: 'Your Life in Chapters' })
  await expect(chapters).toContainText('journal entries and little wins')
  for (const width of [320, 390, 601, 1024]) {
    await page.setViewportSize({ width, height: 760 })
    await page.evaluate(() => document.fonts.ready)
    for (const expanded of [false, true]) {
      if (expanded) await chapters.locator('summary').click()
      const metrics = await cards.evaluateAll((tiles) => tiles.map((tile) => {
        const style = getComputedStyle(tile)
        const button = tile.querySelector(':scope > button')!.getBoundingClientRect()
        const box = tile.getBoundingClientRect()
        return {
          gap: box.bottom - button.bottom - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth),
          width: button.width,
          height: button.height,
          label: tile.querySelector('summary')!.getBoundingClientRect().bottom - button.top,
        }
      }))
      for (const m of metrics) {
        expect(Math.abs(m.gap)).toBeLessThan(1)
        expect(Math.abs(m.width - metrics[0].width)).toBeLessThan(1)
        expect(m.height).toBeCloseTo(metrics[0].height, 2)
        if (!expanded) expect(m.label).toBeCloseTo(metrics[0].label, 0)
      }
      if (expanded) await chapters.locator('summary').click()
    }
  }
})
