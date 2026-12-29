import {visible} from '../core/nourish'
import { configured } from '../core/connection'
import { useState } from 'react'
import { Mic, ShoppingBag, Smartphone, Cloud, MessagesSquare, Route } from 'lucide-react'
import { change, match, type Op, type request } from '../core/shopping'
import { project, importTrips } from '../core/localShopping'
import { iphone } from '../core/device'
import { Sheet, useApp } from './context'
import { Talk } from './Talk'
import { Errands, Trip } from './Journey'
import { Connected } from './Connected'
import type { z } from 'zod'
export const voiceTools = [
  [
    'voice9',
    'Voice Assistants & Connections',
    MessagesSquare,
    'Find voice tools and check what works on this device.',
    'Review commands before sharing a list. Web and iPhone.',
  ],
  [
    'groceries9',
    'Smarter Talk It Out',
    Mic,
    'Turn spoken or typed thoughts into shopping lists.',
    'Try “Add two gallons of milk to Big Y.” Typing works offline. Speech depends on your device.',
  ],
  [
    'errands9',
    'Voice-Powered Errands',
    Route,
    'Group items by store and review one outing.',
    'Choose one date for both stores, then order your stops. Web and iPhone.',
  ],
  [
    'siri9',
    'Siri Shopping Assistant',
    Smartphone,
    iphone
      ? 'Native preview · Device testing pending.'
      : 'Requires the native iPhone build. Unavailable on the web.',
    'Use Add Shopping Item in Shortcuts, then review milk in the app.',
  ],
  [
    'alexa9',
    'Alexa Shopping Assistant',
    ShoppingBag,
    'Setup guide · Skill not publicly available.',
    'After activation, try “Alexa, ask All Days to add milk to my Big Y list.”',
  ],
  [
    'connected9',
    'Connected Shopping',
    Cloud,
    configured
      ? 'Review account access before sharing trips.'
      : 'Optional account sync · Service not yet configured.',
    'Check pending changes before sharing a shopping trip. Local saves work offline.',
  ],
] as const
export const kitchen = 'I need dog food, paper towels, milk, and eggs.'
export function VoiceCenter() {
  const { show,d } = useApp()
  return (
    <section className="card stack">
      <h2>Voice Assistants &amp; Connections</h2>
      {visible(d,'talk')&&<small>Talk It Out is available here. Typing works without a microphone.</small>}
      {voiceTools.filter(([key])=>key!=='groceries9'||visible(d,'talk')).map(([key, name, Icon]) => (
        <button
          className="outline"
          key={key}
          data-guide={key}
          onClick={() => show(<VoicePanel tool={key} />)}
        >
          <Icon aria-hidden />
          {key === 'voice9'
            ? 'Voice command guide'
            : key === 'groceries9'
              ? 'Open Talk It Out'
              : name}
        </button>
      ))}
    </section>
  )
}
export function VoicePanel({ tool }: { tool: string }) {
  const { show, returnToTour } = useApp()
  if (tool === 'groceries9')
    return <Talk demo={!!returnToTour} seed={returnToTour ? kitchen : undefined} />
  const row = voiceTools.find((r) => r[0] === tool)!
  return (
    <Sheet title={row[1]}>
      <p className="script">One list, one step at a time</p>
      <strong>{row[3]}</strong>
      <p>{row[4]}</p>
      {tool === 'connected9' && <Connected />}
      {tool === 'siri9' && (
        <p>
          On a supported iPhone with the native test app, open Shortcuts, create a shortcut and
          search for All Days Have Direction. Choose Add Shopping Item, Read Shopping List or Mark
          Item Purchased. Give it a short name and ask Siri to run it. Unlock and review the trip,
          store and item before saving. Siri may need a connection. Local edits work offline.
        </p>
      )}
      {tool === 'alexa9' && (
        <>
          <p>
            Setup preview only. When testing is authorized, enable the invited skill in Alexa. Link
            the same shopping account, review selected trips in Connected Shopping, allow Alexa and
            confirm sync.
          </p>
          <p>
            Try “read my shopping list” or “mark milk as purchased”. Say “cancel” to stop. Anyone
            near the speaker could change the linked list. Detailed reading is off by default.
            Disable the skill in Alexa to unlink it.
          </p>
        </>
      )}
      {tool === 'voice9' &&
        voiceTools.slice(1).map(([key, name, , info]) => (
          <details key={key}>
            <summary>{name}</summary>
            <p>{info}</p>
            <button className="outline" onClick={() => show(<VoicePanel tool={key} />)}>
              Open {name}
            </button>
          </details>
        ))}
      {tool === 'errands9' && (
        <p>
          In Talk It Out, say or type “I need bread from Big Y and soap from Walmart.” Review each
          store. Use a shared new trip name, or select the same saved trip for both. Enter travel
          minutes for each new stop. Open Saved outings to edit the order and schedule it. Mission
          Ready helps with preparation.
        </p>
      )}
      <button className="primary" onClick={() => show(<Shopping />)}>
        Review shopping list
      </button>
      <button className="outline" onClick={() => show(<Errands />)}>
        Open Smart Errand Bundling
      </button>
    </Sheet>
  )
}
const labels = {
  read: 'Read shopping list',
  open: 'Open shopping trip',
  create: 'Create shopping trip',
  add: 'Add shopping item',
  check: 'Mark item purchased',
  undo: 'Undo purchased item',
  move: 'Move to another store',
  edit: 'Edit item',
  remove: 'Remove item',
  store: 'Add a store',
  drop: 'Remove empty store',
  rename: 'Rename trip',
  finish: 'Finish trip',
  reopen: 'Reopen trip',
  delete: 'Delete trip',
}
export function Shopping({ input }: { input?: z.infer<typeof request> }) {
  const { d, save, show, toast, confirm, status } = useApp()
  const [action, choose] = useState<Op['action']>(input?.action || 'read'),
    [name, write] = useState(input?.value || ''),
    [trip, pick] = useState(''),
    [item, select] = useState(''),
    [store, assign] = useState(''),
    [stop, dest] = useState(''),
    [quantity, count] = useState(''),
    [error, warn] = useState('')
  const t = d.journey.outings.find((t) => t.id === trip),
    items = t?.items || []
  const stores = d.journey.errands.filter((e) => t?.stops.includes(e.id))
  const single = ['check', 'undo', 'edit', 'remove', 'move'].includes(action)
  function reset() {
    select('')
    assign('')
    dest('')
    warn('')
    count('')
  }
  function submit() {
    try {
      if (action === 'create' && d.journey.outings.some((o) => match(o.name, name)))
        throw Error('Choose a different trip name.')
      const current = project(d, [trip])
      const next = change(current, {
        action,
        trip: trip || undefined,
        item: item || undefined,
        stop: stop || undefined,
        name: name.trim() || undefined,
        quantity,
        store: store.trim() || undefined,
        confirm: true,
      })
      const journey = importTrips(d, next, action === 'delete' ? [trip] : [])
      const commit = () =>
        save({ journey }, () => {
          toast('Shopping saved on this device.')
          show(next.length ? <Trip id={next[0].id} /> : <Errands />)
        })
      if (['remove', 'drop', 'finish', 'delete'].includes(action))
        confirm({
          title: labels[action] + '?',
          message:
            (items.find((i) => i.id === item)?.name ||
              stores.find((e) => e.id === stop)?.name ||
              '') +
            ' · ' +
            t?.name +
            (action === 'delete'
              ? ' and all its shopping items. Errand records stay in your library.'
              : ''),
          accept: labels[action],
          action: commit,
          danger: true,
        })
      else commit()
    } catch (e) {
      warn(
        e instanceof Error && e.name !== 'ZodError'
          ? e.message
          : 'Check names, quantities and destinations.',
      )
    }
  }
  return (
    <Sheet title="Shopping review">
      {input && <small>Shortcut request · {input.value} · Check the details before saving.</small>}
      <label>
        Action
        <select
          value={action}
          onChange={(e) => {
            choose(e.target.value as Op['action'])
            write('')
            reset()
          }}
        >
          {Object.entries(labels).map(([a, l]) => (
            <option key={a} value={a}>
              {l}
            </option>
          ))}
        </select>
      </label>
      {action !== 'create' && (
        <label>
          Trip
          <select
            value={trip}
            onChange={(e) => {
              pick(e.target.value)
              reset()
            }}
          >
            <option value="">Choose a trip</option>
            {d.journey.outings.map((o, i) => (
              <option key={o.id} value={o.id}>
                {action === 'open' && input?.value && match(o.name, input.value) ? 'Match · ' : ''}
                {i + 1}. {o.name} · {o.status}
              </option>
            ))}
          </select>
        </label>
      )}
      {action === 'read' &&
        d.journey.outings
          .filter((o) => (trip ? o.id === trip : o.status !== 'Finished'))
          .map((o) => (
            <section className="compassCard stack" key={o.id}>
              <strong>{o.name}</strong>
              {o.stops.map((id) => (
                <p key={id}>
                  {d.journey.errands.find((e) => e.id === id)?.name} ·{' '}
                  {o.items
                    ?.filter((i) => i.stop === id && !i.done)
                    .map((i) => i.quantity + ' ' + i.name)
                    .join(', ') || 'Nothing left'}
                </p>
              ))}
              <button className="outline" onClick={() => show(<Trip id={o.id} />)}>
                View outing
              </button>
            </section>
          ))}
      {action === 'read' && !d.journey.outings.length && (
        <p>No trips yet. Choose Create shopping trip above.</p>
      )}
      {single && (
        <label>
          Original item
          <select
            value={item}
            onChange={(e) => {
              select(e.target.value)
              const i = items.find((i) => i.id === e.target.value)
              if (i) {
                write(i.name)
                count(i.quantity)
              }
            }}
          >
            <option value="">Check the item and store</option>
            {items.map((i, n) => (
              <option key={i.id} value={i.id}>
                {input?.value && match(input.value, i.name) ? 'Match · ' : ''}
                {n + 1}. {i.name} · {i.quantity} {stores.find((s) => s.id === i.stop)?.name} ·{' '}
                {i.done ? 'Purchased' : 'Needed'}
              </option>
            ))}
          </select>
        </label>
      )}
      {['add', 'create', 'edit', 'rename'].includes(action) && (
        <label>
          Name
          <input maxLength={160} value={name} onChange={(e) => write(e.target.value)} />
        </label>
      )}
      {['add', 'edit'].includes(action) && (
        <label>
          Quantity
          <input maxLength={40} value={quantity} onChange={(e) => count(e.target.value)} />
        </label>
      )}
      {['move', 'add', 'drop'].includes(action) && (
        <label>
          Destination
          <select
            value={stop}
            onChange={(e) => {
              dest(e.target.value)
              assign('')
            }}
          >
            <option value="">{action === 'drop' ? 'Choose a store' : 'New store'}</option>
            {stores.map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {!stop && ['create', 'store', 'add', 'move'].includes(action) && (
        <label>
          New store
          <input
            placeholder={action === 'create' ? 'Unsorted' : ''}
            maxLength={160}
            value={store}
            onChange={(e) => assign(e.target.value)}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      {action === 'open' ? (
        <button className="primary" disabled={!trip} onClick={() => show(<Trip id={trip} />)}>
          View outing
        </button>
      ) : (
        action !== 'read' && (
          <button
            className="primary"
            onClick={submit}
            disabled={status === 'Saving…' || (!trip && action !== 'create') || (single && !item)}
          >
            Confirm · {labels[action]}
          </button>
        )
      )}
    </Sheet>
  )
}
