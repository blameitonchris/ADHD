;(() => {
  const wait = () => new Promise((r) => setTimeout(r, 150))
  async function tap(node) {
    if (!node || node.disabled) throw Error('missing or disabled')
    node.click()
    await wait()
  }
  ;(async () => {
    await tap(document.querySelector('.learnNav'))
    await tap(document.querySelector('.learnHero input'))
    await tap(
      [...document.querySelectorAll('.learnHero button')].find((b) =>
        b.textContent.includes('Complete Guided Tour'),
      ),
    )
    let actions = 0
    for (let i = 1; i <= 66; i++) {
      const s = document.querySelector('.tourTarget')?.dataset.guide
      const btn = document.querySelector('.tourRing')
      if (!s || !btn) throw Error('missing ring or target ' + i)
      if (!['reminders', 'phone', 'export', 'backup'].includes(s)) {
        await tap(btn)
        if (s === 'check-product01') {
          if (!document.querySelector('.tourTarget input').checked) throw Error('practice switch')
        } else {
          const view = document.querySelector('dialog[data-practice]')
          if (!view || !view.open || view.textContent.includes('Practice unavailable'))
            throw Error('practice panel ' + i)
          if (i === 1 && view.getAttribute('aria-label') !== 'Quick actions') throw Error('menu')
          console.log('practice', i, s, view.getAttribute('aria-label'))
          await tap(view.querySelector('.practiceBar button'))
        }
        actions++
      } else if (!btn.disabled) throw Error('expected read only')
      if (!document.querySelector('.coachFoot')?.innerText.includes('Step ' + i + ' of 66'))
        throw Error('step changed ' + i)
      await tap(document.querySelector('.coachActions .primary'))
    }
    if (!document.body.innerText.includes('Complete Guided Tour complete')) throw Error('finish')
    console.log('PASS 66 steps', actions, 'interactions', innerWidth, innerHeight)
  })().catch((e) => console.error('FAIL', e.message))
  return 'started'
})()
