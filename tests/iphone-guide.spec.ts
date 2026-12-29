import { test, expect } from '@playwright/test'
for (const width of [320, 390, 1024]) {
  test('iPhone setup and consistent Stage 7 labels at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: 760})
    await page.goto('/')
    await page.getByRole('button', {name: 'Show Me Around', exact: true}).click()
    const guide = page.getByRole('region', {name: 'Get started on iPhone'})
    await expect(guide).toContainText('Add to Home Screen')
    await guide.getByText('Set up the iPhone app', {exact:true}).click()
    const topics = guide.locator('details details')
    await expect(topics).toHaveCount(6)
    for (const topic of await topics.all()) {
      await topic.locator('summary').click()
      await expect(topic.locator('p')).toBeVisible()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.locator('.learnLinks').getByRole('button', {name:"What's New"}).click()
    await page.getByRole('combobox',{name:'Stage',exact:true}).selectOption('7')
    const cards = page.locator('.directory .discovery')
    await expect(cards).toHaveCount(2)
    for(const card of await cards.all()) {
      await expect(card.locator('small:first-child')).toHaveText('Stage 7 · Everyday Companion')
      await expect(card.locator('h3')).toHaveCount(1)
    }
    const styles = await cards.locator('small:first-child').evaluateAll(labels => labels.map(label => {
      const s = getComputedStyle(label)
      return [s.color, s.fontWeight, s.fontSize, label.getBoundingClientRect().top - label.parentElement!.getBoundingClientRect().top]
    }))
    expect(styles[0]).toEqual(styles[1])
  })
}

for (const width of [390, 1024]) {
  test('dark feature directory colors at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: 844})
    await page.goto('/')
    const hit = (name: string) => page.getByRole('button', {name, exact: true}).click()
    await hit('Settings')
    await hit('Dark')
    await hit("What's New")
    await expect(page.locator('.stageGroup > h3 span').first()).toHaveText('Stage 10')
    await page.getByRole('combobox', {name:'Stage', exact:true}).selectOption('6')
    const card = page.locator('.discovery').filter({hasText: 'Mission Ready'})
    await expect(card.locator('small.row')).toHaveCSS('color', 'rgb(238, 195, 116)')
    await expect(card.locator('small.row svg')).toHaveCSS('color', 'rgb(238, 195, 116)')
    await expect(card.locator('h3')).toHaveCSS('color', 'rgb(244, 174, 48)')
    for (const selector of [':scope > p', 'summary', 'button.outline']) {
      await expect(card.locator(selector)).toHaveCSS('color', 'rgb(249, 246, 233)')
    }
    await card.scrollIntoViewIfNeeded()
  })
}
