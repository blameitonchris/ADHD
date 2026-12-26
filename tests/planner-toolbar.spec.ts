import { test, expect } from '@playwright/test'

test('Planner tools fill the calendar width with Add task above Projects', async ({ page }) => {
  await page.goto('/')
  const hit = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await hit('Planner')
  const tools = page.locator('.plannerTools button')
  await expect(tools).toHaveCount(7)
  for (const width of [320, 390, 620, 621, 768, 939, 940, 1024, 1366]) {
    await page.setViewportSize({ width, height: 760 })
    const buttons = await tools.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    )
    const add = (await page.locator('.plannerHeader .primary').boundingBox())!
    const calendar = (await page.locator('.card.planner').boundingBox())!
    const projects = buttons[6]
    expect(add.y + add.height).toBeLessThan(projects.top)
    expect(Math.abs(add.x - projects.left)).toBeLessThan(1)
    expect(Math.abs(add.width - projects.width)).toBeLessThan(1)
    expect(Math.abs(buttons[0].left - calendar.x)).toBeLessThan(1)
    expect(Math.abs(projects.right - calendar.x - calendar.width)).toBeLessThan(1)
    for (const button of buttons) {
      expect(button.height).toBeCloseTo(projects.height, 0)
      expect(button.height).toBeCloseTo(add.height, 0)
      if (width >= 940) {
        expect(button.top).toBe(projects.top)
        expect(button.width).toBeCloseTo(projects.width, 0)
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await hit('Add task')
  await expect(page.getByRole('dialog', { name: 'Add task' })).toBeVisible()
  await hit('Close')
  await hit('Projects')
  await hit('Back to planner')
  await expect(tools).toHaveCount(7)
})
