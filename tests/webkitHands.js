;(() => {
  const wait = () => new Promise((r) => setTimeout(r, 150))
  async function tap(node) {
    if (!node || node.disabled) throw Error('missing or disabled')
    node.click()
    await wait()
  }
  ;(async () => {
    await tap(document.querySelector('.learnNav'))
    for(let i=0;i<80&&!document.querySelector('.learnHero input');i++)await wait()
    if(!document.querySelector('.learnHero input').checked)await tap(document.querySelector('.learnHero input'))
    await tap(
      [...document.querySelectorAll('.learnHero button')].find((b) =>
        b.textContent.includes('Complete Guided Tour'),
      ),
    )
    const count=Number(document.querySelector('.coachFoot').textContent.split(' of ').at(-1))
    if(!(count>=101))throw Error('incomplete tour')
    let actions = 0
    for (let i = 1; i <= count; i++) {
      for(let j=0;j<50&&!document.querySelector('.tourTarget');j++)await wait()
      const s = document.querySelector('.tourTarget')?.dataset.guide
      const btn = document.querySelector('.tourRing')
      if (!s || !btn) throw Error('missing ring or target ' + i)
      if (!['reminders', 'phone', 'export', 'backup'].includes(s)) {
        await tap(btn)
        if (s === 'check-product01') {
          if (!document.querySelector('.tourTarget input').checked) throw Error('practice checkbox')
        } else {
          for(let j=0;j<50&&!document.querySelector("dialog[data-practice][open]");j++) await wait()
          const view = document.querySelector('dialog[data-practice]')
          if (!view || !view.open || view.textContent.includes('Practice unavailable'))
            throw Error('practice panel ' + i)
          if (i === 1 && view.getAttribute('aria-label') !== 'Quick actions') throw Error('menu')
          console.log('practice', i, s, view.getAttribute('aria-label'))
          await tap(view.querySelector('.practiceBar button'))
        }
        actions++
      } else if (!btn.disabled) throw Error('expected read only')
      if (!document.querySelector('.coachFoot')?.innerText.includes('Step ' + i + ' of '+count))
        throw Error('step changed ' + i)
      await tap(document.querySelector('.coachActions .primary'))
    }
    if (!document.body.innerText.includes('Complete Guided Tour complete')) throw Error('finish')
    console.log('PASS',count,'steps', actions, 'interactions', innerWidth, innerHeight)
  })().catch((e) => console.error('FAIL', e.message))
  return 'started'
})()
