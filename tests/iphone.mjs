// Serve only files from the copied Xcode bundle via a synthetic origin.
// No network, Apple services or physical location are involved.
import { chromium, expect } from '@playwright/test'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const root = resolve('ios/App/App/public')
const b = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: 'reduce',
  hasTouch: true,
})
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const button = (name) => p.getByRole('button', { name, exact: true })
const hit = (name) => button(name).click()
p.setDefaultTimeout(9000)
const dir = 'test-results-iphone'
mkdirSync(dir, { recursive: true })
const shot = async (name) => {
  await p.waitForTimeout(300)
  await p.screenshot({ path: dir + '/' + name + '.png' })
}
await p.route('**/*', (route) => {
  const url = new URL(route.request().url()),
    file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
  if (url.origin !== 'https://bundle.invalid' || !file.startsWith(root + '/') || !existsSync(file)) {
    errors.push(url.href)
    return route.abort()
  }
  return route.fulfill({ path: file })
})
await p.addInitScript(() => {
  window.webkit = { messageHandlers: { bridge: {} } }
  const names = [
    'calendar',
    'status',
    'authorize',
    'settings',
    'locate',
    'companion',
    'protect',
    'suggest',
    'exportFile',
    'reconcile',
    'addListener',
    'removeListener',
  ]
  const access = {
    notifications: 'Not requested',
    location: 'Not requested',
    group: true,
    live: true,
    model: true,
    locked: false,
    regions: true,
    microphone: 'Not requested',
  }
  window.fake = { access, log: [], listeners: {}, pending: [] }
  window.Capacitor = {
    PluginHeaders: [
      {
        name: 'Direction',
        methods: names.map((name) => ({ name, rtype: name === 'addListener' ? 'callback' : 'promise' })),
      },
    ],
    nativeCallback: (_, name, args, cb) => {
      window.fake.listeners[args.eventName] = cb
      return args.eventName
    },
    nativePromise: async (_, name, args) => {
      const f = window.fake
      f.log.push(name)
      if (name === 'calendar') {
        if (!f.allowCalendar) throw Error('Access denied')
        const start = Date.now()
        const event = {id:'a',start,end:start+60000,title:'Private event',allDay:false,busy:true}
        return {sources:[{id:'test',name:'Family calendar'}],events:args.ids.includes('test')?[event,event]:[]}
      }
      if (name === 'status') return { ...access }
      if (name === 'authorize') access.notifications = 'Allowed'
      if (name === 'reconcile') {
        f.pending = args.requests
        return { count: f.pending.length }
      }
      if (name === 'companion') {
        f.card = args
        return { message: '' }
      }
      if (name === 'protect') {
        if (f.cancelLock) throw Error('Authentication canceled')
        access.locked = args.enabled
        return
      }
      if (name === 'suggest') {
        if (f.modelError) throw Error('Unavailable')
        f.modelInput = args
        return { text: f.response ?? 'Fill water bottle' }
      }
      if (name === 'exportFile') {
        f.exported = args.base64
        return { completed: true }
      }
      if (name === 'locate') {
        if (f.deny) {
          access.location = 'Denied'
          throw Error('Denied')
        }
        access.location = 'Allowed'
        return { latitude: 41.1, longitude: -72.1, accuracy: 20 }
      }
    },
  }
})
try {
  if(process.env.CHECK_SIM_SCRIPT){
    const harness=readFileSync('ios/Tests/shopping.js','utf8')
    for(const phase of ['create','edit','verify']){
      await p.goto('https://bundle.invalid/')
      await expect(button('Quick actions')).toBeVisible()
      const result=await p.evaluate('(async (phase)=>{'+harness+'})('+JSON.stringify(phase)+')')
      expect(result).toBe('PASS '+phase+' seven items, plans and focus checks')
      console.log('Chromium harness only',result)
      await p.goto('about:blank')
    }
    expect(errors).toEqual([])
  } else {
  await p.goto('https://bundle.invalid/')
  await expect(button('Quick actions')).toBeVisible()
  console.log('Synthetic first render ms', await p.evaluate(() => Math.round(performance.now())))
  await expect(p.locator('.timelineRow')).toHaveCount(0)
  expect(await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0)
  await hit('Settings')
  await expect(p.getByText('Notifications · Not requested')).toBeVisible()
  await p.locator('[data-guide="permissions"]').scrollIntoViewIfNeeded()
  await shot('permissions')
  expect(await p.evaluate(()=>window.fake.log.includes('calendar'))).toBe(false)
  await hit('Apple Calendar')
  await hit('Connect Apple Calendar')
  await expect(p.getByText(/Calendar unavailable/)).toBeVisible()
  await p.evaluate(()=>window.fake.allowCalendar=true)
  await hit('Connect Apple Calendar')
  await p.getByLabel('Family calendar').check()
  await expect(p.getByText(/1 appointment in/)).toBeVisible()
  await hit('Close')
  await hit('Planner')
  await expect(p.locator('.dayDetail .calendarEvent')).toHaveCount(1)
  await expect(p.locator('.dayDetail .calendarEvent')).toContainText('Busy')
  await hit('Settings')
  await hit('Apple Calendar')
  await p.getByRole('switch',{name:'Show event titles in Planner'}).click()
  await hit('Close')
  await hit('Planner')
  await expect(p.locator('.dayDetail .calendarEvent')).toContainText('Private event')
  await hit('Settings')
  await hit('Apple Calendar')
  await hit('Disconnect Apple Calendar')
  await hit('Close')
  await hit('Planner')
  await expect(p.locator('.dayDetail .calendarEvent')).toHaveCount(0)
  await hit('Settings')
  console.log('PASS synthetic calendar permission, selection, privacy and disconnect')
  await hit("What's New")
  for (const phrase of [
    'How do I add a widget?',
    'How do I turn on Face ID?',
    "Why isn't Apple Intelligence available?",
    'Where are my notifications?',
    'How do I use Siri with ADHD?',
  ]) {
    await p.getByLabel('Find a feature').fill(phrase)
    await expect(p.getByText('iPhone preview · Device testing pending')).toBeVisible()
  }
  await p.getByLabel('Find a feature').fill('')
  await hit('Using ADHD on Your iPhone')
  for (const target of [
    'permissions',
    'nativeAlerts',
    'newTrip',
    'store',
    'saveTrip',
    'location-demo0',
    'locate',
    'radius',
    'arrival',
    'savePoint',
    'arrivalSwitch',
    'openSettings',
    'talk',
    'glance',
    'export',
  ]) {
    await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', target)
    await expect(p.locator('.tourRing')).toBeVisible()
    if (target === 'arrival') await shot('tutorial')
    if (target !== 'export') {
      await p.locator('.tourRing').click()
      await expect(p.locator('dialog[data-practice]')).toBeVisible()
      if (target === 'locate' || target === 'nativeAlerts' || target === 'openSettings')
        await p.locator('dialog[data-practice] [data-guide="' + target + '"]').click()
      await hit('Return to tour')
    }
    await p.locator('.coachActions .primary').click()
  }
  for (const [name, targets] of [
    [
      'Make the Most of Your iPhone',
      'homeWidget homeWidget homeWidget liveFocus liveFocus shortcuts onDevice onDevice appLock openSettings nativeAlerts arrivalSwitch export permissions',
    ],
    ['From Siri to Your Lock Screen', 'shortcuts focusTime liveFocus liveFocus glance focus liveFocus'],
  ]) {
    await hit('Settings')
    await hit("What's New")
    await hit(name)
    for (const target of targets.split(' ')) {
      await expect(p.locator('.tourTarget')).toHaveAttribute('data-guide', target)
      await expect(p.locator('.tourRing')).toBeVisible()
      if (target !== 'export') {
        await p.locator('.tourRing').click()
        await expect(p.locator('dialog[data-practice]')).toBeVisible()
        if (target === 'appLock') await p.locator('dialog[data-practice] [data-guide="appLock"]').click()
        await hit('Return to tour')
      }
      await p.locator('.coachActions .primary').click()
    }
  }
  expect(
    await p.evaluate(() =>
      window.fake.log.filter((x) =>
        ['authorize', 'settings', 'locate', 'protect', 'suggest'].includes(x),
      ),
    ),
  ).toEqual([])
  console.log('36 steps and practice safe')
  await hit('Settings')
  await hit('Enable iPhone Reminders')
  await expect(button('Disable iPhone reminders')).toBeVisible()
  await hit('Planner')
  await hit('Smart Errand Bundling')
  await hit('New shopping trip')
  await p.getByLabel('Outing name').fill('Grocery trip')
  for (const [store, product] of [
    ['Walmart', ['Dog food', 'Paper towels', 'Laundry detergent']],
    ['Big Y', ['Milk', 'Eggs', 'Bread', 'Vegetables']],
  ]) {
    await hit('Add destination')
    await p.getByLabel('Destination', { exact: true }).last().fill(store)
    for (const name of product) {
      await button('Add item').last().click()
      await p.getByLabel('Shopping item', { exact: true }).last().fill(name)
    }
  }
  await hit('Save outing')
  await button('Use My Location').first().click()
  await p.evaluate(() => (window.fake.deny = true))
  await hit('Use My Location')
  await expect(p.getByText(/No current location/)).toBeVisible()
  await p.evaluate(() => (window.fake.deny = false))
  await hit('Use My Location')
  await expect(p.getByText(/41.10000/)).toBeVisible()
  await p.getByRole('switch', { name: 'Remind Me When I Arrive' }).check()
  await shot('review')
  expect(await p.evaluate(() => window.fake.pending)).toEqual([])
  await hit('Confirm and save destination')
  await expect.poll(() => p.evaluate(() => window.fake.pending.length)).toBe(1)
  const pending = await p.evaluate(() => window.fake.pending[0])
  expect(pending.body).not.toContain('Walmart')
  await p.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
  await hit('Close')
  await hit('Close')
  await hit('Settings')
  const master = p.getByRole('switch', { name: 'Allow arrival reminders for confirmed stops' })
  await master.uncheck()
  await expect.poll(() => p.evaluate(() => window.fake.pending.length)).toBe(0)
  await hit('Review location · Walmart')
  await expect(p.getByText(/Arrivals are paused/)).toBeVisible()
  await expect(button('Confirm and save destination')).toBeDisabled()
  await p.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
  await master.check()
  await expect.poll(() => p.evaluate(() => window.fake.pending.length)).toBe(1)
  await p.reload()
  await p.evaluate(() => {
    const f = window.fake
    f.access.notifications = 'Allowed'
    f.access.location = 'Allowed'
  })
  await p.waitForFunction(() => window.fake.listeners.wake)
  await p.evaluate(() => window.fake.listeners.wake({}))
  await expect.poll(() => p.evaluate(() => window.fake.pending.length)).toBe(1)
  await p.evaluate((route) => window.fake.listeners.open({ route }), pending.route)
  await expect(p.getByRole('dialog', { name: 'Grocery trip' })).toBeVisible()
  await shot('shopping')
  await hit('Review saved location')
  await hit('Remove saved location and reminder')
  await expect.poll(() => p.evaluate(() => window.fake.pending.length)).toBe(0)
  await p.reload()
  await hit('Settings')
  await hit('Export backup')
  await p.waitForFunction(() => window.fake.exported)
  const data = Buffer.from(await p.evaluate(() => window.fake.exported), 'base64')
  expect(JSON.parse(data).journey.outings[0].items).toHaveLength(7)
  await p
    .locator('input[type=file]')
    .last()
    .setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: data })
  await hit('Replace my data')
  await expect(button('Quick actions')).toBeVisible()
  await hit('Settings')
  await expect(button('Enable iPhone Reminders')).toBeVisible()
  await p.evaluate(() => window.fake.listeners.open({route:'shopping9:'+JSON.stringify({action:'add',value:'Apples'})}))
  await expect(p.getByRole('dialog',{name:'Shopping review'})).toBeVisible()
  await expect(p.getByLabel('Name',{exact:true})).toHaveValue('Apples')
  await p.keyboard.press('Escape')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await p.evaluate(() => window.fake.listeners.open({ route: 'add:Buy dog food' }))
  await expect(p.locator('[data-guide="task"] input')).toHaveValue('Buy dog food')
  await hit('Add to plan')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await hit('Settings')
  await p.evaluate(() => (window.fake.cancelLock = true))
  await hit('Enable planner lock')
  await expect(p.getByText(/Lock unchanged/)).toBeVisible()
  await p.evaluate(() => (window.fake.cancelLock = false))
  await hit('Enable planner lock')
  await hit('Turn off planner lock')
  await p.getByRole('switch', { name: 'Share a summary with widgets' }).check()
  await p.getByRole('switch', { name: 'Show focus as a Live Activity' }).check()
  await hit('Enable iPhone Reminders')
  await expect(button('Disable iPhone reminders')).toBeVisible()
  await p.clock.setFixedTime(new Date('2026-12-24T10:00:00'))
  await hit('Today')
  await p.evaluate(() => window.fake.listeners.open({ route: 'start:25' }))
  await expect(p.getByLabel('Minutes', { exact: true })).toHaveValue('25')
  await p.getByPlaceholder('Quick focus').fill('Study')
  await p.getByRole('dialog').getByRole('button', { name: 'Start focus' }).click()
  const finishing = () =>
    p.evaluate(() => window.fake.pending.filter((x) => x.id.startsWith('finish-')).length)
  await expect.poll(finishing).toBe(1)
  await hit('Today')
  await hit('Quick actions')
  await hit('At a Glance')
  await p.clock.setFixedTime(new Date('2026-12-24T10:03:00'))
  await p.evaluate(() => window.fake.listeners.wake({}))
  await expect(p.locator('.clock7')).toHaveText('22:00')
  await expect
    .poll(() => p.evaluate(() => !!window.fake.card.finish && !!window.fake.card.session))
    .toBe(true)
  await hit('Pause focus')
  await expect.poll(finishing).toBe(0)
  await expect.poll(() => p.evaluate(() => window.fake.card.paused)).toBe(1320)
  await hit('Resume focus')
  await expect.poll(finishing).toBe(1)
  await p.evaluate(() => window.fake.listeners.open({ route: 'talk' }))
  await p.getByLabel('Your thoughts').fill('Fill my bottle')
  await hit('Suggest steps on device')
  await expect(button('Review as tasks')).toBeVisible()
  await hit('Discard suggestion')
  await expect(p.getByLabel('Your thoughts')).toHaveValue('Fill my bottle')
  expect(await p.evaluate(() => window.fake.modelInput)).toEqual({
    mode: 'capture',
    text: 'Fill my bottle',
  })
  await p.evaluate(() => (window.fake.modelError = true))
  await hit('Suggest steps on device')
  await expect(p.getByText(/On-device suggestions unavailable/)).toBeVisible()
  await expect(p.getByLabel('Your thoughts')).toHaveValue('Fill my bottle')
  await p.evaluate(() => {
    window.fake.access.model = false
    window.fake.listeners.wake({})
  })
  await expect(button('Suggest steps on device')).toHaveCount(0)
  await expect(button('Organize My Thoughts')).toBeEnabled()
  await p.evaluate(() => {
    window.fake.access.model = true
    window.fake.modelError = false
    window.fake.listeners.wake({})
  })
  await hit('Suggest steps on device')
  await hit('Review as tasks')
  await expect(p.locator('[data-guide="approve"]')).toBeVisible()
  expect(errors).toEqual([])
  console.log(
    'PASS empty launch, no SW, permissions, denial, fix, confirmation, restart, tap, removal, backup and restore',
  )
  }
} catch (e) {
  console.log(errors, await p.evaluate(() => window.fake?.log.slice(-15)))
  await shot('failure')
  throw e
} finally {
  await b.close()
}
