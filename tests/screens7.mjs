import { chromium, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
mkdirSync('screens7', { recursive: true })
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' })
try {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [375, 812],
    [430, 932],
  ])
    for (const mode of ['Light', 'Dark']) {
      const p = await b.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      })
      p.setDefaultTimeout(18000)
      await p.clock.setFixedTime(new Date('2026-12-24T08:00:00'))
      const click = (n) => p.getByRole('button', { name: n, exact: true }).click()
      const shot = async (n) => {
        await p.waitForTimeout(260)
        await p.evaluate(() => document.fonts.ready)
        await p.screenshot({ path: 'screens7/' + mode + '-' + width + '-' + n + '.png' })
        const overflow = await p.evaluate(() =>
          [document.documentElement, ...document.querySelectorAll('dialog[open]')].map(
            (x) => x.scrollWidth - x.clientWidth,
          ),
        )
        if (overflow.some((x) => x > 2)) console.log('overflow', mode, width, n, overflow)
      }
      await p.goto(process.env.APP_URL || 'http://127.0.0.1:3000')
      await click('Settings')
      await click(mode)
      await click('Today')
      await click('Custom focus timer')
      await p.getByPlaceholder('Quick focus').fill('Read a book')
      await p.getByRole('dialog').getByRole('button', { name: 'Start focus' }).click()
      await click('Today')
      await click('Quick actions')
      await click('At a Glance')
      await click('Always in View settings')
      await p.getByRole('switch', { name: 'Show activity names' }).click()
      await shot('privacy')
      await click('Close')
      await click('Talk It Out')
      await shot('capture')
      await p
        .getByLabel('Your thoughts')
        .fill('Tomorrow call Sam for 10 minutes at 2 pm, and buy apples at the market')
      await shot('transcript')
      await click('Organize My Thoughts')
      await expect(p.locator('[data-guide="approve"]')).toBeEnabled()
      await p.locator('dialog').evaluate((x) => (x.scrollTop = 0))
      await shot('review')
      await p.locator('[data-guide="approve"]').click()
      await expect(p.locator('dialog')).toHaveCount(0)
      await p.evaluate(() => window.scrollTo(0, 0))
      await shot('glance')
      await click('Compact focus')
      await shot('compact')
      await click('Back to Today')
      await click('Show Me Around')
      await click('Try From Thought to Action')
      await p.locator('.tourRing').waitFor()
      await shot('tour')
      await click('Skip Tour')
      await click('Show Me Around')
      await click("What's New")
      await p.getByRole('combobox', { name: 'Stage', exact: true }).selectOption('7')
      await shot('news')
      console.log(width, mode, 'OK')
      await p.close()
    }
} finally {
  await b.close()
}
