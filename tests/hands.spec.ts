import { test, expect } from '@playwright/test'
import { completeSteps, quick, type Step } from '../src/ui/chapters'
import { readFileSync } from 'node:fs'
const destinations: Record<string, string> = {
  fast:'Quick focus',favorites:'My Favorites',repeat:'Add task',milestones:'New project',mealPlan:'Meal Schedule',beginFocus:'Quick focus',noteText:'New journal entry',foodJournal:'Food Journal',mealSummary:'Nourish Insights',
  nourish10:'Nourish',yours10:'Make ADHD Yours',
  voice9:"Voice Assistants & Connections",alexa9:"Alexa Shopping Assistant",siri9:"Siri Shopping Assistant",errands9:"Voice-Powered Errands",groceries9:"Talk It Out",connected9:"Connected Shopping",
  pins8:'My Favorites',return8:'Gentle Comeback',feedback8:'Report a Problem',calendar8:'Apple Calendar',sync8:'Sync & Devices',
  talk: 'Talk It Out',
  transcript: 'Talk It Out',
  organize: 'Talk It Out',
  proposal: 'Talk It Out',
  approve: 'Talk It Out',
  glance: 'At a Glance',
  current7: 'At a Glance',
  next7: 'At a Glance',
  'view-startup': 'Always in View',
  'view-names': 'Always in View',
  back7: 'At a Glance',
  stuck: 'Friction Detective',
  supply: 'Friction Detective',
  whatif: 'What-If Machine',
  ready: 'Mission Ready',
  checkReady: 'Mission Ready',
  resumeDinner: 'Memory Bridge',
  safety: 'The Safety Net',
  quick: 'Quick actions',
  timeline: 'Today’s activities',
  decide: 'Help Me Decide',
  Week: 'Weekly planner',
  add: 'Add task',
  task: 'Add task',
  Fixed: 'Add task',
  minutes: 'Add task',
  priority: 'Add task',
  steps: 'Add task',
  submitTask: 'Practice only',
  budget: 'Time budget',
  reset: 'Reset my day',
  simplify: 'Simplify My Day',
  errands: 'Smart Errand Bundling',
  newTrip: 'Plan outing',
  'Outing name': 'Plan outing',
  store: 'Plan outing',
  line0: 'Plan outing',
  line1: 'Plan outing',
  saveTrip: 'Shopping Trip',
  savedTrips: 'Smart Errand Bundling',
  reopen: 'Shopping Trip',
  editLists: 'Plan outing',
  focus: 'Quick focus',
  focusTime: 'Quick focus',
  rooms: 'Focus environments',
  body: 'Body Double',
  rescue: 'Focus Rescue',
  momentum: 'Just Two Minutes',
  waiting: 'I Have a Few Minutes',
  projects: 'Projects',
  project: 'New project',
  projectName: 'New project',
  maps: 'Adventure Map',
  archive: 'Projects',
  dump: 'Brain Dump',
  reflect: 'Weekly reflection',
  journey: 'My Journey',
  wins: 'Little Wins Vault',
  letters: 'Future Me',
  chapters: 'Your Life in Chapters',
  energy: 'Check your energy',
  life: 'My Life',
  compass: 'Life Compass',
  garden: 'Life Balance Garden',
  lab: 'Habit Laboratory',
  routines: 'Routine Builder',
  playbook: 'My Personal Playbook',
  manual: 'My Personal Operating Manual',
  people: 'Connection Keeper',
  range: 'Explore Insights',
  logged: 'Explore Insights',
  category: 'Explore Insights',
  Auto: 'Appearance',
  categories: 'Practice categories',
  news: "What's New",
}
for (const [width, height, short] of [
  [390, 844, false],
  [1024, 437, false],
  [320, 568, true],
] as const) {
  test('hands-on actions stay on the current step at ' + width, async ({ page: p }) => {
    test.setTimeout(210000)
    await p.setViewportSize({ width, height })
    await p.emulateMedia({ reducedMotion: 'reduce' })
    const hit = (name: string) => p.getByRole('button', { name, exact: true }).click()
    const errors: string[] = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto('/')
    const backup = async () => {
      await hit('Settings')
      const file = p.waitForEvent('download')
      await hit('Export backup')
      const { learn, tour6, exportedAt, ...data } = JSON.parse(
        readFileSync(await (await file).path(), 'utf8'),
      )
      return data
    }
    if (width === 1024) {
      await hit('Settings')
      await hit('Dark')
    }
    const before = await backup()
    await hit('Show Me Around')
    await p.getByRole('checkbox', { name: 'Hands-on practice' }).check()
    await hit(short ? 'Quick Tour' : 'Complete Guided Tour')
    const path:Step[] = short ? quick : completeSteps
    for (const [i, s] of path.entries()) {
      const key = s.target
      const ring = p.locator('.tourRing')
      await expect(p.locator('.tour h3')).toHaveText(s.title)
      const current = 'Step ' + (i + 1) + ' of ' + path.length
      await expect(p.locator('.coachFoot')).toContainText(current)
      if (short) {
        await expect(ring).toBeVisible()
        await expect(ring).toBeDisabled()
        await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', key)
      } else if (!s.practice) {
        await expect(p.locator('.tourTarget'),s.title).toHaveAttribute('data-guide',key)
        await expect(ring,s.title).toBeVisible()
        await expect(ring).toBeDisabled()
        await expect(p.locator('#tourCopy')).toContainText('Read only')
      } else {
        await expect(ring).toBeEnabled()
        if (width === 1024) await ring.click()
        else await ring.tap()
        if (key === 'check-product01') {
          await expect(p.locator('.tourTarget input')).toBeChecked()
          await ring.click()
          await expect(p.locator('.tourTarget input')).not.toBeChecked()
        } else {
          const dialog = p.locator('dialog[data-practice]')
          const expected =
            key === 'add' && s.page === 'Journal' ? 'New journal entry' : key==='nourish10'?({'Meal Scheduling':'Meal Schedule','Shopping ingredients':'Nourish settings','Food Journal':'Food Journal','Mindful Eating':'Mindful Eating','Food & Mood':'Food & Mood','Optional nutrition':'Optional nutrition','Voice Food Logging':'Voice Food Logging'} as Record<string,string>)[s.title]??'Nourish':destinations[key]
          expect(expected, key).toBeTruthy()
          await expect(dialog, key).toHaveAttribute('aria-label', expected)
          const returnButton = dialog.getByRole('button', { name: 'Return to tour' })
          await expect(dialog.locator(".practiceBack")).toHaveCSS("text-decoration-line", "underline")
          await expect(returnButton).toBeVisible()
          await expect(returnButton).toHaveCSS('border-top', '2px solid rgb(255, 218, 142)')
          await expect(returnButton).toHaveCSS('box-shadow', /24px/)
          if (key === 'quick') {
            await dialog.getByRole('button', { name: 'Focus Rescue' }).click()
            await expect(dialog).toHaveAttribute('aria-label', 'Focus Rescue')
          }
          if (key === 'steps') await expect(dialog.getByPlaceholder('Small step')).toBeFocused()
          if (key === 'store')
            await expect(dialog.getByLabel('Destination', { exact: true })).toBeFocused()
          if (key === 'line0' || key === 'line1') {
            const store = dialog
              .locator('section')
              .filter({ hasText: key === 'line0' ? 'Walmart' : 'Big Y' })
            const item = store.getByLabel('Shopping item').last()
            await expect(item).toBeFocused()
            await item.fill('Practice only')
          }
          if (
            ['task', 'minutes', 'priority', 'projectName', 'Outing name', 'focusTime'].includes(key)
          ) {
            const field = dialog.locator('[data-guide="' + key + '"] :is(input,select)')
            await expect(field).toBeFocused()
            if (key === 'task') await field.fill('Temporary task')
          }
          if (key === 'saveTrip') await expect(dialog).toContainText('Shopping Trip saved')
          if (key === 'Fixed' || key === 'Auto')
            await expect(dialog.locator('[data-guide="' + key + '"]')).toHaveAttribute(
              'aria-pressed',
              'true',
            )
          if (key === 'archive') await expect(dialog).toContainText('No archived projects')
          if (key === 'range') await dialog.getByLabel('Date range').selectOption('14')
          if (key === 'energy') await dialog.locator('[data-guide=energy] button').first().click()
          if (key === 'news') await expect(dialog.locator('.discovery')).toHaveCount(43)
          if (key === 'newTrip') await dialog.getByLabel('Outing name').fill('Trial trip')
          if (key === 'timeline') await p.keyboard.press('Escape')
          else await dialog.getByRole('button', { name: 'Return to tour' }).click()
        }
        await expect(p.locator('.coachFoot')).toContainText(current)
        if (key === 'check-product01') await expect(ring).toBeFocused()
        else await expect(p.locator('.tour h3')).toBeFocused()
      }
      if (!short) {
        await expect(p.locator('nav [aria-current=page]')).toHaveText(s.page)
        await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide',key)
      }
      console.log(width, i + 1, key)
      await p.locator('.coachActions .primary').click()
    }
    if (!short) await hit('Explore More Features')
    if (short) {
      await hit('Go to Today')
      await expect(p.locator('[data-guide=timeline]')).toBeVisible()
      await hit('Show Me Around')
    }
    await expect(
      p.getByText(short ? 'Quick Tour complete' : 'Complete Guided Tour complete'),
    ).toBeVisible()
    expect(await backup()).toEqual(before)
    expect(errors).toEqual([])
  })
}
test.use({ hasTouch: true })
