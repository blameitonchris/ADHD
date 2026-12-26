// Run only against a disposable local Firefox WebDriver BiDi test profile.
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const ws = new WebSocket('ws://127.0.0.1:9618/session')
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})
let id = 0
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id
    ws.onmessage = (msg) => {
      const x = JSON.parse(msg.data)
      if (x.id === n) x.error ? reject(new Error(x.message)) : resolve(x.result)
    }
    ws.send(JSON.stringify({ method, params, id: n }))
  })
try {
  const session = await send('session.new', { capabilities: {} })
  console.log(session.capabilities.browserName, session.capabilities.browserVersion)
  const { context } = await send('browsingContext.create', { type: 'tab' })
  await send('browsingContext.setViewport', { context, viewport: { width: 1024, height: 437 } })
  const read = async (expression) => {
    const r = await send('script.evaluate', { target: { context }, expression, awaitPromise: true })
    if (r.type !== 'success') throw Error(r.exceptionDetails.text)
    return r.result.value
  }
  const wait = async (predicate) => {
    for (let i = 0; i < 75; i++) {
      if (await read(predicate)) return
      await new Promise((r) => setTimeout(r, 70))
    }
    throw Error('Timeout ' + predicate + ' ' + (await read('document.body.innerText.slice(-400)')))
  }
  const click = async (selector) => {
    const expr = 'document.querySelector(' + JSON.stringify(selector) + ')'
    await wait('!!' + expr)
    const [x, y] = JSON.parse(
      await read(
        `(()=>{const e=${expr};if(!e.closest('dialog.tour'))e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return JSON.stringify([Math.floor(r.x+r.width/2),Math.floor(r.y+r.height/2)])})()`,
      ),
    )
    await send('input.performActions', {
      context,
      actions: [
        {
          type: 'pointer',
          id: 'mouse',
          parameters: { pointerType: 'mouse' },
          actions: [
            { type: 'pointerMove', x, y, duration: 0 },
            { type: 'pointerDown', button: 0 },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ],
    })
  }
  await send('browsingContext.navigate', {
    context,
    url: 'http://127.0.0.1:3000/',
    wait: 'complete',
  })
  await click('.learnNav')
  await wait("!!document.querySelector('.learnHero input')")
  if (!(await read("document.querySelector('.learnHero input').checked")))
    await click('.learnHero input')
  await click('.learnHero .actions button:nth-child(2)')
  await wait("!!document.querySelector('.coachFoot')")
  const count=Number(await read("document.querySelector('.coachFoot').textContent.split(' of ').at(-1)"))
  assert(count>=101)
  for (let i = 1; i <= count; i++) {
    const current = `document.querySelector('.coachFoot')?.textContent.includes('Step ${i} of ${count}')`
    await wait(current)
    await read('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
    const key = await read("document.querySelector('.tourTarget')?.dataset.guide")
    assert.ok(key)
    if (['export', 'backup', 'reminders', 'phone'].includes(key)) {
      assert(await read("document.querySelector('.tourRing').disabled"))
    } else {
      await click('.tourRing')
      if (key === 'check-product01')
        await wait("document.querySelector('.tourTarget input').checked")
      else {
        await wait("!!document.querySelector('dialog[data-practice][open]')")
        const title = await read(
          "document.querySelector('dialog[data-practice]').getAttribute('aria-label')",
        )
        assert.notEqual(title, 'Practice unavailable')
        console.log(i, key, title)
        if (i === 1) {
          assert.equal(title, 'Quick actions')
          await new Promise((r) => setTimeout(r, 350))
          const { data } = await send('browsingContext.captureScreenshot', { context })
          writeFileSync('evidence623/firefox-quick-actions.png', Buffer.from(data, 'base64'))
        }
        await new Promise((r) => setTimeout(r, 275))
        await click('.practiceBar button')
      }
      await wait(current)
    }
    await click('.coachActions .primary')
  }
  await wait("document.body.innerText.includes('Complete Guided Tour complete')")
  console.log('PASS',count,'steps at 1024 x 437')
} finally {
  await send('session.end').catch(() => {})
  ws.close()
}
