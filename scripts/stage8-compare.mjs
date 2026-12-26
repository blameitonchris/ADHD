// Usage: node scripts/stage8-compare.mjs /path/to/baseline/dist
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
if (!process.argv[2]) throw new Error('Supply the baseline dist directory')
const browser = await chromium.launch({
  executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
})
const servers = []
async function trial(port) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(8000)
  const hit = (name) => p.getByRole('button', { name, exact: true }).click()
  const start = performance.now()
  await p.goto('http://127.0.0.1:' + port + '/')
  await p.locator('.welcome').waitFor()
  const cold = performance.now() - start
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
    await document.fonts.ready
  })
  const stats = await p.evaluate(() => ({
    js: performance
      .getEntriesByType('resource')
      .filter((r) => r.name.endsWith('.js') && !r.name.endsWith('sw.js'))
      .reduce((s, r) => s + r.decodedBodySize, 0),
    heap: performance.memory?.usedJSHeapSize,
  }))
  let t = performance.now()
  await hit('Planner')
  await p.locator('.planner').waitFor()
  const planner = performance.now() - t
  t = performance.now()
  await hit('Smart Errand Bundling')
  await p.getByRole('dialog').waitFor()
  const errands = performance.now() - t
  await hit('Close')
  await p.context().setOffline(true)
  t = performance.now()
  await p.reload()
  await p.locator('.welcome').waitFor()
  const offline = performance.now() - t
  t = performance.now()
  await hit('Show Me Around')
  await p.locator('.learnHero').waitFor()
  const guide = performance.now() - t
  await p.close()
  return { ...stats, cold, planner, errands, offline, guide }
}
try {
  for (const [i, dir] of [process.argv[2], 'dist'].entries())
    servers.push(
      await preview({
        build: { outDir: resolve(dir) },
        preview: { host: '127.0.0.1', port: 4198 + i, strictPort: true },
      }),
    )
  const rows = [[], []]
  for (let pair = 0; pair < 10; pair++) {
    for (const i of pair % 2 ? [1, 0] : [0, 1]) {
      const row = await trial(4198 + i)
      rows[i].push(row)
    }
  }
  const median = (series) =>
    Object.fromEntries(
      Object.keys(series[0]).map((k) => {
        const values = series.map((x) => x[k]).sort((a, b) => a - b)
        return [k, Math.round((values[4] + values[5]) / 2)]
      }),
    )
  console.log(
    JSON.stringify({ baseline: median(rows[0]), stage8: median(rows[1]), trials: rows }, null, 2),
  )
} finally {
  await browser.close()
  await Promise.all(servers.map((s) => s.close()))
}
