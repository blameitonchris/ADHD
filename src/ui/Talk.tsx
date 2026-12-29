import {visible,option,parseMeal} from '../core/nourish'
import {LogMeal} from './Nourish'
import {Editor} from './Tasks'
import { SpeechSegment, type SpeechUpdate } from '../core/speech'
import { draftCommitted } from '../core/storage'
import { propose, useLocalModel } from './AppleHelp'
import { iphone } from '../core/device'
import { useEffect, useRef, useState } from 'react'
import { Mic, AudioLines, Sparkles } from 'lucide-react'
import {
  capture,
  organize,
  emptyRow,
  applyPlan,
  subjects,
  kinds,
  timed,
  issue,
  type Capture,
  type Proposal,
} from '../core/talk'
import { dayOf, localDate, clock, wall, nowMinute } from '../core/time'
import { windowsFor } from '../core/proactive'
import { blank } from '../core/model'
import { overlaps } from '../core/schedule'
import { Sheet, useApp } from './context'
import { Toggle } from './common'
import { Note } from './Journal'

export function TalkButton() {
  const { show, returnToTour,d } = useApp()
 if(!visible(d,'talk')&&!returnToTour)return null
  return (
    <button
      className="outline"
      data-guide="talk"
      onClick={() => show(<Talk demo={!!returnToTour} />)}
    >
      <Mic />
      Talk It Out
    </button>
  )
}
type Recognition = {
  start(): void
  abort(): void
  stop(): void
  processLocally?: boolean
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: (e: SpeechUpdate) => void
  onend: () => void
  onerror: (e: { error: string }) => void
}
type Engine = {
  new (): Recognition
  available?: (opts: { langs: string[]; processLocally: boolean }) => Promise<string>
}
function Voice({
  text,
  write,
  active,
  setActive,
}: {
  text: string
  write: (s: string) => void
  active: boolean
  setActive: (v: boolean) => void
}) {
  const w = window as Window & { SpeechRecognition?: Engine; webkitSpeechRecognition?: Engine }
  const Engine = iphone ? undefined : w.SpeechRecognition || w.webkitSpeechRecognition
  const session = useRef<{ stop: (inactive: boolean) => void; dispose: () => void } | null>(null)
  const [message, tell] = useState(''),
    [local, setLocal] = useState(false),
    [ask, consent] = useState(false),
    [finishing, finish] = useState(false),
    [awake, setAwake] = useState(false)
  useEffect(() => {
    let alive = true
    if (Engine?.available && 'processLocally' in Engine.prototype) {
      Engine.available({ langs: ['en-US'], processLocally: true })
        .then((result) => {
          if (alive) setLocal(result === 'available')
        })
        .catch(() => {})
    }
    const pause = () => session.current?.stop(true)
    const visibility = () => {
      if (document.hidden) pause()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', pause)
    document.addEventListener('freeze', pause)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', pause)
      document.removeEventListener('freeze', pause)
      session.current?.dispose()
    }
  }, [Engine])
  function listen() {
    if (!Engine || session.current) return
    consent(false)
    let m: Recognition
    try {
      m = new Engine()
      if (local) {
        m.processLocally = true
        if (!m.processLocally) throw Error()
      }
      m.lang = 'en-US'
      m.interimResults = true
      m.continuous = true
    } catch {
      tell('Speech unavailable. Type your thoughts below.')
      return
    }

    // A segment owns its callbacks, timer and wake lock. Late results from a
    // stopped session cannot replace edits or words from another segment.
    let wake: WakeLockSentinel | undefined
    let timeout: number | undefined
    let inactive = false,
      stopping = false,
      received = false,
      limit = false
    const transcript = new SpeechSegment(text)
    const current = () => session.current === run
    function release() {
      const lock = wake
      wake = undefined
      if (lock) void lock.release().catch(() => {})
    }
    async function keepAwake() {
      try {
        if (!navigator.wakeLock || document.hidden || !current() || stopping) return
        const lock = await navigator.wakeLock.request('screen')
        if (!current() || stopping || document.hidden) {
          await lock.release()
          return
        }
        wake = lock
        setAwake(!lock.released)
        lock.addEventListener(
          'release',
          () => {
            if (current() && wake === lock) {
              wake = undefined
              setAwake(false)
            }
          },
          { once: true },
        )
      } catch {
        /* Low power mode and browser policies may prevent a wake lock. */
      }
    }
    function end(reason = '', abort = false) {
      if (!current()) return
      session.current = null
      window.clearTimeout(timeout)
      release()
      if (abort) {
        try {
          m.abort()
        } catch {
          /* Already ended. */
        }
      }
      setActive(false)
      finish(false)
      setAwake(false)
      const why = inactive
        ? 'Listening paused because your device became inactive.'
        : reason || (stopping ? 'Listening stopped.' : 'Listening ended.')
      tell(
        why +
          ' ' +
          (received ? 'Review the captured words.' : 'No new words were recognized.') +
          (limit
            ? ' Text limit reached. Save this note before continuing.'
            : ' Tap Speak to continue or type below.'),
      )
    }
    const run = {
      stop(hidden: boolean) {
        if (!current()) return
        inactive ||= hidden
        if (stopping) return
        stopping = true
        finish(true)
        release()
        setAwake(false)
        // WebKit can suspend the page without delivering a final or end event.
        // Every partial result has already been sent to the draft queue.
        timeout = window.setTimeout(() => end('', true), 1800)
        try {
          m.stop()
        } catch {
          end('', true)
        }
      },
      dispose() {
        session.current = null
        window.clearTimeout(timeout)
        release()
        try {
          m.abort()
        } catch {
          /* Already stopped. */
        }
      },
    }
    m.onresult = (e) => {
      if (!current()) return
      const value = transcript.accept(e)
      if (value === undefined) return
      received = true
      limit = value.length >= 20000
      write(value)
      if (limit) run.stop(false)
    }
    m.onerror = (e) => {
      if (!current()) return
      const reason = ['not-allowed', 'service-not-allowed'].includes(e.error)
        ? 'Microphone permission denied. Check browser permissions.'
        : e.error === 'no-speech' || stopping
          ? 'Listening stopped.'
          : 'Speech unavailable.'
      end(reason)
    }
    m.onend = () => end()
    session.current = run
    tell('')
    setActive(true)
    try {
      m.start()
      void keepAwake()
    } catch {
      end('Speech unavailable.', true)
    }
  }
  const original = useRef(text)
  return (
    <>
      {active ? (
        <div className="stack">
          <strong className="voice7 row" role="status">
            <Mic aria-hidden />
            {finishing ? 'Finishing dictation…' : 'Listening · Microphone on'}
          </strong>
          {!finishing && (
            <small>
              {awake
                ? 'Keeping the screen awake while listening.'
                : 'Keep the screen on while speaking.'}{' '}
              Locking the phone or switching apps can pause speech.
            </small>
          )}
          <div className="actions">
            <button
              className="primary"
              disabled={finishing}
              onClick={() => session.current?.stop(false)}
            >
              Stop listening
            </button>
            <button
              className="outline"
              onClick={() => {
                session.current?.dispose()
                finish(false)
                setAwake(false)
                tell('Dictation canceled. Previous text restored.')
                write(original.current)
                setActive(false)
              }}
            >
              Cancel listening
            </button>
          </div>
        </div>
      ) : (
        <>
          <button
            disabled={text.length >= 20000}
            className="voice7"
            data-guide="speak"
            onClick={() => {
              original.current = text
              if (!Engine) tell('Use the keyboard microphone if available, or type below.')
              else if (local) listen()
              else consent(true)
            }}
          >
            <Mic />
            {Engine ? (local ? 'Speak on device' : 'Speak') : 'Keyboard dictation help'}
          </button>
          {ask && (
            <div className="card stack">
              <strong>Allow browser speech recognition?</strong>
              <p>
                Your browser may send audio to an external speech service for processing. Only
                continue if you agree. Typing works privately offline.
              </p>
              <button className="primary" onClick={listen}>
                I agree · Start listening
              </button>
              <button className="outline" onClick={() => consent(false)}>
                Keep typing
              </button>
            </div>
          )}
          <small>
            {!Engine ? 'Browser speech recognition unavailable. ' : ''}Typing works offline. Speech
            may need a connection. Keyboard dictation follows your device’s privacy settings.
          </small>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </>
  )
}

export const sample = 'Tomorrow call Sam for 10 minutes at 2 pm, and buy apples at the market'
export function FoodCapture(){
 const {returnToTour}=useApp()
 return <Talk foodMode demo={!!returnToTour} seed={returnToTour?'I had toast and coffee for breakfast.':''}/>
}
FoodCapture.flow=true
export function Talk({
  foodMode=false,
  demo = false,
  review = false,
  seed = sample,
}: {
  foodMode?: boolean
  seed?: string
  demo?: boolean
  review?: boolean
}) {
  const { d, save, close, show, toast, confirm, returnToTour, storageError } = useApp()
  const draftId=foodMode?'voice-food':'talk'
  const old = d.drafts?.find((x) => x.id === draftId)
  const [c, set] = useState<Capture>(() => {
    if (!demo && old) {
      try {
        return capture.parse(JSON.parse(old.value))
      } catch {
        return { text: old.value.slice(0, 20000), rows: [], retain: false, partial: false }
      }
    }
    return {
      text: demo || seed !== sample ? seed : '',
      rows: review ? organize(seed) : [],
      retain: false,
      partial: false,
    }
  })
  const [error, tell] = useState(''),
    [active, setActive] = useState(false),
    [pending, busy] = useState(false)
  const available = useLocalModel()
  const [idea, offer] = useState<{ source: string; text: string }>()
  const [thinking, think] = useState(false)
  const lock = useRef(false)
  const rest = (d.drafts ?? []).filter((x) => x.id !== draftId)
  const drafts = (x: Capture) =>
    x.text || x.rows.length
      ? [...rest, { id: draftId, base: 'v1', value: JSON.stringify(x), at: Date.now() }]
      : rest
  function update(p: Partial<Capture>) {
    if (lock.current) return
    const next = { ...c, ...p }
    set(next)
    tell('')
    save({ drafts: drafts(next) })
  }
  function commit(i = -1, inbox = false) {
    if (lock.current) return
    const selected = inbox ? [] : c.rows.filter((_, j) => i === -1 || j === i)
    const remaining = i === -1 ? [] : c.rows.filter((_, j) => j !== i)
    const next = { ...c, rows: remaining, partial: true }
    try {
      const patch = applyPlan(d, selected, inbox || (!remaining.length && c.retain) ? c.text : '')
      const newTrip = patch.journey?.outings[d.journey.outings.length]
      if (newTrip)
        next.rows = remaining.map((r) =>
          r.kind === 'Shopping' &&
          !r.trip &&
          !r.move &&
          r.tripName === selected[0].tripName &&
          r.day === selected[0].day
            ? { ...r, trip: newTrip.id }
            : r,
        )
      lock.current = true
      busy(true)
      save({ ...patch, drafts: remaining.length ? drafts(next) : rest }, () => {
        toast(inbox ? 'Saved to Brain Dump.' : 'Saved · ' + selected.map((x) => x.kind).join(', '))
        if (remaining.length) {
          set(next)
          lock.current = false
          busy(false)
          tell('Item saved. Review the remaining items.')
        } else {
          if (returnToTour) returnToTour()
          else close()
        }
      })
    } catch (e) {
      tell((e as Error).message)
    }
  }
  return (
    <Sheet title={foodMode?'Voice Food Logging':'Talk It Out'} wide>
      <fieldset className="talk7 stack" disabled={pending}>
        {!c.rows.length ? (
          <>
            <p className="script">{foodMode?'What did you eat?':'Say what’s on your mind'}</p>
            {demo ? (
              <small data-guide="speak">Practice with text. No microphone needed.</small>
            ) : (
              <Voice
                text={c.text}
                write={(text) => update({ text })}
                active={active}
                setActive={setActive}
              />
            )}
            {!demo && c.text.trim() && (
              <small role="status">
                {storageError
                  ? 'Save unconfirmed. Keep this page open.'
                  : draftCommitted(draftId, JSON.stringify(c))
                    ? 'Draft saved on this device.'
                    : old
                      ? 'Saving draft…'
                      : 'Choose Save draft to keep this text.'}
              </small>
            )}
            <label data-guide="transcript">
              Your thoughts
              <textarea
                rows={5}
                maxLength={20000}
                value={c.text}
                disabled={active}
                onChange={(e) => update({ text: e.target.value })}
                placeholder={foodMode?'I had scrambled eggs, two slices of toast, and coffee for breakfast.':sample}
              />
            </label>
            <small>
              Drafts stay on this device and in your backups. Reopen {foodMode?'Voice Food Logging':'Talk It Out'} to continue.
            </small>
            <button
              data-guide="organize"
              className="primary"
              disabled={!c.text.trim() || active}
              onClick={() => {
                if(visible(d,'nourish')&&(foodMode||option(d,'voiceFood'))){
 const proposed=parseMeal(c.text)
 if(proposed?.task){show(<Editor draft={proposed.task} mealSource={c.text}/>);return}
 if(proposed?.meal){
 const m=proposed.meal
 if(!option(d,'mood'))m.mood=''
 if(!option(d,'calories'))m.foods.forEach(f=>f.Calories='')
 show(<LogMeal seed={m} source={c.text} voiceDone={foodMode?()=>set({text:'',rows:[],retain:false,partial:false}):undefined}/>);return
 }
 }
                const rows = organize(c.text)
                if(foodMode&&!rows.every(r=>r.kind==='Shopping')){
                  tell('Try “I ate eggs for breakfast” or “Buy eggs at the store”. Review one meal or shopping list at a time.')
                  return
                }
                if (rows.length > 100) {
                  tell('Please organize up to 100 items at a time. Your text is still here.')
                  return
                }
                update({ rows: rows.length ? rows : [emptyRow(c.text)] })
              }}
            >
              <Sparkles />
              {foodMode?'Review my words':'Organize My Thoughts'}
            </button>
            {iphone && !demo && !returnToTour && !available && (
              <small>
                On-device suggestions unavailable. Organize My Thoughts still works offline.
              </small>
            )}
            {iphone && !demo && !returnToTour && available && (
              <>
                <button
                  className="outline"
                  disabled={thinking || active || !c.text.trim() || c.text.length > 1500}
                  onClick={async () => {
                    const source = c.text
                    think(true)
                    tell('')
                    offer(undefined)
                    try {
                      const lines = await propose(source, 'capture')
                      offer({ source, text: lines.join('\n') })
                    } catch {
                      tell('On-device suggestions unavailable. Try Organize My Thoughts.')
                    } finally {
                      think(false)
                    }
                  }}
                >
                  {thinking ? 'Thinking…' : 'Suggest steps on device'}
                </button>
                <small>
                  Optional Apple Intelligence · Up to 1,500 characters from this note only. Review
                  dates and details before using.
                </small>
                {idea && idea.source === c.text && (
                  <section className="card stack">
                    <strong>Suggested steps</strong>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{idea.text}</p>
                    <button
                      className="primary"
                      onClick={() => {
                        update({ rows: organize(idea.text).slice(0, 100) })
                        offer(undefined)
                      }}
                    >
                      Review as tasks
                    </button>
                    <button className="outline" onClick={() => offer(undefined)}>
                      Discard suggestion
                    </button>
                  </section>
                )}
              </>
            )}
            {foodMode?<small>Try “I ate eggs for breakfast.” Give one meal at a time. If you’re interrupted, reopen this tool and check the last few words. Shopping requests get a separate review.</small>:<details>
              <summary>How to get a good first draft</summary>Use one thought per line or separate
              actions with “and”. Try “Tomorrow buy milk at the market” or “Routine: Morning, wash,
              dress”. Local English rules can miss details. Check every item. Keep the screen on. If
              the phone locks or you switch apps, the last words may be missing. Check the draft
              status and tap Speak again to add more. If Speak is unavailable, use the keyboard
              microphone or type.
            </details>}
            <div className="actions">
              <button
                className="outline"
                disabled={active || !c.text.trim()}
                onClick={() => {
                  if (lock.current) return
                  lock.current = true
                  busy(true)
                  save({ drafts: drafts(c) }, () => {
                    toast('Draft saved. Reopen '+(foodMode?'Voice Food Logging':'Talk It Out')+' to continue.')
                    close()
                  })
                }}
              >
                Save draft
              </button>
              <button
                className="outline"
                disabled={active || !c.text.trim()}
                onClick={() => commit(-1, true)}
              >
                Save to Brain Dump
              </button>
              {!demo &&
                typeof navigator.mediaDevices?.getUserMedia === 'function' &&
                typeof MediaRecorder !== 'undefined' && (
                  <button
                    className="outline"
                    disabled={active}
                    onClick={() => show(<Note capture />)}
                  >
                    <AudioLines />
                    Voice note · Audio only
                  </button>
                )}
            </div>
          </>
        ) : (
          <>
            <h3>Here’s what I found</h3>
            <small>
              Review before saving. Tasks go to Planner, shopping to Saved outings and notes to
              Brain Dump.
            </small>
            <details>
              <summary>Original text</summary>
              <p>{c.text}</p>
            </details>
            {c.rows.some((r) => r.kind === 'Shopping') && (
              <aside className="compassCard stack">
                <h3>Shopping preview</h3>
                {[
                  ...new Set(
                    c.rows.filter((r) => r.kind === 'Shopping').map((r) => r.store.trim()),
                  ),
                ].map((store) => (
                  <p key={store}>
                    <strong>{store || 'Choose a store'}</strong> ·{' '}
                    {c.rows
                      .filter((r) => r.kind === 'Shopping' && r.store.trim() === store)
                      .map((r) => [r.quantity, r.title].filter(Boolean).join(' '))
                      .join(', ')}
                  </p>
                ))}
                <small>
                  Items with the same date and new trip name go together. Use Unsorted to decide on
                  a store later. In Smart Errand Bundling, edit the outing to order stops, then
                  schedule it and open Mission Ready.
                </small>
                {c.rows.some((r) => r.kind === 'Shopping' && !r.move && !r.trip) && (
                  <label>
                    New trip name for all unassigned items
                    <input
                      maxLength={160}
                      value={
                        c.rows.find((r) => r.kind === 'Shopping' && !r.trip && !r.move)?.tripName ??
                        ''
                      }
                      onChange={(e) =>
                        update({
                          rows: c.rows.map((r) =>
                            r.kind === 'Shopping' && !r.trip && !r.move
                              ? { ...r, tripName: e.target.value }
                              : r,
                          ),
                        })
                      }
                    />
                  </label>
                )}
              </aside>
            )}
            <div className="sevenFields">
              {c.rows.map((r, i) => (
                <button
                  className="outline"
                  key={i}
                  onClick={() => document.getElementById('suggestion-' + i)?.focus()}
                >
                  {i + 1}. {r.title || r.kind}
                  {issue(r) ? ' · Check' : ''}
                </button>
              ))}
            </div>
            {c.rows.map((r, i) => (
              <Review
                key={i}
                row={r}
                index={i}
                change={(patch) =>
                  update({ rows: c.rows.map((x, j) => (j === i ? { ...x, ...patch } : x)) })
                }
                remove={() => {
                  if (c.partial && c.rows.length === 1) {
                    tell('Use Discard draft to remove the remaining item.')
                    return
                  }
                  update({ rows: c.rows.filter((_, j) => j !== i) })
                }}
                submit={() => commit(i)}
              />
            ))}
            <button className="outline" onClick={() => update({ rows: [...c.rows, emptyRow()] })}>
              Add another item
            </button>
            <Toggle value={c.retain} change={(retain) => update({ retain })}>
              Keep original in Brain Dump after the last save
            </Toggle>
            <button
              className="primary"
              data-guide="approve"
              disabled={c.rows.some((r) => !!issue(r))}
              onClick={() => commit()}
            >
              Confirm and save plan ({c.rows.length})
            </button>
            {!c.partial && (
              <button className="link" onClick={() => update({ rows: [] })}>
                Discard suggestions and edit text
              </button>
            )}
            {c.partial && (
              <small>
                Some items are already saved. Discarding this draft leaves those items in place.
              </small>
            )}
          </>
        )}
        {foodMode&&!active&&<button className="outline" onClick={returnToTour??close}>Cancel</button>}
        {error && <strong role="alert">{error}</strong>}
        {!active && (c.text || c.rows.length > 0) && (
          <button
            className="link red"
            onClick={() =>
              confirm({
                title: 'Discard this draft?',
                message: 'Remove the original text and unsaved suggestions?',
                accept: 'Discard draft',
                action: () => save({ drafts: rest }, close),
              })
            }
          >
            Discard draft
          </button>
        )}
      </fieldset>
    </Sheet>
  )
}
function Review({
  row: r,
  index,
  change,
  remove,
  submit,
}: {
  row: Proposal
  index: number
  change: (p: Partial<Proposal>) => void
  remove: () => void
  submit: () => void
}) {
  const { d } = useApp()
  const task = timed(r),
    link = ['Obstacle', 'Preparation'].includes(r.kind)
  const problem = issue(r)
  const matches = task
    ? d.projects.filter((x) => x.status === 'Active').map((p) => ({ id: p.id, name: p.title }))
    : link
      ? subjects(d)
      : []
  const conflict =
    task &&
    !problem &&
    overlaps(d, { ...blank(r.day), minutes: r.minutes, time: r.time || null }).length > 0
  return (
    <section tabIndex={-1} id={'suggestion-' + index} className="card stack">
      <div className="between">
        <strong>
          {index + 1} · {r.kind}
        </strong>
        <button className="link" onClick={remove}>
          Remove
        </button>
      </div>
      {r.source && <small>{r.source}</small>}
      <label data-guide={index === 0 ? 'proposal' : undefined}>
        Save as
        <select
          value={r.kind}
          onChange={(e) => change({ kind: e.target.value as Proposal['kind'], project: '' })}
        >
          {kinds.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Name
        <input value={r.title} onChange={(e) => change({ title: e.target.value })} />
      </label>
      {r.kind === 'Shopping' && (
        <>
          <label>
            Store
            <input
              list={'stores' + index}
              value={r.store}
              onChange={(e) => change({ store: e.target.value })}
            />
          </label>
          <datalist id={'stores' + index}>
            {[...new Set(['Unsorted', ...d.journey.errands.map((e) => e.name)])].map((n) => (
              <option value={n} key={n} />
            ))}
          </datalist>
          {r.move ? (
            <label>
              Move within this trip
              <select value={r.from || ''} onChange={(e) => change({ from: e.target.value })}>
                <option value="">Select original item</option>
                {d.journey.outings
                  .filter((o) => o.status === 'Saved')
                  .flatMap(
                    (o) =>
                      o.items
                        ?.filter((i) => i.name.toLowerCase() === r.title.trim().toLowerCase())
                        .map((i) => (
                          <option key={i.id} value={i.id}>
                            {o.name} · {d.journey.errands.find((e) => e.id === i.stop)?.name} ·{' '}
                            {i.quantity} {i.name}
                          </option>
                        )) ?? [],
                  )}
              </select>
            </label>
          ) : (
            <>
              <div className="sevenFields">
                <label>
                  Quantity
                  <input
                    maxLength={40}
                    value={r.quantity || ''}
                    onChange={(e) => change({ quantity: e.target.value })}
                  />
                </label>
                <label>
                  Travel to new stop (min)
                  <input
                    type="number"
                    min="0"
                    max="1440"
                    value={r.travel ?? ''}
                    onChange={(e) =>
                      change({ travel: Math.min(1440, Math.max(0, Math.round(+e.target.value))) })
                    }
                  />
                </label>
              </div>
              <label>
                Shopping trip
                <select value={r.trip} onChange={(e) => change({ trip: e.target.value })}>
                  <option value="">New shared trip · 15 min per new stop</option>
                  {d.journey.outings
                    .filter((o) => o.status === 'Saved')
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                </select>
              </label>
              <small>
                New stops use the date below as a deadline. Schedule the outing later in Smart
                Errand Bundling. The first item at each new stop sets travel time.
              </small>
            </>
          )}
        </>
      )}
      {(task || r.kind === 'Shopping' || r.kind === 'Project') && (
        <label>
          {r.kind === 'Project' ? 'Start date (defaults to today)' : 'Date'}
          <input type="date" value={r.day} onChange={(e) => change({ day: e.target.value })} />
        </label>
      )}
      {task && (
        <>
          <div className="sevenFields">
            <label>
              Time
              <input
                type="time"
                value={r.time}
                onChange={(e) => change({ time: e.target.value })}
              />
            </label>
            <label>
              Minutes
              <input
                type="number"
                min={1}
                max={1440}
                placeholder="Choose"
                value={r.minutes || ''}
                onChange={(e) => change({ minutes: Number(e.target.value) })}
              />
            </label>
          </div>
          {!r.minutes && (
            <div className="actions">
              {[5, 15, 30, 60].map((n) => (
                <button key={n} className="outline" onClick={() => change({ minutes: n })}>
                  {n} min
                </button>
              ))}
            </div>
          )}
          {r.kind === 'Reminder' && (
            <small>Alert at start time while the app is running. Check Settings → Reminders.</small>
          )}
          {r.day >= dayOf() && r.minutes > 0 && r.minutes <= 1440 && (
            <details>
              <summary>What-If Machine · Compare openings</summary>
              <small>Based on saved plans only. Choose a time to preview it.</small>
              <div className="actions">
                {windowsFor(
                  d,
                  r.day === dayOf() ? Date.now() : +localDate(r.day, '00:00'),
                  r.minutes,
                  '',
                ).slots.map((t) => {
                  const time = wall(nowMinute(new Date(t)))
                  return (
                    <button className="outline" key={t} onClick={() => change({ time })}>
                      {clock(time)}
                    </button>
                  )
                })}
                <small>Try another day if no openings appear.</small>
              </div>
            </details>
          )}
          {conflict && <strong>Overlaps a saved activity.</strong>}
        </>
      )}
      {(task || r.kind === 'Shopping') && (
        <label>
          Priority
          <select
            value={r.priority}
            onChange={(e) => change({ priority: e.target.value as Proposal['priority'] })}
          >
            <option>Normal</option>
            <option>High</option>
            <option>Low</option>
          </select>
        </label>
      )}
      {!link && r.kind !== 'Note' && (
        <label>
          Category
          <select value={r.category} onChange={(e) => change({ category: e.target.value })}>
            {d.categories.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {(task || link) && (
        <label>
          {link ? 'Activity or project' : 'Project'}
          <select value={r.project} onChange={(e) => change({ project: e.target.value })}>
            <option value="">{link ? 'Choose one' : 'None'}</option>
            {matches.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {r.kind === 'Routine' && (
        <label>
          Routine steps in order, one per line
          <textarea value={r.sequence} onChange={(e) => change({ sequence: e.target.value })} />
        </label>
      )}
      {problem && <strong>Needs review · {problem}</strong>}
      <button className="outline" disabled={!!problem} onClick={submit}>
        Save this item
      </button>
    </section>
  )
}
