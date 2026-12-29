
import {SyncLine} from './Connected'
import {Panel8} from './Polished'
import {CalendarRows} from './Calendar'
import { AppleHelp } from './AppleHelp'
import { iphone } from '../core/device'
import { estimate } from '../core/everyday'
import { useState, useEffect } from 'react'
import { Compass, ShieldCheck, Route, ListChecks } from 'lucide-react'
import { Sheet, useApp } from './context'
import { blank, uid, newSeries, type Data } from '../core/model'
import { onDay, starts, openItem, putItem } from '../core/schedule'
import { dayOf, clock, duration, nowMinute, wall } from '../core/time'
import { proactive, lead, windowsFor, type Prep } from '../core/proactive'
import { BridgeLink, Book } from './Intelligence'
import { Editor } from './Tasks'
import { Momentum, Rescue, Thoughts, Budget } from './Everyday'
import { Reset } from './Reset'
import { Trip, TripForm } from './Journey'
import { Toggle } from './common'

export const tools = [
  [
    'stuck',
    'Friction Detective',
    Compass,
    "Find out what's getting in your way and choose a practical next step.",
    "I'm stuck. Why can't I finish this? I need supplies.",
    'Out of pasta sauce? Choose “I need supplies or materials” and add the sauce to your grocery list.',
  ],
  [
    'whatif',
    'What-If Machine',
    Route,
    'Explore different versions of your schedule before making changes.',
    'What if I change my schedule?',
    'Compare a grocery trip now with one later today. Confirm only the time you want.',
  ],
  [
    'ready',
    'Mission Ready',
    ListChecks,
    'Prepare for appointments, errands, projects, and important activities.',
    'Help me prepare for an appointment. What do I need to bring?',
    'Choose an appointment, add documents and enter travel minutes to see when to start.',
  ],
  [
    'safety',
    'The Safety Net',
    ShieldCheck,
    'Understand your saving status, manage backups, and protect your information.',
    "Where is my backup? Did my information save? I can't find my shopping trip.",
    'Check this browser before switching phones. Export a copy and find it in Downloads.',
  ],
] as const
function useStage() {
  const app = useApp(),
    s = app.d.proactive ?? proactive.parse({})
  function update(p: Partial<typeof s>, after?: () => void) {
    app.save({ proactive: { ...s, ...p } }, after)
  }
  return { ...app, s, update }
}
export function StageSettings() {
  const { s, update } = useStage()
  return (
    <section className="card stack">
      <h2>Proactive Companion</h2>
      {tools.slice(0, 3).map(([key, name]) => (
        <Toggle
          key={key}
          value={!s.hidden.includes(key)}
          change={() =>
            update({
              hidden: s.hidden.includes(key) ? s.hidden.filter((k) => k !== key) : [...s.hidden, key],
            })
          }
        >
          {name}
        </Toggle>
      ))}
    </section>
  )
}
export function StageLink({
  tool,
  subject = '',
  label,
}: {
  tool: string
  subject?: string
  label?: string
}) {
  const { show, s } = useStage()
  const [, name, Icon] = tools.find((t) => t[0] === tool)!
  return s.hidden.includes(tool) ? null : (
    <button
      className="outline"
      data-guide={tool}
      onClick={() => show(<StagePanel tool={tool} subject={subject} />)}
    >
      <Icon />
      {label ?? (tool === 'stuck' ? 'Help Me Get Unstuck' : name)}
    </button>
  )
}
export function StagePanel({
  tool,
  subject = '',
  supplyExample = false,
}: {
  tool: string
  subject?: string
  supplyExample?: boolean
}) {
  if (tool === 'stuck') return <Detect subject={subject} supplyExample={supplyExample} />
  if (tool === 'ready') return <Ready subject={subject} />
  if (tool === 'whatif') return <Compare subject={subject} />
  return <Safety />
}
function subjects(d: Data, ref: string) {
  const date = ref.slice(-10)
  const days = new Set([
    dayOf(),
    ...(/^\d{4}-\d\d-\d\d$/.test(date) ? [date] : []),
    ...d.series.filter((x) => x.task.day > dayOf()).map((x) => x.task.day),
  ])
  const items = [...days]
    .sort()
    .flatMap((day) => onDay(d, day))
    .filter((i) => i.key === ref || (i.task.day >= dayOf() && openItem(i)))
  return [
    ...d.projects.map((p) => ({ id: p.id, name: p.title, item: undefined })),
    ...items.map((item) => ({
      id: item.key,
      name: item.task.title + ' · ' + item.task.day + ' ' + (item.task.time || ''),
      item,
    })),
  ]
}
const reasons = [
  'This task feels too big',
  'I don’t know where to start',
  'I need supplies or materials',
  'I ran out of time',
  'I’m waiting for someone',
  'I don’t have the energy right now',
  'I got distracted',
  'Something else',
]
function Detect({ subject, supplyExample }: { subject: string; supplyExample: boolean }) {
  const { s, d, show, update, toast, confirm, save: appSave } = useStage()
  const [id, edit] = useState(''),
    [ref, pick] = useState(subject),
    [note, type] = useState(''),
    [choices, choose] = useState<string[]>(supplyExample ? [reasons[2]] : [])
  const rows = subjects(d, ref),
    selected = rows.find((x) => x.id === ref),
    item = selected?.item
  const j = d.journey,
    trips = j.outings.filter((o) => o.status !== 'Finished')
  const [trip, setTrip] = useState(trips[0]?.id ?? ''),
    [stop, setStop] = useState(''),
    [part, setPart] = useState(supplyExample ? 'Pasta sauce' : '')
  const outing = trips.find((o) => o.id === trip),
    destination = stop || outing?.stops[0]
  const duplicate = outing?.items?.some(
    (x) => x.stop === destination && x.name.trim().toLowerCase() === part.trim().toLowerCase(),
  )
  const previous = s.blocks.find((b) => b.id === id)
  function reset() {
    edit('')
    choose([])
    type('')
    setPart('')
  }
  function record(action = '') {
    const b = {
      id: id || uid(),
      ref,
      name: selected?.name ?? previous?.name ?? 'General',
      at: previous?.at ?? Date.now(),
      note,
      reasons: choices,
      resolved: previous?.resolved ?? false,
      action: action || previous?.action || '',
    }
    update({ blocks: [b, ...s.blocks.filter((x) => x.id !== id)] }, () => {
      reset()
      toast('Obstacle saved')
    })
  }
  const project = d.projects.find((p) => p.id === ref)
  const links = [
    [
      'Break it down',
      <Editor
        item={item}
        draft={item ? undefined : { ...blank(dayOf()), title: project?.title ?? '' }}
      />,
    ],
    ['Momentum Mode', <Momentum item={item} />],
    ['', null],
    ['What-If Machine', <Compare subject={ref} />],
    ['Plan a follow-up', <Editor draft={{ ...blank(dayOf()), title: 'Follow up', minutes: 5 }} />],
    ['Try a shorter start', <Momentum item={item} />],
    ['Focus Rescue', <Rescue />],
    ['Brain Dump', <Thoughts />],
  ] as const
  return (
    <Sheet title="Friction Detective">
      <h3>What’s getting in your way?</h3>
      <label>
        Activity or project
        <select value={ref} onChange={(e) => pick(e.target.value)}>
          <option value="">General</option>
          {rows.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      {reasons.map((r) => (
        <Toggle
          key={r}
          value={choices.includes(r)}
          change={() => choose(choices.includes(r) ? choices.filter((x) => x !== r) : [...choices, r])}
        >
          {r}
        </Toggle>
      ))}
      <label>
        Optional note
        <textarea value={note} maxLength={500} onChange={(e) => type(e.target.value)} />
      </label>
      {iphone && <AppleHelp key={choices.join() + note} text={[...choices, note].join(' ')} />}
      {choices.length > 0 && (
        <>
          <button className="primary" onClick={() => record()}>
            Save obstacle
          </button>
          <small>Save history only if you want to. You can also try a suggestion directly.</small>
        </>
      )}
      {choices.includes(reasons[2]) &&
        (j.disabled.includes('errands') ? (
          <p>Enable Smart Errand Bundling in Settings to link supplies.</p>
        ) : (
          <>
            <label>
              Missing item
              <input maxLength={160} value={part} onChange={(e) => setPart(e.target.value)} />
            </label>
            <button className="outline" onClick={() => show(<TripForm />)}>
              Create a new outing
            </button>
            <small>
              For a new outing, save the destination first, then return here to add the item.
            </small>
            {outing && (
              <>
                <label>
                  Shopping trip
                  <select
                    value={trip}
                    onChange={(e) => {
                      setTrip(e.target.value)
                      setStop('')
                    }}
                  >
                    {trips.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Destination
                  <select value={destination} onChange={(e) => setStop(e.target.value)}>
                    {outing.stops.map((k) => (
                      <option key={k} value={k}>
                        {j.errands.find((x) => x.id === k)?.name}
                      </option>
                    ))}
                  </select>
                </label>
                {duplicate && (
                  <small role="status">
                    Already on this store’s list. Open the trip to edit quantity.
                  </small>
                )}
                <button
                  data-guide="supply"
                  className="primary"
                  disabled={duplicate || !part.trim() || !destination}
                  onClick={() =>
                    confirm({
                      title: 'Add to Shopping List',
                      message:
                        part +
                        ' · ' +
                        outing.name +
                        (ref ? ' · Also add to Mission Ready for ' + selected?.name : ''),
                      accept: 'Save item',
                      action: () => {
                        const product = {
                          id: uid(),
                          name: part.trim(),
                          quantity: '',
                          done: false,
                          stop: destination!,
                        }
                        const l = s.lists.find((x) => x.ref === ref) ?? empty(ref, selected?.name ?? '')
                        const lists = ref
                          ? [
                              ...s.lists.filter((x) => x.ref !== ref),
                              {
                                ...l,
                                steps: [
                                  ...l.steps,
                                  {
                                    name: product.name,
                                    minutes: 0,
                                    done: false,
                                    product: product.id,
                                  },
                                ],
                              },
                            ]
                          : s.lists
                        const blocks = id
                          ? s.blocks.map((b) =>
                              b.id === id
                                ? { ...b, action: 'Added ' + product.name + ' to ' + outing.name }
                                : b,
                            )
                          : s.blocks
                        const next = { ...outing, items: [...(outing.items ?? []), product] }
                        appSave(
                          {
                            journey: {
                              ...j,
                              outings: j.outings.map((o) => (o.id === trip ? next : o)),
                            },
                            proactive: { ...s, lists, blocks },
                          },
                          () => show(<Trip id={trip} justSaved />),
                        )
                      },
                    })
                  }
                >
                  Add to Shopping List
                </button>
              </>
            )}
          </>
        ))}
      {links.map(([label, panel], i) =>
        label && choices.includes(reasons[i]) && !(i === 3 && s.hidden.includes('whatif')) ? (
          <button
            key={label}
            className="outline"
            onClick={() => {
              if (id) record(label)
              show(panel)
            }}
          >
            {label}
          </button>
        ) : null,
      )}
      <StageLink tool="ready" subject={ref} />
      {project && <BridgeLink project={project} />}
      <div className="actions">
        {!d.companion.disabled.includes('playbook') && (
          <button onClick={() => show(<Book />)}>My Personal Playbook</button>
        )}
        <button onClick={() => show(<Reset />)}>Reset my day</button>
      </div>
      <h3>Obstacle history</h3>
      {reasons.map((r) => {
        const n = s.blocks.filter((b) => b.ref === ref && b.reasons.includes(r)).length
        return n > 1 ? (
          <small key={r}>
            {r} · reported {n} times for this selection. Try a preparation checklist.
          </small>
        ) : null
      })}
      {s.blocks.map((b) => (
        <article className="compassCard stack" key={b.id}>
          <strong>
            {b.name} · {new Date(b.at).toLocaleDateString()}
          </strong>
          <p>
            {b.reasons.join(' · ')} {b.note}
          </p>
          <small>{b.action}</small>
          <Toggle
            value={b.resolved}
            change={() =>
              update({
                blocks: s.blocks.map((x) => (x.id === b.id ? { ...b, resolved: !b.resolved } : x)),
              })
            }
          >
            Resolved
          </Toggle>
          <div className="actions">
            <button
              className="outline"
              onClick={() => {
                edit(b.id)
                pick(b.ref)
                choose(b.reasons)
                type(b.note)
                document.querySelector('dialog[open]')?.scrollTo(0, 0)
              }}
            >
              Edit obstacle
            </button>
            <button
              onClick={() =>
                confirm({
                  title: 'Delete obstacle?',
                  message: b.name,
                  accept: 'Delete',
                  action: () => {
                    update({ blocks: s.blocks.filter((x) => x.id !== b.id) })
                    reset()
                  },
                })
              }
            >
              Delete obstacle
            </button>
          </div>
        </article>
      ))}
    </Sheet>
  )
}
function empty(ref: string, name: string): Prep {
  return { ref, name, id: uid(), travel: 0, buffer: 0, steps: [], notify: false }
}
import { scheduleTrip, totalMinutes, stops } from '../core/journey'
function Amount({
  label,
  value,
  set,
  min = 0,
}: {
  label: string
  value: number
  set: (n: number) => void
  min?: number
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={1440}
        value={value || ''}
        placeholder="0"
        onChange={(e) => set(Math.max(0, Math.min(1440, Math.floor(Number(e.target.value)))))}
      />
    </label>
  )
}
const time = (t: number) => wall(nowMinute(new Date(t)))
function Compare({ subject }: { subject: string }) {
  const { d, now, confirm, save, show, close, s, returnToTour } = useStage()
  const day = dayOf(new Date(now))
  const all = onDay(d, day).filter(openItem),
    options = all.filter((i) => !i.task.fixed && i.key !== d.timer?.key)
  const trips = d.journey.outings.filter(
    (o) => !o.series && o.status !== 'Finished' && !d.journey.disabled.includes('errands'),
  )
  const [ref, pick] = useState(
    [...options.map((i) => i.key), ...trips.map((o) => o.id)].includes(subject) ? subject : '',
  )
  const item = options.find((i) => i.key === ref),
    trip = trips.find((o) => o.id === ref)
  const [title, type] = useState(''),
    [mins, set] = useState(30),
    [after, when] = useState(''),
    [error, warn] = useState('')
  const name = item?.task.title ?? trip?.name ?? title.trim()
  const minutes = trip ? totalMinutes(stops(d, trip)) : (item?.task.minutes ?? mins)
  const l = s.lists.find((l) => l.ref === ref),
    extra = l ? lead(l) : 0
  const history = item && d.prefs.coach !== false ? estimate(d, item.group) : null
  const group = item?.group
  const remaining = all
    .filter((x) => !x.task.time && x.key !== ref)
    .sort((a, b) => Number(b.task.priority === 'High') - Number(a.task.priority === 'High'))
  const demand = remaining.reduce((n, i) => n + i.task.minutes, 0)
  const deadline = d.projects.find((p) => group && p.groups.includes(group))?.target
  const { busy, gap, slots, free } = windowsFor(d, now, minutes, after, item, extra)
  const upcoming = busy.filter((x) => x.i.task.fixed)
  function apply(t: number) {
    const at = time(t)
    confirm({
      title: 'Apply this time?',
      message:
        name +
        ' · ' +
        (item?.task.time ?? 'Unscheduled') +
        ' → ' +
        clock(at) +
        ' today. Other activities stay in place.',
      accept: 'Apply schedule',
      action: () => {
        try {
          if (
            !windowsFor(d, returnToTour ? now : Date.now(), minutes, after, item, extra).slots.includes(
              t,
            )
          )
            throw Error('The available times changed. Review again.')
          const patch = trip
            ? scheduleTrip(d, trip, day, at, false)
            : item
              ? { changes: putItem(d, { ...item, task: { ...item.task, time: at } }) }
              : {
                  series: [...d.series, newSeries({ ...blank(day), title: name, minutes, time: at })],
                }
          save(patch, () => show(<Undo before={d} subject={ref} />))
        } catch (e) {
          warn((e as Error).message)
        }
      },
    })
  }
  return (
    <Sheet title="What-If Machine" wide>
      <p>
        What if I fit one activity into today? Compare open times. Nothing changes until you confirm.
      </p>
      <label>
        Activity or outing
        <select
          value={ref}
          onChange={(e) => {
            pick(e.target.value)
            warn('')
          }}
        >
          <option value="">New activity or break</option>
          {options.map((i) => (
            <option key={i.key} value={i.key}>
              {i.task.title} · {i.task.priority} priority
            </option>
          ))}
          {trips.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      {!ref && (
        <div className="grid2">
          <label>
            Activity name
            <input value={title} maxLength={160} onChange={(e) => type(e.target.value)} />
          </label>
          <Amount label="Minutes" value={mins} min={1} set={set} />
        </div>
      )}
      <label>
        Start no earlier than
        <input type="time" value={after} onChange={(e) => when(e.target.value)} />
      </label>
      <small>
        Today · {duration(minutes)} {trip ? 'including entered travel' : ''} · {extra} min preparation
        and travel · {gap} min between activities. Untimed tasks reserve no time.
      </small>
      {history && (
        <small>
          Past sessions · {history.median} min median across {history.count} sessions. Using your planned
          duration.
        </small>
      )}
      <details>
        <summary>Protected time · {busy.length} blocks</summary>
        {busy.map(({ i }) => (
          <p key={i.key}>
            {i.task.time} · {i.task.title} · {duration(i.task.minutes)} {i.task.fixed ? '· Fixed' : ''}
          </p>
        ))}
      </details>
      {upcoming.length > 0 && (
        <small>
          Next fixed block · {upcoming[0].i.task.title} at {upcoming[0].i.task.time}. Openings exclude
          appointments, preparation and transitions.
        </small>
      )}
      {remaining.length > 0 && (
        <details>
          <summary>Still untimed · {duration(demand)}</summary>
          {remaining.map((i) => (
            <p key={i.key}>
              {i.task.title} · {i.task.priority} priority · {duration(i.task.minutes)}
            </p>
          ))}
          {demand > free - minutes - extra && (
            <strong>These tasks won’t all fit. Protect your priorities or try Reset my day.</strong>
          )}
        </details>
      )}
      {deadline && (
        <p>
          Project target {deadline}
          {deadline <= day ? ' · Check this deadline before moving the task.' : ''}
        </p>
      )}
      {!slots.length && (
        <strong>
          No uninterrupted slot fits before the end of your day. Try less time or use Reset my day.
        </strong>
      )}
      <div className="possibilities">
        {slots.map((t, i) => (
          <article className="compassCard stack" key={t}>
            <small>
              {i === 0
                ? 'Earliest opening'
                : i === slots.length - 1
                  ? 'Latest opening'
                  : 'Middle opening'}
            </small>
            <h3>{clock(time(t))}</h3>
            <strong>{name || 'New activity'}</strong>
            <small>
              {item?.task.time ?? 'Unscheduled'} → {time(t)}–{time(t + minutes * 60000)}
            </small>
            <p>{duration(free - minutes - extra)} free</p>
            <details>
              <summary>Day preview</summary>
              {[
                ...busy.map(({ i }) => ({ at: starts(i), text: i.task.title })),
                { at: t, text: name || 'New activity' },
              ]
                .sort((a, b) => a.at - b.at)
                .map((x, k) => (
                  <div key={k} className={x.at === t ? 'proposalTime' : ''}>
                    {time(x.at)} · {x.text}
                  </div>
                ))}
            </details>
            <small>
              {i === 0 ? 'Finish sooner' : 'More time beforehand'} · No other moves or postponements
            </small>
            <button
              className="primary"
              disabled={!name || !minutes || (!!ref && !item && !trip)}
              onClick={() => apply(t)}
            >
              Review {time(t)}
            </button>
          </article>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="outline" onClick={close}>
        Keep original schedule
      </button>
      <div className="actions">
        <button onClick={() => show(<Budget day={day} />)}>Time budget</button>
        <button onClick={() => show(<Reset />)}>Reset my day</button>
        <StageLink tool="ready" subject={item?.key} />
      </div>
    </Sheet>
  )
}
function Undo({ before, subject }: { before: Data; subject: string }) {
  const { save, close, d } = useApp()
  return (
    <Sheet title="Schedule updated">
      <button
        className="outline"
        onClick={() =>
          save({ series: before.series, changes: before.changes, journey: before.journey }, close)
        }
      >
        Undo schedule
      </button>
      <StageLink
        tool="ready"
        subject={onDay(d, dayOf()).find((i) => i.group === subject)?.key ?? subject}
      />
    </Sheet>
  )
}
const templates = [
  ['Appointment', 'Gather documents', 'Write down questions', 'Check location'],
  ['Project', 'Check parts', 'Gather tools', 'Review last notes', 'Prepare workspace'],
  ['Shopping', 'Review lists', 'Check destinations', 'Bring bags'],
]
function Ready({ subject }: { subject: string }) {
  const { s, d, update, toast } = useStage()
  const [ref, pick] = useState(subject),
    rows = subjects(d, ref),
    row = rows.find((r) => r.id === ref)
  const [l, set] = useState(
    () => s.lists.find((x) => x.ref === subject) ?? empty(subject, row?.name ?? ''),
  )
  const [adding, write] = useState('')
  const [name, type] = useState(''),
    [template, select] = useState('')
  const item = row?.item,
    at = item?.task.time ? starts(item) : null
  const project = d.projects.find((p) => p.id === ref)
  function patch(p: Partial<Prep>) {
    set({ ...l, ...p })
  }
  function step(i: number, p: Partial<Prep['steps'][number]>) {
    patch({ steps: l.steps.map((x, n) => (n === i ? { ...x, ...p } : x)) })
  }
  const valid = l.steps.length > 0 && l.steps.every((x) => x.name.trim())
  return (
    <Sheet title="Mission Ready">
      {iphone && <CalendarRows day={item?.task.day??dayOf()} privateView/>}
      {iphone && (
        <small>
          For scheduled outings, enable preparation reminders here. Use Planner → Smart Errand Bundling →
          Saved outings to review each stop’s arrival region.
        </small>
      )}
      <small>
        Choose a plan first. Add steps or use a template, then save your checklist before switching
        activities.
      </small>
      <label>
        Choose an activity or project
        <select
          value={ref}
          onChange={(e) => {
            const id = e.target.value
            pick(id)
            write('')
            select('')
            type('')
            set(
              s.lists.find((x) => x.ref === id) ?? empty(id, rows.find((r) => r.id === id)?.name ?? ''),
            )
          }}
        >
          <option value="">Select or build a template</option>
          {rows.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
          {s.lists
            .filter((x) => !rows.some((r) => r.id === x.ref))
            .map((x) => (
              <option key={x.ref} value={x.ref}>
                {x.name} · saved list
              </option>
            ))}
        </select>
      </label>
      <article className="compassCard stack">
        <h3>
          Ready to go · {l.steps.filter((x) => x.done).length}/{l.steps.length}
        </h3>
        <strong>{row?.name ?? l.name}</strong>
        <progress max={l.steps.length || 1} value={l.steps.filter((x) => x.done).length} />
        <p>
          {lead(l)} min total ·{' '}
          {at
            ? 'Start ' + new Date(at - lead(l) * 60000).toLocaleString()
            : 'Choose a timed activity for a start time'}
        </p>
        <strong>
          {l.steps.find((x) => !x.done)?.name || (valid ? 'All set' : 'Add your first step')}
        </strong>
      </article>
      <div className="actions">
        {templates.map(([title, ...names]) => (
          <button
            className="outline"
            key={title}
            onClick={() =>
              patch({
                steps: [...l.steps, ...names.map((name) => ({ name, minutes: 0, done: false }))],
              })
            }
          >
            + {title}
          </button>
        ))}
      </div>
      {s.templates.map((t) => (
        <button
          key={t.id}
          className="outline"
          onClick={() => {
            select(t.id)
            type(t.name)
            patch({ travel: t.travel, buffer: t.buffer, steps: [...l.steps, ...t.steps] })
          }}
        >
          Use {t.name}
        </button>
      ))}
      {l.steps.map((x, i) => {
        const trip = d.journey.outings.find((o) => o.items?.some((y) => y.id === x.product))
        return (
          <div key={i} className="stack compassCard">
            <Toggle
              guide={i === 0 ? 'checkReady' : undefined}
              value={x.done}
              change={(done) => step(i, { done })}
            >
              {x.name || 'New step'}
            </Toggle>
            {trip && (
              <small>
                {trip.name} ·{' '}
                {trip.items?.find((y) => y.id === x.product)?.done ? 'Purchased' : 'On shopping list'} ·
                Check above when in hand.
              </small>
            )}
            <details>
              <summary>Edit · {x.minutes} min</summary>
              <label>
                Step name
                <input
                  maxLength={160}
                  value={x.name}
                  onChange={(e) => step(i, { name: e.target.value })}
                />
              </label>
              <Amount
                label="Preparation minutes"
                value={x.minutes}
                set={(minutes) => step(i, { minutes })}
              />
              <div className="actions">
                <button
                  disabled={!i}
                  onClick={() => {
                    const steps = [...l.steps]
                    steps.splice(i - 1, 0, ...steps.splice(i, 1))
                    patch({ steps })
                  }}
                >
                  Move up
                </button>
                <button onClick={() => patch({ steps: l.steps.filter((_, n) => n !== i) })}>
                  Remove
                </button>
              </div>
            </details>
          </div>
        )
      })}
      <label>
        New step
        <input maxLength={160} value={adding} onChange={(e) => write(e.target.value)} />
      </label>
      <button
        className="outline"
        disabled={!adding.trim()}
        onClick={() => {
          patch({ steps: [...l.steps, { name: adding.trim(), minutes: 0, done: false }] })
          write('')
        }}
      >
        Add step
      </button>
      <div className="grid2">
        <Amount label="Travel minutes" value={l.travel} set={(travel) => patch({ travel })} />
        <Amount label="Buffer minutes" value={l.buffer} set={(buffer) => patch({ buffer })} />
      </div>
      {at && (
        <>
          <Toggle value={l.notify} change={(notify) => patch({ notify })}>
            Remind me when preparation starts
          </Toggle>
          <small>
            Requires reminders in Settings. Keep the app open. Locked-screen delivery is not guaranteed.
          </small>
        </>
      )}
      <button
        className="primary"
        disabled={!ref || !valid}
        onClick={() =>
          update({ lists: [...s.lists.filter((x) => x.ref !== ref), l] }, () => toast('Checklist saved'))
        }
      >
        Save checklist
      </button>
      <details>
        <summary>Save reusable template</summary>
        <label>
          Template name
          <input value={name} maxLength={160} onChange={(e) => type(e.target.value)} />
        </label>
        {template && <button onClick={() => select('')}>Save as a new template instead</button>}
        <button
          className="outline"
          disabled={!valid || !name.trim()}
          onClick={() => {
            const t = {
              ...l,
              id: template || uid(),
              name,
              ref: '',
              notify: false,
              steps: l.steps.map((x) => ({ ...x, done: false, product: undefined })),
            }
            update({ templates: [...s.templates.filter((x) => x.id !== t.id), t] }, () =>
              toast('Template saved'),
            )
            select(t.id)
          }}
        >
          {template ? 'Update template' : 'Save template'}
        </button>
      </details>
      {project && <BridgeLink project={project} />}
      <StageLink tool="whatif" subject={ref} />
    </Sheet>
  )
}
function lastExport() {
  try {
    return Number(localStorage.getItem('adhd.export')) || 0
  } catch {
    return 0
  }
}
export function recordExport() {
  try {
    localStorage.setItem('adhd.export', String(Date.now()))
  } catch {
    /* Device history unavailable */
  }
}
export function BackupNudge() {
  const { s, now, show } = useStage()
  return s.frequency && now - lastExport() >= s.frequency * 86400000 ? (
    <button className="outline" onClick={() => show(<Safety />)}>
      Backup recommended · The Safety Net
    </button>
  ) : null
}
function Safety() {
  const { show, s, update, confirmed, storageError, status, d, go, returnToTour } = useStage()
  const [persist, set] = useState('Unavailable'),
    [online, signal] = useState(navigator.onLine)
  useEffect(() => {
    navigator.storage
      ?.persisted?.()
      .then((v) => set(v ? 'Granted' : 'Not granted'))
      .catch(() => set('Unknown'))
    const sync = () => signal(navigator.onLine)
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])
  const last = returnToTour ? 0 : lastExport()
  return (
    <Sheet title="The Safety Net"><small>Private meal journal and dashboard settings are part of your unencrypted local backup. Verify the file in a private folder.</small><SyncLine/>
      <article className="compassCard stack">
        <ShieldCheck />
        {iphone && (
          <small>
            Independent iPhone library · Saved locations are private backup data. Review or remove them
            in Settings → iPhone Features &amp; Permissions.
          </small>
        )}
        <h3>
          {returnToTour
            ? 'Example · Saved locally'
            : storageError
              ? 'Storage warning'
              : status === 'Saving…'
                ? 'Unsaved changes · Saving…'
                : confirmed
                  ? 'Saved locally'
                  : 'Local library open'}
        </h3>
        <p>
          {storageError || status || 'No pending app save reported. Finish and save any open forms.'}
        </p>
        <small>
          Local database available · Last confirmed write this session ·{' '}
          {confirmed ? new Date(confirmed).toLocaleString() : 'None observed'}
        </small>
        <small>
          {iphone ? 'Device' : 'Browser'} reports {online ? 'online' : 'offline'} · Persistent storage ·{' '}
          {persist} · No automatic sync
        </small>
      </article>
      <button className="outline" onClick={()=>show(<Panel8 tool="feedback8"/>)}>Report a Problem</button>
      <button className="outline" onClick={()=>show(<Panel8 tool="sync8"/>)}>Sync &amp; Devices</button>
      <h3>{!last || Date.now() - last > 30 * 86400000 ? 'Backup recommended' : 'Backup history'}</h3>
      <p>
        {iphone ? 'Last completed share action' : 'Last download requested here'} ·{' '}
        {last ? new Date(last).toLocaleString() : 'None recorded'}. Check Files or Downloads to verify
        the file exists.
      </p>
      <p>
        Export JSON or a compressed copy if available. Both include private notes, media, drafts, and
        plans. Keep the file private.
      </p>
      <label>
        In-app backup prompt
        <select value={s.frequency} onChange={(e) => update({ frequency: Number(e.target.value) })}>
          {[0, 7, 30, 90].map((n) => (
            <option key={n} value={n}>
              {n ? 'Every ' + n + ' days' : 'Off'}
            </option>
          ))}
        </select>
      </label>
      <button
        className="primary"
        onClick={() => {
          go('Settings')
          requestAnimationFrame(() =>
            document.getElementById('backups')?.scrollIntoView({ block: 'center' }),
          )
        }}
      >
        Open export and restore
      </button>
      <small>
        To restore, export your current copy first. Choose Import backup, inspect the totals and confirm
        only if you want to replace this library.
      </small>
      <details>
        <summary>Can’t find your information?</summary>
        <p>
          Return to the browser or Home Screen app you used. Safari can have a separate library. Check
          Saved outings, drafts and save warnings. Export accessible records before troubleshooting.
          Avoid reinstalling or clearing site data. Either can erase local files, and browsers can
          reclaim space.
        </p>
        <small>
          {d.drafts?.length ?? 0} drafts · {d.journey.outings.length} saved outings
        </small>
      </details>
    </Sheet>
  )
}
