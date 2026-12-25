import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' })
try {
  for (const [width, height, mode, big] of [
    [390, 844, 'Light', false],
    [320, 568, 'Light', true],
    [375, 812, 'Dark', false],
    [430, 932, 'Dark', true],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(4500)
    p.on('pageerror', (e) => console.log('error', e.message))
    const hit = (name) =>
      (name === 'Next' ? p.locator('.tour') : p).getByRole('button', { name, exact: true }).click()
    const shot = async (label) => {
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({
        path: 'evidence62/screens/' + width + '-' + label + '.png',
        animations: 'disabled',
      })
    }
    await p.goto('http://127.0.0.1:3000/')
    await hit('Settings')
    await hit(mode)
    if (big) await p.getByRole('switch', { name: 'Larger text' }).click()
    await hit('Today')
    await shot('navigation')
    await p.locator('.invitation').evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await shot('invitation')
    await hit('Show Me Around')
    await shot('hub')
    await hit('Browse chapters')
    await shot('chapters')
    await hit("What's New")
    await shot('directory')
    await hit('Close')
    await hit('Complete Guided Tour')
    const capture = {
      quick: 'today',
      add: 'planner',
      newTrip: 'new-trip',
      line0: 'list',
      focus: 'focus',
      project: 'project',
      export: 'backups',
      'check-product01': 'checks',
      saveTrip: 'save',
    }
    for (let i = 0; i < 110; i++) {
      await p.locator('.tour h3:focus').waitFor()
      await p.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      )
      const info = await p.evaluate(() => {
        const target = document.querySelector('.tourTarget'),
          ring = document.querySelector('.tourRing').getBoundingClientRect(),
          box = document.querySelector('.coach').getBoundingClientRect(),
          body = document.querySelector('.coachBody')
        const t = target?.getBoundingClientRect()
        const key = target?.dataset.guide
        const valid =
          t &&
          ring.width > 0 &&
          t.top >= 0 &&
          t.bottom <= innerHeight &&
          box.y >= 0 &&
          box.bottom <= innerHeight &&
          box.x >= 0 &&
          box.right <= innerWidth + 1 &&
          (ring.bottom <= box.y + 1 || box.bottom <= ring.y + 1)
        return [
          key,
          !!valid,
          document.querySelector('.coach h3').innerText,
          body.scrollHeight - body.clientHeight,
          document.querySelector('.coachActions .primary').innerText,
        ]
      })
      if (!info[1]) console.log('BAD', width, i, info)
      if (i === 1) await shot('timeline')
      if (capture[info[0]]) await shot(capture[info[0]])
      if (info[4] === 'Finish') {
        await hit('Finish')
        console.log(width, i + 1, 'steps')
        break
      }
      await hit('Next')
    }
    await shot('complete')
    await hit('Quick Tour')
    await hit('Next')
    await hit('Pause tour')
    await hit('Show Me Around')
    await shot('resume')
    assert(await p.getByText(/Continue My Tour/).isVisible())
    await p.close()
  }
} finally {
  await browser.close()
}
