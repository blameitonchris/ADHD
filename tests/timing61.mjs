// Run against a local production server in a disposable Chromium profile.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const profile = mkdtempSync(join(tmpdir(), 'direction-reopen-'))
let ctx
async function open(time) {
  ctx = await chromium.launchPersistentContext(profile, {
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    timezoneId: 'UTC',
  })
  const p = ctx.pages()[0]
  p.on('console', (msg) => {
    if (msg.text().startsWith('IDB61 ')) console.log(msg.text())
  })
  await p.addInitScript(() => {
    const orig = IDBDatabase.prototype.transaction
    IDBDatabase.prototype.transaction = function (...args) {
      const tx = orig.apply(this, args)
      for (const event of ['complete', 'abort', 'error'])
        tx.addEventListener(event, (e) =>
          console.log('IDB61 ' + event + ' ' + (e.target.error?.name ?? '')),
        )
      return tx
    }
    let reported = false
    new MutationObserver(() => {
      const alert = document.querySelector('[role=alert]')
      if (alert && !reported) {
        reported = true
        console.log(
          'IDB61 warning ' + (alert.innerText.includes('Another tab') ? 'conflict' : 'other'),
        )
      }
    }).observe(document, { childList: true, subtree: true })
  })
  await p.clock.setFixedTime(new Date('2026-12-22T' + time + 'Z'))
  await p.goto(process.env.REVIEW_URL || 'http://localhost:3000/')
  await p.getByRole('heading', { level: 1 }).waitFor()
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  return p
}
try {
  let page = await open('10:05:00')
  const click = async (name) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 7000 })
  await click('Quick actions')
  await click('My Life')
  await page.getByRole('button', { name: /^Future Me/ }).click()
  await click('Write a letter')
  await page.getByLabel('Letter title').fill('Private title')
  await page.getByLabel('Your message').fill('Private body')
  await click('Seal letter')
  await page.getByText('Private title', { exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await click('Add task')
  await page.getByLabel('Activity name').fill('Restart appointment')
  await page.getByLabel('Start time').fill('10:20')
  await page.getByRole('combobox', { name: 'Reminder', exact: true }).selectOption('5')
  await page.waitForTimeout(Number(process.env.DRAFT_MS))
  await click('Add to plan')
  await page.locator('.rowInfo').filter({ hasText: 'Restart appointment' }).first().waitFor()
  await page.locator('.saving').waitFor({ state: 'hidden' })
  await ctx.close()
  await new Promise((r) => setTimeout(r, Number(process.env.RESTART_MS)))
  page = await open('10:35:00')
  await click('Reminders')
  const entry = () => page.getByRole('dialog').getByText(/Restart appointment/)
  await entry().waitFor()
  assert.equal(await entry().count(), 1)
  await page.reload()
  await click('Reminders')
  await entry().waitFor()
  assert.equal(await entry().count(), 1)
  console.log(
    'PASS · reminder recorded once on reopen after simulated missed time and actual desktop browser exit',
  )
  await click('Close')
  await ctx.close()
  await new Promise((r) => setTimeout(r, Number(process.env.RESTART_MS)))
  page = await open('10:35:00')
  await page.clock.setFixedTime(new Date('2026-12-24T10:00:00Z'))
  await page.reload()
  await click('Reminders')
  const inbox = page.getByRole('dialog')
  await inbox.getByText(/Future Me message is ready/).waitFor()
  assert.doesNotMatch(await inbox.innerText(), /Private title|Private body/)
  await click('Close')
  await click('Quick actions')
  await click('My Life')
  await page.getByRole('button', { name: /^Future Me/ }).click()
  await click('Open letter')
  await page.getByText('Private body', { exact: true }).waitFor()
  console.log('PASS · sealed letter persisted across browser restart with a private notification')
} finally {
  await ctx?.close()
}
