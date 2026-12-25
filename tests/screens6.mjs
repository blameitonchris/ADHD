import { chromium, expect } from '@playwright/test'
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' })
try {
  for (const [width, height, mode] of [
    [320, 568, 'Light'],
    [375, 812, 'Dark'],
    [390, 844, 'Light'],
    [430, 932, 'Dark'],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(9000)
    await p.clock.setFixedTime(new Date('2026-12-24T08:00:00'))
    const hit = (name) => p.getByRole('button', { name, exact: true }).click()
    const shot = async (name) => {
      await p.waitForTimeout(180)
      const fits = await p.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll('dialog[open],.coach')].every(
          (n) => n.scrollWidth <= n.clientWidth + 1,
        ),
      )
      if (!fits) console.log('overflow', width, name)
      await p.screenshot({ path: 'stage6-screens/' + width + '-' + mode + '-' + name + '.png' })
    }
    await p.goto(process.env.URL || 'http://127.0.0.1:4289/')
    await hit('Settings')
    await hit(mode)
    await hit('The Safety Net')
    await shot('safety')
    await hit('Close')
    await hit('Today')
    await hit('Quick actions')
    await shot('actions')
    await hit('Close')
    await hit('Show Me Around')
    await hit("What's New")
    await shot('directory')
    await hit('Close')
    await p
      .locator('.pathSteps')
      .evaluate((el) => el.parentElement.scrollIntoView({ block: 'center' }))
    await shot('dinner')
    await hit('Try the connected walkthrough')
    for (const name of ['obstacle', 'supply', 'trip', 'prepare', 'resume']) {
      await p.locator('.tourRing').waitFor()
      await shot(name)
      await expect(p.locator('.coachActions .primary')).toBeInViewport({ ratio: 0.98 })
      await p.locator('.tourRing').tap()
      await p.locator('dialog[data-practice]').waitFor()
      await shot(name + '-practice')
      if (name === 'trip') {
        await p.locator('.possibilities').scrollIntoViewIfNeeded()
        await p
          .locator('.possibilities article')
          .first()
          .evaluate((el) => el.scrollIntoView({ block: 'center' }))
        await shot('compare')
      }
      await hit('Return to tour')
      await p.locator('.coachActions .primary').click()
    }
    await p.getByRole('button', { name: /Chapter 11/ }).click()
    await p.locator('.tourRing').waitFor()
    await shot('chapter')
    await p.close()
    console.log(width, 'pass')
  }
} finally {
  await b.close()
}
