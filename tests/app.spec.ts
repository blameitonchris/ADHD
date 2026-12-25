import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const click = (p: Page, name: string) => button(p, name).click()
const row = (p: Page, name: string) => p.locator('.rowInfo').filter({ hasText: name })
const at = (time: string) => new Date('2026-12-22T' + time + 'Z')
test.use({ timezoneId: 'UTC' })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(at('10:05:00'))
  await page.goto('/')
  await expect(page.locator('h1')).toContainText('Good morning')
})
async function fresh(p: Page) {
  await click(p, 'Sample day')
  await p.getByLabel('Preferred name').fill('Chris')
  await p.getByRole('switch', { name: 'Include sample activities' }).click()
  await click(p, 'Continue without samples')
  await expect(p.locator('h1')).toContainText('Chris')
}
test('personalize, add a fixed appointment, reminder, edit and delete', async ({ page: p }) => {
  await fresh(p)
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Meeting')
  await click(p, 'Fixed')
  await p.getByLabel('Start time').fill('10:10')
  await p.getByRole('combobox', { name: 'Reminder', exact: true }).selectOption('5')
  await click(p, 'Add to plan')
  await expect(row(p, 'Meeting')).toBeVisible()
  expect(await p.evaluate(() => Notification.permission)).not.toBe('granted')
  await click(p, 'Reminders')
  await expect(p.getByRole('dialog')).toContainText('Meeting · Today')
  await click(p, 'Mark all read')
  await click(p, 'Close')
  await row(p, 'Meeting').click()
  const calendar = p.waitForEvent('download')
  await click(p, 'Save to calendar (.ics)')
  expect((await calendar).suggestedFilename()).toMatch(/ics$/)
  await click(p, 'Edit task')
  await p.getByLabel('Activity name').fill('New meeting')
  await click(p, 'Save changes')
  await expect(row(p, 'New meeting')).toBeVisible()
  await row(p, 'New meeting').click()
  await click(p, 'Delete task')
  await click(p, 'Delete')
  await expect(row(p, 'New meeting')).toHaveCount(0)
  await p.reload()
  await expect(p.locator('h1')).toContainText('Chris')
  await expect(p.locator('.timelineRow')).toHaveCount(0)
})
test('weekly plan, one exception and series edit', async ({ page: p }) => {
  await fresh(p)
  await click(p, 'Planner')
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Yoga')
  await p.getByRole('switch', { name: 'Repeat weekly' }).click()
  await click(p, 'Thu')
  await click(p, 'Add to plan')
  const events = p.locator('.event')
  await expect(events).toHaveCount(2)
  await events.first().click()
  await click(p, 'Edit task')
  await p.getByLabel('Activity name').fill('Run')
  await click(p, 'Save changes')
  await events.last().click()
  await click(p, 'Edit series')
  await p.getByLabel('Activity name').fill('Stretch')
  await click(p, 'Save changes')
  await expect(events.first()).toContainText('Run')
  await expect(events.last()).toContainText('Stretch')
  await click(p, 'Next')
  await expect(events.filter({ hasText: 'Stretch' })).toHaveCount(2)
})
test('timer pause/resume and reload, partial progress and linked notes', async ({ page: p }) => {
  await click(p, 'Start focus')
  await p.clock.setFixedTime(at('10:06:00'))
  await click(p, 'Pause')
  await expect(p.getByRole('timer')).toHaveText('29:00')
  await p.clock.setFixedTime(at('10:08:00'))
  await p.reload()
  await expect(p.getByRole('timer')).toHaveText('29:00')
  await click(p, 'Resume')
  await p.clock.setFixedTime(at('10:10:00'))
  await p.reload()
  await expect(p.getByRole('timer')).toHaveText('27:00')
  await click(p, 'Finish')
  await click(p, 'Partially completed')
  await p.getByLabel('Reflection (optional)').fill('Made it to the park')
  await click(p, 'Save progress')
  await expect(row(p, 'Walk the dog')).toContainText('Partial')
  await p.reload()
  await expect(button(p, 'Continue')).toBeVisible()
  await click(p, 'Journal')
  await expect(p.locator('main')).toContainText('Made it to the park')
  await expect(p.locator('main')).toContainText('3 min')
  await click(p, 'Today')
  await click(p, 'Continue')
  await click(p, 'Finish')
  await click(p, 'Save progress')
  await expect(button(p, 'Completed · Walk the dog')).toBeVisible()
})
test('quick focus expires, extends and stops with confirmation', async ({ page: p }) => {
  await click(p, '5 min')
  await p.getByRole('dialog').getByRole('button', { name: 'Start focus' }).click()
  await p.clock.setFixedTime(at('10:10:00'))
  await expect(p.getByRole('dialog')).toContainText('Your planned time is up')
  await click(p, 'Need more time')
  await click(p, '+10 min')
  await expect(p.getByRole('timer')).toHaveText('10:00')
  await click(p, 'Stop')
  await click(p, 'Stop session')
  await click(p, 'Journal')
  await expect(p.locator('main')).toContainText('Stopped')
})
test('reset previews and restores the saved day', async ({ page: p }) => {
  await click(p, 'Reset my day')
  await p.getByRole('combobox', { name: 'Plan', exact: true }).first().selectOption('Skip')
  await expect(p.locator('.timeline')).toContainText('2 of 7')
  await click(p, 'Apply new plan')
  await expect(row(p, 'Walk the dog')).toContainText('Skipped')
  await expect(p.locator('.timeline')).toContainText('2 of 7')
  await click(p, 'Undo changes')
  await expect(row(p, 'Walk the dog')).not.toContainText('Skipped')
})
test('journal photo, validated backup, erase and restore', async ({ page: p }) => {
  await click(p, 'Journal')
  await click(p, 'New entry')
  await p.getByLabel('Your thoughts').fill('Keep this note')
  await p.getByLabel('Photo').setInputFiles('public/icon-192.png')
  await click(p, 'Save note')
  await expect(p.locator('article img')).toBeVisible()
  await click(p, 'Settings')
  const pending = p.waitForEvent('download')
  await click(p, 'Export backup')
  const path = await (await pending).path()
  await p
    .getByLabel('Import backup')
    .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(p.getByRole('alert')).toHaveText(/Nothing changed/)
  await click(p, 'Delete all local data')
  await click(p, 'Erase everything')
  await click(p, 'Settings')
  await p.getByLabel('Import backup').setInputFiles(path)
  await click(p, 'Replace my data')
  await click(p, 'Journal')
  await expect(p.locator('article')).toContainText('Keep this note')
  await expect(p.locator('article img')).toBeVisible()
  await click(p, 'Edit note')
  await p.getByLabel('Your thoughts').fill('Changed')
  await click(p, 'Save note')
  await expect(p.locator('article')).toContainText('Changed')
  await click(p, 'Delete note')
  await p.getByRole('dialog').getByRole('button', { name: 'Delete note' }).click()
  await expect(p.locator('article')).toHaveCount(0)
})
test('offline reload, edit and persist with service worker', async ({ page: p, context }) => {
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await p.reload()
  await expect(p.getByText(/Offline · Changes/)).toBeVisible()
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Offline task')
  await click(p, 'Add to plan')
  await expect(row(p, 'Offline task')).toBeVisible()
  await p.reload()
  await expect(row(p, 'Offline task')).toBeVisible()
})
for (const width of [320, 390, 768, 1366])
  test('layout and navigation at ' + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 820 })
    for (const name of ['Today', 'Planner', 'Focus', 'Journal', 'Insights', 'Settings']) {
      await click(p, name)
      if (name === 'Settings') await p.getByRole('switch', { name: 'Larger text' }).click()
      await expect(p.locator('h1')).toContainText(name === 'Today' ? 'Good' : name)
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
        name,
      ).toBeLessThanOrEqual(width)
    }
    await click(p, 'Today')
    await click(p, 'Add task')
    await expect(p.getByRole('dialog')).toBeVisible()
    await p.keyboard.press('Escape')
    await expect(p.getByRole('dialog')).toHaveCount(0)
  })
test('accessibility on Today, the editor and Settings', async ({ page }) => {
  for (const target of ['Today', 'Add task', 'Settings']) {
    await click(page, target)
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect
      .soft(
        result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        target,
      )
      .toEqual([])
    if (target === 'Add task') await page.keyboard.press('Escape')
  }
})

test('manual steps, energy suggestions, and protected active focus', async ({ page: p }) => {
  await fresh(p)
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Prepare dinner')
  await click(p, 'Break it down · Add a step')
  await p.getByLabel('Step 1').fill('Chop vegetables')
  await click(p, 'Break it down · Add a step')
  await p.getByLabel('Step 2').fill('Wash vegetables')
  await button(p, 'Move up').last().click()
  await expect(p.getByLabel('Step 1')).toHaveValue('Wash vegetables')
  await click(p, 'Add to plan')
  await click(p, 'Medium')
  await p
    .getByRole('dialog')
    .getByRole('button', { name: /Prepare dinner/ })
    .click()
  await click(p, 'Time Wash vegetables')
  await p.getByRole('dialog').getByRole('button', { name: 'Start focus' }).click()
  await click(p, 'Quick focus')
  await p.getByRole('dialog').getByRole('button', { name: 'Start focus' }).click()
  await click(p, 'Go to active timer')
  await expect(p.locator('.scene')).toContainText('Wash vegetables')
  await click(p, 'Finish')
  await click(p, 'Save progress')
  await expect(row(p, 'Prepare dinner')).toContainText('1/2 steps')
})
test('dark preferences, reduced motion, interval check-in and reminder denial', async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(window, 'Notification', {
      value: class {
        static permission = 'denied'
        static requestPermission() {
          return Promise.resolve('denied')
        }
      },
    }),
  )
  await p.reload()
  await click(p, 'Settings')
  await click(p, 'Dark')
  await p.getByRole('switch', { name: 'Reduce motion' }).click()
  await p.getByLabel('Focus check-in interval', { exact: false }).fill('2')
  await click(p, 'Enable browser notifications')
  await expect(p.getByRole('alert')).toContainText('Permission unavailable')
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'Dark')
  await expect(p.locator('html')).toHaveClass(/reduce/)
  await click(p, 'Start focus')
  await p.clock.setFixedTime(at('10:07:01'))
  await expect(p.getByRole('dialog')).toContainText('2 minutes')
  await click(p, 'Keep going')
  await expect(p.getByRole('timer')).toHaveText('27:59')
})
test('unavailable microphone leaves written journal usable', async ({ page: p }) => {
  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
  await click(p, 'Journal')
  await click(p, 'New entry')
  await click(p, 'Voice memo')
  await expect(p.getByRole('alert')).toContainText('Microphone unavailable')
  await p.getByLabel('Your thoughts').fill('Typed instead')
  await click(p, 'Save note')
  await expect(p.locator('article')).toContainText('Typed instead')
})

test('record and reload a voice memo using a synthetic audio source', async ({ page: p }) => {
  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext()
      await ctx.resume()
      const output = ctx.createMediaStreamDestination()
      const oscillator = ctx.createOscillator()
      oscillator.connect(output)
      oscillator.start()
      return output.stream
    }
  })
  await click(p, 'Journal')
  await click(p, 'New entry')
  await click(p, 'Voice memo')
  await expect(button(p, 'Stop recording')).toBeVisible()
  // Capture enough frames for a decodable Opus stream.
  await p.waitForTimeout(600)
  await click(p, 'Stop recording')
  await expect(p.locator('audio')).toBeVisible()
  await click(p, 'Save note')
  await expect(p.locator('article audio')).toBeVisible()
  await p.reload()
  await click(p, 'Journal')
  await p.locator('article audio').evaluate((node: HTMLAudioElement) => node.play())
  await expect
    .poll(() => p.locator('article audio').evaluate((node: HTMLAudioElement) => node.currentTime))
    .toBeGreaterThan(0)
})
test('reschedule and create another session without losing task history', async ({ page: p }) => {
  await fresh(p)
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Paint a mural')
  await click(p, 'Add to plan')
  await row(p, 'Paint a mural').click()
  await click(p, 'Add note')
  await p.getByLabel('Your thoughts').fill('Sky is done')
  await click(p, 'Save note')
  await row(p, 'Paint a mural').click()
  await click(p, 'Plan another session')
  await p.getByLabel('Date', { exact: true }).fill('2026-12-23')
  await click(p, 'Add to plan')
  await click(p, 'Planner')
  await expect(p.locator('.event')).toHaveCount(2)
  await p.locator('.event').last().click()
  await click(p, 'Edit task')
  await p.getByLabel('Date', { exact: true }).fill('2026-12-24')
  await click(p, 'Save changes')
  await expect(p.locator('.column').nth(3)).toContainText('Paint a mural')
  await p.locator('.event').last().click()
  await click(p, 'View history')
  await expect(p.locator('article')).toContainText('Sky is done')
})

test('project links, milestones, focus, archive and backup round trip offline', async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 375, height: 812 })
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await click(p, 'Planner')
  await click(p, 'Projects')
  await click(p, 'New project')
  await p.getByLabel('Project title').fill('Learn French')
  await click(p, 'Add milestone')
  await p.getByLabel('Milestone 1').fill('Greetings')
  await p.getByText('Link activities', { exact: false }).click()
  await p.getByRole('checkbox', { name: 'Practice French' }).check()
  await click(p, 'Save project')
  await p.getByRole('checkbox', { name: 'Greetings' }).check()
  await expect(p.getByRole('dialog')).toContainText('1 of 1 done')
  await click(p, 'Project focus')
  await p.clock.setFixedTime(at('10:08:00'))
  await click(p, 'Finish')
  await p.getByLabel('Reflection (optional)').fill('Bonjour')
  await click(p, 'Save progress')
  await row(p, 'Practice French').click()
  await click(p, 'Add note')
  await p.getByLabel('Your thoughts').fill('A linked thought')
  await click(p, 'Save note')
  await click(p, 'Planner')
  await click(p, 'Projects')
  await p.locator('.project').click()
  const sheet = p.getByRole('dialog')
  await expect(sheet).toContainText('Bonjour')
  await expect(sheet).toContainText('A linked thought')
  await expect(sheet).toContainText('3 min invested')
  await click(p, 'Edit project & links')
  await p.getByRole('combobox', { name: 'Status' }).selectOption('Archived')
  await click(p, 'Save project')
  await click(p, 'Close')
  await click(p, 'Settings')
  const download = p.waitForEvent('download')
  await click(p, 'Export backup')
  await p.getByLabel('Import backup').setInputFiles(await (await download).path())
  await click(p, 'Replace my data')
  await p.reload()
  await click(p, 'Planner')
  await click(p, 'Projects')
  await click(p, 'Archive')
  await expect(p.locator('.project')).toContainText('Learn French')
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
test('estimated step restores, manual completion keeps parent open', async ({ page: p }) => {
  await fresh(p)
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Clean')
  await click(p, 'Break it down · Add a step')
  await p.getByLabel('Step 1').fill('Laundry')
  await p.getByLabel('Estimate in minutes 1').fill('12')
  await click(p, 'Add to plan')
  await p.reload()
  await row(p, 'Clean').click()
  await click(p, 'Time Laundry')
  await expect(p.getByRole('spinbutton')).toHaveValue('12')
  await click(p, 'Close')
  await row(p, 'Clean').click()
  await p.getByRole('checkbox', { name: /Laundry/ }).check()
  await click(p, 'Close')
  await p.reload()
  await expect(row(p, 'Clean')).toContainText('Partial')
  await expect(row(p, 'Clean')).toContainText('1/1 steps')
})

test('a stale tab cannot overwrite a newer plan', async ({ page: p, context }) => {
  const second = await context.newPage()
  await second.goto('/')
  await second.getByRole('heading', { level: 1 }).waitFor()
  for (const tab of [p, second]) {
    await click(tab, 'Add task')
    await tab.getByLabel('Activity name').fill(tab === p ? 'First change' : 'Stale change')
    await click(tab, 'Add to plan')
    await expect(tab.locator('.saving')).toHaveCount(0)
  }
  await expect(second.getByRole('alert')).toContainText('Another tab')
  await p.reload()
  await expect(row(p, 'First change')).toBeVisible()
  await expect(row(p, 'Stale change')).toHaveCount(0)
})

test('capture survives reload and converting to a task preserves the original', async ({
  page: p,
}) => {
  await fresh(p)
  await click(p, 'Quick actions')
  await click(p, 'Brain Dump')
  await p.getByLabel('Your thoughts').fill('Water plants')
  await click(p, 'Save thought')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await p.reload()
  await click(p, 'Journal')
  await click(p, 'Brain Dump')
  await p.getByText('Convert a copy').click()
  await click(p, 'Task')
  await expect(p.getByLabel('Activity name')).toHaveValue('Water plants')
  await click(p, 'Add to plan')
  await click(p, 'Today')
  await expect(row(p, 'Water plants')).toBeVisible()
  await click(p, 'Journal')
  await click(p, 'Brain Dump')
  await expect(p.getByRole('dialog')).toContainText('Water plants')
})
test('momentum ends by choice and weekly reflection saves in Journal', async ({ page: p }) => {
  await fresh(p)
  await click(p, 'Quick actions')
  await click(p, 'Just Two Minutes')
  await p.getByLabel('Tiny step').fill('Open book')
  await click(p, 'Start small')
  await expect(button(p, 'Pause')).toBeVisible()
  await p.clock.setFixedTime(at('10:07:01'))
  await click(p, 'Complete small step')
  await click(p, 'Quick actions')
  await click(p, 'Focus Rescue')
  await expect(p.getByRole('dialog')).toContainText('Open book')
  await click(p, 'Close')
  await click(p, 'Journal')
  await click(p, 'Weekly reflection')
  await p.getByLabel('What went well?').fill('Getting started')
  await click(p, 'Continue to journal')
  await click(p, 'Save note')
  await expect(p.getByText(/Getting started/).first()).toBeVisible()
})
test('ritual waits for permission', async ({ page: p }) => {
  await click(p, 'Settings')
  await p.getByRole('switch', { name: 'Transition rituals' }).click()
  await click(p, 'Today')
  await click(p, 'Start focus')
  await click(p, 'Finish')
  await click(p, 'Save progress')
  await click(p, 'Skip ritual')
  await expect(button(p, 'Pause')).toHaveCount(0)
})
test('time budget is readable at phone, tablet and desktop widths', async ({ page: p }) => {
  await click(p, 'Planner')
  await click(p, 'Time budget')
  for (const width of [320, 768, 1366]) {
    await p.setViewportSize({ width, height: 850 })
    const sheet = p.getByRole('dialog')
    await expect(sheet).toContainText('scheduled')
    expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
  await p.locator('.budgetLegend summary').filter({ hasText: 'Flexible' }).click()
  const activity = p.locator('.budgetLegend details[open] button').first()
  await expect(activity).toBeVisible()
  await p.getByLabel('Sleep', { exact: true }).fill('06:00')
  await expect(p.getByRole('dialog')).toContainText('23h awake')
  await expect(p.locator('.budgetWheel strong')).toHaveText(
    await p.locator('.budgetLegend b').last().innerText(),
  )
  await activity.click()
  await expect(p.locator('.budgetWheel')).toBeHidden()
})
test('guided companion pauses, survives reload and saves task time', async ({ page: p }) => {
  await click(p, 'Focus')
  await click(p, 'Body Double')
  await p.getByLabel('Focus on').selectOption({ label: 'Walk the dog' })
  await p.getByLabel('Companion style').selectOption('Guided')
  await p.getByLabel('Session minutes').fill('8')
  await click(p, 'Start together')
  await expect(p.locator('.presence')).toContainText('Guided')
  await p.clock.setFixedTime(at('10:07:00'))
  await click(p, 'Pause')
  await p.reload()
  await expect(p.locator('.presence')).toContainText('Guided')
  await click(p, 'Resume')
  await expect(p.locator('.presence')).toContainText('quarter')
  await click(p, 'Finish')
  await click(p, 'Save progress')
  await click(p, 'Journal')
  await expect(p.locator('main')).toContainText('2 min')
})
test('scenes load offline, audio requires interaction and partner preview is private', async ({
  page: p,
  context,
}) => {
  await p.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        document.body.dataset.audio = 'started'
      }
    }
  })
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.reload()
  await click(p, 'Start focus')
  await click(p, 'Focus')
  await click(p, 'Valley · Scenes')
  await p.locator('.roomTile.cafe').click()
  await p.getByLabel('Ambient volume').fill('0.51')
  await expect(p.locator('.scene.cafe')).toBeVisible()
  await expect(p.locator('body')).not.toHaveAttribute('data-audio', 'started')
  await p.setViewportSize({ width: 1024, height: 600 })
  await p.evaluate(() => document.fonts.ready)
  const center = (name: string) =>
    button(p, name).evaluate((el) => {
      const rect = el.getBoundingClientRect()
      return rect.y + rect.height / 2
    })
  const before = await center('Play sound')
  await click(p, 'Play sound')
  await expect(p.locator('.soundBar button')).toHaveCount(1)
  expect(await center('Stop sound')).toBe(before)
  expect(await center('Stop sound')).toBe(await center('Partner check-in'))
  await click(p, 'Stop sound')
  await expect(button(p, 'Play sound')).toBeVisible()
  await context.setOffline(true)
  await p.reload()
  await click(p, 'Focus')
  await expect(p.locator('.scene.cafe')).toBeVisible()
  await expect(p.getByLabel('Ambient volume')).toHaveValue('0.51')
  await expect(p.locator('body')).not.toHaveAttribute('data-audio', 'started')
  await click(p, 'Partner check-in')
  const preview = p.getByLabel('Message preview')
  await expect(preview).not.toHaveValue(/Walk the dog/)
  await p.getByLabel('Include activity name').check()
  await expect(preview).toHaveValue(/Walk the dog/)
  await p.getByLabel('Include activity name').uncheck()
  await expect(preview).not.toHaveValue(/Walk the dog/)
  await click(p, 'Plan a check-in reminder')
  await expect(p.getByLabel('Activity name')).toHaveValue('Check in with my partner')
})
test('empty garden grows after a logged session and fits on mobile', async ({ page: p }) => {
  await fresh(p)
  await click(p, 'Insights')
  await click(p, 'Life Balance Garden')
  await expect(p.locator('.garden > g')).toHaveCount(0)
  await click(p, 'Close')
  await click(p, 'Today')
  await click(p, '5 min')
  await p.getByRole('dialog').getByRole('button', { name: 'Start focus' }).click()
  await p.clock.setFixedTime(at('10:06:00'))
  await click(p, 'Finish')
  await click(p, 'Save progress')
  await click(p, 'Insights')
  await click(p, 'Life Balance Garden')
  await expect(p.locator('.garden > g')).toHaveCount(1)
  for (const width of [320, 768, 1366]) {
    await p.setViewportSize({ width, height: 850 })
    expect(
      await p
        .locator('.garden')
        .evaluate((el) => el.clientWidth > 200 && el.clientWidth <= innerWidth),
    ).toBe(true)
  }
})
test('quiet project focus credits the project and copies only approved text', async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await click(p, 'Planner')
  await click(p, 'Projects')
  await click(p, 'New project')
  await p.getByLabel('Project title').fill('Private sketchbook')
  await click(p, 'Save project')
  await click(p, 'Close')
  await click(p, 'Focus')
  await click(p, 'Body Double')
  await p.getByLabel('Focus on').selectOption({ label: 'Private sketchbook' })
  await click(p, 'Start together')
  await expect(p.locator('.presence')).toContainText('Quiet')
  await p.clock.setFixedTime(at('10:08:00'))
  await click(p, 'Finish')
  await p.getByLabel('Reflection (optional)').fill('Private journal content')
  await click(p, 'Save progress')
  await click(p, 'Focus')
  await click(p, 'Partner check-in')
  await p.getByRole('dialog').locator('select').selectOption({ label: 'My own words' })
  await p.getByLabel('Personal message').fill('Ready for tea')
  await p.getByLabel('Include recorded time').check()
  await click(p, 'Copy message')
  await expect(p.getByRole('dialog')).toContainText('Copied.')
  expect(await p.evaluate(() => navigator.clipboard.readText())).toBe('Time · 3 min\nReady for tea')
  await click(p, 'Close')
  await click(p, 'Planner')
  await click(p, 'Projects')
  await expect(p.locator('.project')).toContainText('3 min')
})

test('phone dialogs and offline navigation across portrait and landscape', async ({
  page: p,
  context,
}) => {
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await p.reload()
  await p.emulateMedia({ reducedMotion: 'reduce' })
  const check = async (label: string) => {
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [844, 390],
      [768, 1024],
    ]) {
      await p.setViewportSize({ width, height })
      const bad = await p.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll('dialog[open],.sheet,nav')]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => [e.tagName, e.className, e.scrollWidth, e.clientWidth]),
      )
      expect.soft(bad, label + ' ' + width).toEqual([])
    }
  }
  const sheet = async (label: string) => {
    await click(p, label)
    await expect(p.getByRole('dialog')).toBeVisible()
    await check(label)
    await p.keyboard.press('Escape')
    await expect(p.getByRole('dialog')).toHaveCount(0)
  }
  for (const name of ['Today', 'Planner', 'Focus', 'Journal', 'Insights', 'Settings']) {
    await click(p, name)
    await check(name)
    if (name === 'Today') {
      for (const label of ['Focus Rescue', 'Brain Dump', 'Just Two Minutes']) {
        await click(p, 'Quick actions')
        await sheet(label)
      }
      await sheet('Reset my day')
    }
    if (name === 'Planner') {
      await sheet('Time budget')
      await click(p, 'Projects')
      await check('Projects')
      await sheet('New project')
    }
    if (name === 'Focus') {
      await sheet('Body Double')
      await sheet('Valley · Scenes')
      await click(p, 'Play sound')
      await click(p, 'Stop sound')
    }
    if (name === 'Insights') {
      await sheet('Weekly reflection')
      await sheet('Life Balance Garden')
    }
  }
})
test('offline task, capture, edit, focus, finish and history without external traffic', async ({
  page: p,
  context,
}) => {
  const external: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(p.url()).origin)
      external.push(r.url())
  })
  await fresh(p)
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await p.reload()
  await click(p, 'Quick actions')
  await click(p, 'Brain Dump')
  await p.getByLabel('Your thoughts').fill('Offline idea')
  await click(p, 'Save thought')
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Offline task')
  await click(p, 'Add to plan')
  await row(p, 'Offline task').click()
  await click(p, 'Edit task')
  await p.getByLabel('Activity name').fill('Revised')
  await click(p, 'Save changes')
  await click(p, 'Start focus')
  await p.clock.setFixedTime(at('10:07:00'))
  await click(p, 'Finish')
  await click(p, 'Save progress')
  await p.reload()
  await expect(button(p, 'Completed · Revised')).toBeVisible()
  await click(p, 'Quick actions')
  await click(p, 'Focus Rescue')
  await expect(p.getByRole('dialog')).toContainText('Revised')
  await click(p, 'Close')
  await click(p, 'Journal')
  await click(p, 'Brain Dump')
  await expect(p.getByRole('dialog')).toContainText('Offline idea')
  await click(p, 'Close')
  await click(p, 'Insights')
  await click(p, 'Life Balance Garden')
  await expect(p.locator('.garden > g')).toHaveCount(1)
  expect(external).toEqual([])
})
test('failed writes preserve the last committed snapshot and offer recovery', async ({
  page: p,
}) => {
  await fresh(p)
  await p.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('Full', 'QuotaExceededError')
    }
  })
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Unsaved')
  await click(p, 'Add to plan')
  await expect(p.getByRole('alert')).toContainText('Storage failed')
  await expect(button(p, 'Export this copy')).toBeVisible()
  await p.reload()
  await expect(p.locator('h1')).toContainText('Chris')
  await expect(row(p, 'Unsaved')).toHaveCount(0)
})
test('unsupported notifications keep in-app reminders usable', async ({ page: p }) => {
  await p.addInitScript(() => {
    Reflect.deleteProperty(window, 'Notification')
  })
  await p.reload()
  await click(p, 'Settings')
  await expect(p.locator('main')).toContainText('Unavailable')
  await expect(button(p, 'Enable browser notifications')).toHaveCount(0)
  await click(p, 'Reminders')
  await expect(p.getByRole('dialog')).toBeVisible()
})
test('archive restores task-linked audio and photo offline with preview and cancel', async ({
  page: p,
  context,
}) => {
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext()
      await ctx.resume()
      const out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator()
      osc.connect(out)
      osc.start()
      return out.stream
    }
  })
  await click(p, 'Journal')
  await click(p, 'New entry')
  await p.getByLabel('Link to an activity').selectOption({ label: 'Walk the dog' })
  await p.getByLabel('Your thoughts').fill('Trail')
  await p.getByLabel('Photo').setInputFiles('public/icon-192.png')
  await click(p, 'Voice memo')
  await expect(button(p, 'Stop recording')).toBeVisible()
  await p.waitForTimeout(700)
  await click(p, 'Stop recording')
  await expect(p.locator('audio')).toBeVisible()
  await click(p, 'Save note')
  const media = () =>
    p
      .locator('article img, article audio')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('src')))
  await expect(p.locator('article audio')).toBeVisible()
  const original = await media()
  await click(p, 'Settings')
  const download = p.waitForEvent('download')
  await click(p, 'Export compressed backup')
  const archive = await download
  const file = await archive.path()
  await click(p, 'Delete all local data')
  await click(p, 'Erase everything')
  await click(p, 'Settings')
  await context.setOffline(true)
  const input = p.getByLabel('Import backup')
  await input.setInputFiles(file)
  await expect(p.getByRole('dialog')).toContainText('photos · 1, recordings · 1')
  await click(p, 'Go back')
  await input.setInputFiles(file)
  await click(p, 'Replace my data')
  await expect(p.locator('h1')).toContainText('Good morning')
  await p.reload()
  await click(p, 'Journal')
  await p.getByLabel('Activity history').selectOption({ label: 'Walk the dog' })
  expect(await media()).toEqual(original)
  await p.locator('article img').evaluate((i: HTMLImageElement) => i.decode())
  await p.locator('article audio').evaluate((a: HTMLAudioElement) => a.play())
  await expect
    .poll(() => p.locator('article audio').evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0)
})
test('browser alerts omit private content and do not repeat after offline reload', async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(['notifications'])
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
    ServiceWorkerRegistration.prototype.showNotification = async function (title, opts) {
      localStorage.setItem('alerts', JSON.stringify([title, opts?.body]))
      localStorage.setItem('count', String(Number(localStorage.getItem('count')) + 1))
    }
  })
  await click(p, 'Settings')
  await click(p, 'Enable browser notifications')
  await click(p, 'Today')
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Private appointment')
  await p.getByLabel('Start time').fill('10:10')
  await p.getByRole('combobox', { name: 'Reminder', exact: true }).selectOption('5')
  await click(p, 'Add to plan')
  await expect.poll(() => p.evaluate(() => localStorage.getItem('count'))).toBe('1')
  expect(await p.evaluate(() => localStorage.getItem('alerts'))).not.toContain(
    'Private appointment',
  )
  await context.setOffline(true)
  await p.reload()
  await click(p, 'Reminders')
  await expect(p.getByRole('dialog').getByText(/Private appointment/)).toHaveCount(1)
})

test('reminders catch up once offline after a simulated suspension', async ({
  page: p,
  context,
}) => {
  await fresh(p)
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Call a friend')
  await p.getByLabel('Start time').fill('10:20')
  await p.getByRole('combobox', { name: 'Reminder', exact: true }).selectOption('5')
  await click(p, 'Add to plan')
  await expect(row(p, 'Call a friend')).toBeVisible()
  await context.setOffline(true)
  await p.clock.setFixedTime(at('10:42:00'))
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await click(p, 'Reminders')
  await expect(p.getByRole('dialog').getByText(/Call a friend/)).toHaveCount(1)
  await p.reload()
  await click(p, 'Reminders')
  await expect(p.getByRole('dialog').getByText(/Call a friend/)).toHaveCount(1)
})
test('large text, focus restoration, long history and inert markup in imported notes', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 640 })
  await click(p, 'Settings')
  const snapshot = await p.evaluate(
    () =>
      new Promise<Record<string, unknown>>((resolve) => {
        const r = indexedDB.open('all-days-have-direction')
        r.onsuccess = () => {
          const get = r.result.transaction('local').objectStore('local').get('snapshot')
          get.onsuccess = () => {
            resolve(get.result.data)
            r.result.close()
          }
        }
      }),
  )
  snapshot.entries = Array.from({ length: 600 }, (_, i) => ({
    id: 'entry' + i,
    at: Date.now() - i,
    title: null,
    group: null,
    text: '<img src=x onerror=alert(1)> ' + i,
    media: [],
  }))
  await p.getByLabel('Import backup').setInputFiles({
    name: 'history.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(snapshot)),
  })
  await click(p, 'Replace my data')
  await click(p, 'Settings')
  await p.getByRole('switch', { name: 'Larger text' }).click()
  await click(p, 'Journal')
  await expect(p.locator('article')).toHaveCount(40)
  await expect(p.locator('article img')).toHaveCount(0)
  await p.getByRole('button', { name: /Show older entries/ }).click()
  await expect(p.locator('article')).toHaveCount(80)
  await click(p, 'New entry')
  await p.keyboard.press('Escape')
  await expect(button(p, 'New entry')).toBeFocused()
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('Use sample day confirms today without duplicates and works again tomorrow', async ({
  page: p,
}) => {
  await click(p, 'Sample day')
  await click(p, 'Use sample day')
  await expect(p.locator('.toast')).toContainText('already')
  await expect(p.locator('.rowInfo')).toHaveCount(7)
  await p.clock.setFixedTime(new Date('2026-12-23T10:05:00Z'))
  await p.reload()
  await click(p, 'Add task')
  await p.getByLabel('Activity name').fill('Personal appointment')
  await click(p, 'Add to plan')
  await click(p, 'Settings')
  await click(p, 'Setup & sample activities')
  await click(p, 'Use sample day')
  await expect(p.locator('.rowInfo')).toHaveCount(8)
  await p.reload()
  await expect(row(p, 'Personal appointment')).toBeVisible()
  await expect(row(p, 'Walk the dog')).toHaveCount(1)
})

test('Journal keeps its heading above the action buttons', async ({ page: p }) => {
  await click(p, 'Journal')
  await p.evaluate(() => document.fonts.ready)
  for (const width of [1024, 768, 390, 320, 1440]) {
    await p.setViewportSize({ width, height: 600 })
    const layout = await p.locator('.journal .heading').evaluate((header) => {
      const title = header.querySelector('h1')!
      const subtitle = header.querySelector('p')!
      return {
        singleLine: title.offsetHeight < 2 * parseFloat(getComputedStyle(title).fontSize),
        below:
          header.querySelector('.actions')!.getBoundingClientRect().top >=
          subtitle.getBoundingClientRect().bottom,
        fits: header.scrollWidth <= header.clientWidth,
      }
    })
    expect(layout, String(width)).toEqual({ singleLine: true, below: true, fits: true })
  }
})

test('Today actions share one row and equal dimensions', async ({ page }) => {
  const buttons = page.locator('.welcome .actions button:not(.quickActions)')
  await expect(buttons).toHaveCount(3)
  for (const width of [320, 375, 393, 430, 620, 621, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.evaluate(() => document.fonts.ready)
    const sizes = await buttons.evaluateAll((nodes) =>
      nodes.map((node) => {
        const { width, height, top } = node.getBoundingClientRect()
        return { width, height, top, fits: node.scrollWidth <= node.clientWidth }
      }),
    )
    for (const size of sizes) {
      expect(Math.abs(size.width - sizes[0].width), String(width)).toBeLessThan(1)
      expect(size.top).toBe(sizes[0].top)
      expect(size.height).toBe(sizes[0].height)
      expect(size.fits, String(width)).toBe(true)
    }
  }
})
