// npm run build, then node tests/restart.mjs [previous build directory]
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync, readFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
const profile = mkdtempSync(join(tmpdir(), 'direction-qa-'))
let old = true
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (!/^\/ADHD\/(assets\/)?[a-zA-Z0-9_.-]*$/.test(path) || path.includes('..')) {
    res.writeHead(404).end()
    return
  }
  const name = path.slice(6) || 'index.html'
  const file = join(old && process.argv[2] ? process.argv[2] : 'dist', name)
  if (!existsSync(file)) {
    res.writeHead(404).end()
    return
  }
  const type = {
    js: 'text/javascript',
    html: 'text/html',
    webmanifest: 'application/manifest+json',
    css: 'text/css',
    svg: 'image/svg+xml',
    woff2: 'font/woff2',
    png: 'image/png',
    webp: 'image/webp',
  }[name.split('.').pop()]
  res.setHeader('Content-Type', type || 'text/plain')
  res.setHeader('Cache-Control', 'no-store')
  const bytes = readFileSync(file)
  res.end(
    old && !process.argv[2] && name === 'sw.js'
      ? bytes.toString().replace(/version="[a-f0-9]+"/, 'version="prior"')
      : bytes,
  )
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port + '/ADHD/'
const launch = () =>
  chromium.launchPersistentContext(profile, {
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
let ctx
try {
  ctx = await launch()
  let p = ctx.pages()[0]
  const click = (name) => p.getByRole('button', { name, exact: true }).click({ timeout: 7000 })
  const scope = () => p.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  const read = () =>
    p.evaluate(
      () =>
        new Promise((resolve) => {
          const req = indexedDB.open('all-days-have-direction')
          req.onsuccess = () => {
            const db = req.result
            const q = db.transaction('local').objectStore('local').get('snapshot')
            q.onsuccess = () => {
              resolve(q.result.data)
              db.close()
            }
          }
        }),
    )
  await p.goto(url)
  assert.equal(await scope(), url)
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  if (process.argv.includes('--nourish')) {
    await click('Settings')
    await click('Nourish')
    await click('Nourish settings')
    await p.getByRole('switch', {name:'Food & Mood prompts'}).click()
    await p.getByRole('switch', {name:'Show calories'}).click()
    await click('Close')
    await click('Quick Add Food')
    await p.getByLabel('Food name').fill('Old library oats')
    await p.getByLabel('Mood before').fill('Calm')
    await p.getByLabel('Calories',{exact:true}).fill('130')
    await click('Save meal')
    await p.getByRole('dialog',{name:'Food Journal'}).waitFor()
    await p.reload()
  }
  // Optional when the previous build has Stage 5 Smart Errand Bundling.
  const shopping = process.argv.includes('--shopping')
  if (shopping) {
    await click('Planner')
    await click('Smart Errand Bundling')
    for (const [store, list] of [
      ['Walmart', 'Dog food, Paper towels, Laundry detergent'],
      ['Big Y', 'Milk, Eggs, Bread, Vegetables'],
    ]) {
      await click('New errand')
      await p.getByLabel('Errand name').fill(store)
      await p.getByLabel('Destination').fill(store)
      await p.getByLabel('Shopping list').fill(list)
      await click('Save errand')
    }
    await click('New outing')
    await p.getByLabel('Outing name').fill('Shopping Trip')
    for (const store of ['Walmart', 'Big Y']) {
      await p.getByRole('switch', { name: new RegExp(store) }).click()
    }
    await click('Save outing')
    await p
      .locator('.routeList')
      .getByText(/Dog food/)
      .waitFor()
    await p.reload()
    await click('Planner')
    await click('Smart Errand Bundling')
    await p.getByRole('button', { name: /Shopping Trip/ }).click()
    await p.locator('.routeList').getByText(/Eggs/).waitFor()
    await p.reload()
  }
  await click('Journal')
  await click('New entry')
  await p.getByLabel('Your thoughts').fill('Private restart test')
  await p.getByLabel('Photo').setInputFiles('public/icon-192.png')
  await click('Save note')
  await click('Today')
  await click('Start focus')
  await click('Pause')
  await p.getByRole('button', { name: 'Resume' }).waitFor()
  const saved = await read()
  if (process.argv.includes('--nourish')) {
    assert.equal(saved.nourish.meals[0].mood,'Calm')
    assert.equal(saved.nourish.meals[0].foods[0].Calories,'130')
    assert.equal(saved.yours.options.mood,true)
  }
  assert.equal(saved.timer.running, null)
  assert.ok(saved.entries[0].media[0].data)
  const cache = await p.evaluate(async () => (await caches.keys())[0])
  old = false
  await p.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update()
  })
  const eventually = async (query) => {
    for (let n = 0; n < 100; n++) {
      if (await query()) return
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    throw Error('Timed out ' + query)
  }
  await eventually(() =>
    p.evaluate(async () => (await navigator.serviceWorker.ready).waiting?.state === 'installed'),
  )
  await p.close()
  // Allow the waiting worker to activate before opening another controlled page.
  // A new client opened immediately can keep the prior version in use.
  if (shopping) await new Promise((resolve) => setTimeout(resolve, 1000))
  p = await ctx.newPage()
  await p.goto(url)
  await eventually(() => p.evaluate(async (key) => !(await caches.keys()).includes(key), cache))
  await p.getByRole('button', { name: 'Resume' }).waitFor()
  await ctx.close()
  ctx = await launch()
  p = ctx.pages()[0]
  await p.goto(url)
  await p.getByRole('button', { name: 'Resume' }).waitFor()
  await eventually(() => p.evaluate(async (key) => !(await caches.keys()).includes(key), cache))
  assert.deepEqual(await read(), saved)
  assert.equal(await scope(), url)
  const entries = await p.evaluate(
    async () =>
      await Promise.all(
        (await caches.keys()).map(async (k) =>
          (await (await caches.open(k)).keys()).map((r) => r.url),
        ),
      ),
  )
  console.log(
    await p.evaluate(() => caches.keys()),
    entries.map((e) => e.length),
    cache,
  )
  assert.equal(entries.length, 1)
  assert.ok(entries[0].every((x) => x.startsWith(url) && !x.includes('?')))
  await ctx.setOffline(true)
  await p.reload()
  await click('Journal')
  await p.locator('article img').evaluate((img) => img.decode())
  assert.deepEqual(await read(), saved)
  if (shopping) {
    await click('Planner')
    await click('Smart Errand Bundling')
    await p.getByRole('button', { name: /Shopping Trip/ }).click()
    await p
      .locator('.routeList')
      .getByText(/Dog food/)
      .waitFor()
    await p
      .locator('.routeList')
      .getByText(/Vegetables/)
      .waitFor()
    await click('Edit shopping lists')
    await p.getByRole('button', { name: 'Add item', exact: true }).first().click()
    await p.getByLabel('Shopping item').fill('Dog treats')
    await click('Save outing')
    await p.getByRole('checkbox', { name: 'Dog treats' }).waitFor()
    await p.reload()
    await p.locator('h1').waitFor()
    const updated = await read()
    assert.deepEqual(updated.journey.errands, saved.journey.errands)
    const [trip] = updated.journey.outings
    assert.equal(trip.items[0].stop, trip.stops[0])
    assert.equal(trip.items[0].name, 'Dog treats')
    const { items, ...prior } = trip
    const { items: oldItems = [], ...before } = saved.journey.outings[0]
    assert.deepEqual(oldItems, [])
    assert.equal(items.length, 1)
    assert.deepEqual(prior, before)
    console.log('PASS · old trip and shopping notes preserved through offline checklist edit')
  }
  console.log(
    'PASS · persistent Chromium restart, waiting update, cache retirement, /ADHD/ scope, unchanged snapshot and offline image',
  )
} finally {
  await ctx?.close()
  server.close()
}
