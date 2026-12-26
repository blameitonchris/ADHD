import { test, expect } from '@playwright/test'

for (const width of [320, 390, 1024]) {
  test('matching gold Life and Journey banners at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const hit = (name: string) => page.getByRole('button', { name, exact: true }).click()
    for (const theme of ['Light', 'Dark']) {
      await hit('Settings')
      await hit(theme)
      await hit('Today')
      const heights = []
      for (const name of ['My Life', 'My Journey']) {
        await hit('Quick actions')
        await hit(name)
        const banner = page.locator('dialog .lifeBanner')
        const copy = banner.locator('.script')
        await expect(copy).toHaveCSS('color', 'rgb(238, 195, 116)')
        await expect(copy).toHaveCSS('text-align', 'center')
        await expect(copy).toHaveCSS('font-family', /Pinyon/)
        await page.evaluate(() => document.fonts.ready)
        expect(await banner.evaluate((x) => x.scrollWidth <= x.clientWidth)).toBe(true)
        heights.push(await banner.evaluate((x) => x.getBoundingClientRect().height))
        await hit('Close')
      }
      expect(heights[0]).toBeCloseTo(heights[1], 2)
    }
  })
}
