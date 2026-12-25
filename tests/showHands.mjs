import { chromium } from '@playwright/test'
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' })
try {
  for (const [width, height] of [
    [1024, 437],
    [390, 844],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      reducedMotion: 'reduce',
      hasTouch: true,
    })
    const hit = (name) => p.getByRole('button', { name, exact: true }).click()
    await p.goto('http://127.0.0.1:3000/')
    await hit('Settings')
    await hit('Dark')
    await hit('Show Me Around')
    await p.getByRole('checkbox').check()
    await hit('Complete Guided Tour')
    const shot = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: 'evidence623/' + width + '-' + name + '.png' })
    }
    await shot('before')
    await p.locator('.tourRing').tap()
    await p.locator('dialog[data-practice]').waitFor()
    await shot('open')
    await hit('Return to tour')
    await p.locator('.tour h3:focus').waitFor()
    await shot('return')
    await p.locator('.coachActions .primary').click()
    await shot('next')
    await p.close()
  }
} finally {
  await b.close()
}
