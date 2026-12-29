import { Today } from './Today'
import { useState, useLayoutEffect, useRef } from 'react'
import { ArrowUp, ArrowDown, SlidersHorizontal, Leaf } from 'lucide-react'
import { type Data, type Card, cards } from '../core/model'
import {
  cardNames,
  sections,
  visible,
  visibility,
  settings,
  preset,
  layouts,
} from '../core/nourish'
import { useApp, Sheet } from './context'
import { Toggle } from './common'
import { Favorites } from './Favorites'
import { Nourish, Preferences } from './Nourish'
export function Personalize() {
  const { d, show } = useApp()
  return (
    <section className="card stack">
      <h2>Make ADHD Yours</h2>
      <small>Choose the tools you want to see and arrange Today.</small>
      <button className="primary" data-guide="yours10" onClick={() => show(<Yours />)}>
        <SlidersHorizontal />
        Make ADHD Yours
      </button>
      <button
        className="outline"
        data-guide="nourish10"
        onClick={() =>
          show(visible(d, 'nourish') ? <Nourish /> : <Yours group="Wellness & Nourish" />)
        }
      >
        <Leaf />
        {visible(d, 'nourish') ? 'Nourish' : 'Restore Nourish'}
      </button>
    </section>
  )
}
export function Yours({ group = '' }: { group?: string }) {
  const { d, save, show, go, prefs, returnToTour } = useApp()
  const s = settings(d)
  const [undo, restore] = useState<Partial<Data>>(),
    [preview, pick] = useState<(typeof layouts)[number]>()
  const [interest, choose] = useState('')
  const [section, open] = useState(group)
  const box = useRef<HTMLElement>(null)
  const [feedback, report] = useState('')
  const [pending, lock] = useState(false)
  useLayoutEffect(() => {
    if (!box.current) return
    box.current.focus({ preventScroll: true })
    box.current.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [preview, feedback])
  const proposed = preview ? preset(d, preview) : undefined
  function update(patch: Partial<Data>) {
    restore(undefined)
    report('')
    save(patch)
  }
  function toggle(k: string, name: string) {
    return (
      <Toggle key={k} value={visible(d, k)} change={(on) => update(visibility(d, k, on))}>
        {name}
      </Toggle>
    )
  }
  function order(next: Card[]) {
    update({ yours: { ...s, layout: 'Custom', order: next } })
  }
  function move(i: number, by: number) {
    const next = [...s.order]
    next.splice(i + by, 0, ...next.splice(i, 1))
    order(next)
  }
  function panel(name: string, content: React.ReactNode) {
    const active = section === name
    return (
      <section className="personalPanel" key={name}>
        <button
          className="between"
          aria-expanded={active}
          onClick={() => {
            restore(undefined)
            report('')
            pick(undefined)
            open(active ? '' : name)
          }}
        >
          {name}
          <span aria-hidden>{active ? '−' : '+'}</span>
        </button>
        {active && <div className="stack">{content}</div>}
      </section>
    )
  }
  return (
    <Sheet title="Make ADHD Yours" wide>
      <p className="script">Choose what matters to you.</p>
      <small>
        Hidden tools keep their history and Planner activities. Turn the same switch back on to
        restore them. Reminder permissions are separate. Hiding Nourish pauses meal alerts. Hiding
        Future Me or Connection Keeper pauses their reminders.
      </small>
      {panel(
        'Suggested layouts',
        <>
          <label>
            What would you like help with?
            <select
              value={interest}
              onChange={(e) => {
                choose(e.target.value)
                const i = e.target.selectedIndex
                pick(!i ? undefined : i <= 2 ? layouts[0] : i === 8 ? layouts[2] : layouts[1])
              }}
            >
              <option value="">Skip setup</option>
              {[
                'Organizing my day',
                'Staying focused',
                'Building routines',
                'Keeping a journal',
                'Planning meals',
                'Organizing shopping',
                'Managing projects',
                'Exploring everything',
              ].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <small>
            Current layout · {s.layout}. Change any card to make a custom layout. These starting
            points affect Today and companion suggestions only. Hidden tools and privacy options
            stay as set.
          </small>
          {layouts.map((n) => (
            <button
              key={n}
              className="outline layoutChoice"
              aria-pressed={preview === n}
              onClick={() => {
                report('')
                pick(n)
              }}
            >
              {preview === n ? '✓ ' : ''}
              {n}
            </button>
          ))}
          {proposed && (
            <aside className="compassCard stack layoutPreview" ref={box} tabIndex={-1}>
              <strong>Preview · {preview}</strong>
              <div className="actions">
                <button
                  className="primary"
                  disabled={pending}
                  onClick={() => {
                    lock(true)
                    save(proposed, () => {
                      restore({ yours: d.yours, prefs: d.prefs, companion: d.companion })
                      pick(undefined)
                      choose('')
                      report(preview + ' applied.')
                      lock(false)
                    })
                  }}
                >
                  Apply layout
                </button>
                <button
                  className="outline"
                  disabled={pending}
                  onClick={() => {
                    choose('')
                    pick(undefined)
                    report('Preview canceled. Layout unchanged.')
                  }}
                >
                  Cancel
                </button>
              </div>
              {[true, false].map((on) => (
                <p key={String(on)}>
                  {on ? 'Show' : 'Hide'} ·{' '}
                  {proposed
                    .yours!.order.filter((k) => {
                      const next = { ...d, ...proposed }
                      return (
                        (visible(next, k) &&
                          (k !== 'meals' || visible(next, 'nourish')) &&
                          (k !== 'suggestions' || visible(next, 'decide'))) === on
                      )
                    })
                    .map((k) => cardNames[k])
                    .join(', ') || 'None'}
                </p>
              ))}
            </aside>
          )}
          {!proposed && feedback && (
            <aside className="compassCard stack layoutPreview" tabIndex={-1} ref={box}>
              <strong role="status">{feedback}</strong>
              {undo && (
                <button
                  className="outline"
                  disabled={pending}
                  onClick={() => {
                    lock(true)
                    save(undo, () => {
                      restore(undefined)
                      report('Previous layout restored.')
                      lock(false)
                    })
                  }}
                >
                  Undo layout
                </button>
              )}
            </aside>
          )}
        </>,
      )}
      {panel(
        'Today Dashboard',
        <>
          <small>
            Move optional cards with the arrows. Current activity stays accessible. Hide a card
            without clearing the information inside.
          </small>
          {s.order.map((k, i) => (
            <div className="cardMove" key={k}>
              {toggle(k, cardNames[k])}
              <button
                className="icon"
                aria-label={'Move up ' + cardNames[k]}
                disabled={!i}
                onClick={() => move(i, -1)}
              >
                <ArrowUp />
              </button>
              <button
                className="icon"
                aria-label={'Move down ' + cardNames[k]}
                disabled={i === s.order.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown />
              </button>
            </div>
          ))}
          <button className="outline" onClick={() => order([...cards])}>
            Restore recommended order
          </button>
          <button className="outline" onClick={() => show(<Favorites />)}>
            Edit My Favorites
          </button>
        </>,
      )}
      {sections.map(([name, ...tools]) =>
        panel(
          name,
          <>
            {tools.map(([k, n]) => toggle(k, n))}
            {name === 'Wellness & Nourish' && (
              <>
                <h3>Nourish preferences</h3>
                <Preferences />
              </>
            )}
          </>,
        ),
      )}
      {panel(
        'Appearance & Accessibility',
        <>
          <Toggle value={d.prefs.large} change={(large) => prefs({ large })}>
            Larger text
          </Toggle>
          <label>
            Theme
            <select
              value={d.prefs.theme}
              onChange={(e) => prefs({ theme: e.target.value as Data['prefs']['theme'] })}
            >
              {['Light', 'Dark', 'Auto'].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <small>
            Reduce motion in your device settings. Adjust automatic switching times in Settings.
          </small>
        </>,
      )}
      <button
        className="primary"
        onClick={() =>
          returnToTour
            ? show(
                <Sheet title="Your sample day" wide>
                  <Today />
                </Sheet>,
              )
            : go('Today')
        }
      >
        View Today
      </button>
    </Sheet>
  )
}

Yours.flow = true
