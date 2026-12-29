import { test, expect, type Page } from '@playwright/test'
type Mic = {
  start(): void
  stop(): void
  abort(): void
  onresult: (e: unknown) => void
  onend: () => void
  onerror: (e: { error: string }) => void
}
declare global {
  interface Window {
    dict: {
      sessions: Mic[]
      stops: number
      aborts: number
      releases: number
      release: () => void
      grant: () => void
      emit: (words: string[], final: number, stamp: number, index?: number) => void
    }
  }
}
const hit = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
const editor = (p: Page) => p.getByLabel('Your thoughts')
const saved = (p: Page) => p.getByText('Draft saved on this device.', { exact: true })
async function open(p: Page) {
  await hit(p, 'Quick actions')
  await hit(p, 'Talk It Out')
}
async function listen(p: Page) {
  await hit(p, 'Speak')
  await hit(p, 'I agree · Start listening')
  await expect(p.getByText('Listening · Microphone on')).toBeVisible()
}
async function setup(p: Page, mode: 'ok' | 'denied' | 'absent' | 'late' = 'ok') {
  await p.addInitScript((mode) => {
    const state: Window['dict'] = (window.dict = {
      sessions: [] as Mic[],
      stops: 0,
      aborts: 0,
      releases: 0,
      release: () => {},
      grant: () => {},
      emit(words: string[], final: number, stamp: number, index?: number) {
        const results = words.map((transcript, i) =>
          Object.assign([{ transcript }], { isFinal: i < final }),
        )
        this.sessions[index ?? this.sessions.length - 1].onresult({ results, timeStamp: stamp })
      },
    })
    class TestMic {
      start() {
        state.sessions.push(this as unknown as Mic)
      }
      stop() {
        state.stops++
      }
      abort() {
        state.aborts++
      }
    }
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: undefined })
    Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: TestMic })
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value:
        mode === 'absent'
          ? undefined
          : {
              async request(kind: string) {
                if (kind !== 'screen' || mode === 'denied') throw Error()
                if (mode === 'late')
                  await new Promise<void>((resolve) => {
                    state.grant = resolve
                  })
                const lock = Object.assign(new EventTarget(), {
                  released: false,
                  async release() {
                    if (!this.released) {
                      this.released = true
                      state.releases++
                      lock.dispatchEvent(new Event('release'))
                    }
                  },
                })
                state.release = () => void lock.release()
                return lock
              },
            },
    })
  }, mode)
  await p.goto('/')
  await open(p)
}
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })
test('inactive screen flushes finals, preserves edits, rejects late callbacks and saves separate notes', async ({
  page: p,
}) => {
  await setup(p)
  await editor(p).fill('Earlier note')
  await hit(p, 'Save to Brain Dump')
  await open(p)
  await editor(p).fill('Weekend')
  await listen(p)
  await expect(p.getByText(/Keeping the screen awake/)).toBeVisible()
  await p.evaluate(() => {
    window.dict.emit(['buy', 'milk'], 1, 22)
    window.dict.emit(['stale'], 0, 11)
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(editor(p)).toHaveValue('Weekend buy milk')
  await expect(saved(p)).toBeVisible()
  expect(
    await p.evaluate(() => [window.dict.stops, window.dict.aborts, window.dict.releases]),
  ).toEqual([1, 0, 1])
  await p.evaluate(() => {
    window.dict.emit(['wrong', 'oat milk'], 2, 34)
    window.dict.sessions[0].onend()
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(p.getByText(/Listening paused/)).toBeVisible()
  await expect(editor(p)).toHaveValue('Weekend buy oat milk')
  await listen(p)
  await p.evaluate(() => {
    window.dict.emit(['obsolete'], 1, 90, 0)
    window.dict.emit(['and eggs'], 0, 10)
    window.dict.emit(['and eggs'], 1, 12)
  })
  await hit(p, 'Stop listening')
  await p.evaluate(() => window.dict.sessions[1].onend())
  await expect(editor(p)).toHaveValue('Weekend buy oat milk and eggs')
  await expect(saved(p)).toBeVisible()
  await hit(p, 'Save to Brain Dump')
  await expect(p.locator('dialog')).toHaveCount(0)
  await p.reload()
  await hit(p, 'Journal')
  await hit(p, 'Brain Dump')
  await expect(p.locator('dialog')).toContainText('Weekend buy oat milk and eggs')
  await expect(p.locator('dialog')).toContainText('Earlier note')
})
test('page suspension without final events recovers interim draft after offline restart', async ({
  page: p,
}) => {
  await setup(p, 'absent')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.context().setOffline(true)
  await listen(p)
  await p.evaluate(() => {
    window.dict.emit(['I need milk and eggs from Big Y'], 0, 10)
    window.dict.emit([], 0, 11)
    window.dispatchEvent(new Event('pagehide'))
  })
  await expect(saved(p)).toBeVisible()
  await expect(p.getByText(/Listening paused/)).toBeVisible()
  await p.reload()
  await open(p)
  await expect(editor(p)).toHaveValue('I need milk and eggs from Big Y')
  await hit(p, 'Save draft')
  await expect(p.locator('dialog')).toHaveCount(0)
  await open(p)
  await hit(p, 'Organize My Thoughts')
  await expect(p.getByLabel('Store', { exact: true })).toHaveCount(2)
  await expect(p.getByLabel('Store', { exact: true }).first()).toHaveValue('Big Y')
})
test('denied wake lock, no words and recognition refusal leave the note editable', async ({
  page: p,
}) => {
  await setup(p, 'denied')
  await listen(p)
  await p.evaluate(() => window.dict.sessions[0].onend())
  await expect(p.getByText(/No new words/)).toBeVisible()
  await expect(saved(p)).toHaveCount(0)
  await expect(p.getByRole('button', { name: 'Save draft' })).toBeDisabled()
  await listen(p)
  await p.evaluate(() => window.dict.sessions[1].onerror({ error: 'not-allowed' }))
  await expect(p.getByText(/permission denied/)).toBeVisible()
  await expect(editor(p)).toBeEnabled()
})
test('wake lock granted after stop is released and lost locks never restart recognition', async ({
  page: p,
}) => {
  await setup(p, 'late')
  await listen(p)
  await hit(p, 'Stop listening')
  await p.evaluate(() => {
    window.dict.sessions[0].onend()
    window.dict.grant()
  })
  await expect.poll(() => p.evaluate(() => window.dict.releases)).toBe(1)
  await listen(p)
  await p.evaluate(() => window.dict.grant())
  await expect(p.getByText(/Keeping the screen awake/)).toBeVisible()
  await p.evaluate(() => window.dict.release())
  await expect(p.getByText(/Keep the screen on while speaking/)).toBeVisible()
  await hit(p, 'Cancel listening')
  expect(await p.evaluate(() => window.dict.sessions.length)).toBe(2)
})
test('a failed draft transaction cannot claim success, explicit save retries the words', async ({
  page: p,
}) => {
  await setup(p)
  await listen(p)
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = put
      throw new DOMException('Full', 'QuotaExceededError')
    }
    window.dict.emit(['get bread'], 1, 46)
    window.dict.sessions[0].onend()
  })
  await expect(p.getByText(/Unable to save draft/)).toBeVisible()
  await expect(saved(p)).toHaveCount(0)
  await expect(editor(p)).toHaveValue('get bread')
  await hit(p, 'Save draft')
  await expect(p.locator('dialog')).toHaveCount(0)
  await p.reload()
  await open(p)
  await expect(editor(p)).toHaveValue('get bread')
  await expect(saved(p)).toBeVisible()
})
test('Voice Food Logging preserves interrupted speech independently of a Talk It Out draft',async({page:p})=>{
 await setup(p,'absent')
 await editor(p).fill('Buy apples at Big Y')
 await hit(p,'Save draft')
 await hit(p,'Settings')
 await hit(p,'Nourish')
 await hit(p,'Voice Food Logging')
 await listen(p)
 await p.evaluate(()=>window.dict.emit(['I ate eggs for breakfast'],0,10))
 await expect(editor(p)).toHaveValue('I ate eggs for breakfast')
 await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
 await expect(saved(p)).toBeVisible()
 await p.reload()
 await hit(p,'Settings')
 await hit(p,'Nourish')
 await hit(p,'Voice Food Logging')
 await expect(editor(p)).toHaveValue('I ate eggs for breakfast')
 await hit(p,'Review my words')
 await expect(p.getByLabel('Food name')).toHaveValue('eggs')
 await hit(p,'Cancel')
 await hit(p,'Cancel')
 await expect(p.getByRole('dialog',{name:'Nourish'})).toBeVisible()
 await hit(p,'Close')
 await hit(p,'Today')
 await open(p)
 await expect(editor(p)).toHaveValue('Buy apples at Big Y')
})
