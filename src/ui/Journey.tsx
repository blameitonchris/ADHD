import {visible} from '../core/nourish'
import {Shopping} from './Voice'
import {iphone} from '../core/device'
import {DestinationEditor} from "./IPhone"
import { StageLink } from './Proactive'
import { useDraft } from './Draft'
import { draftForms } from '../core/model'
import { useState, useMemo } from 'react'
import { Map, Route, BookOpen, BookMarked, Sparkles, Star, ChevronRight } from 'lucide-react'
import { Sheet, useApp } from './context'
import { Move, Toggle } from './common'
import { Note, MediaList } from './Journal'
import { ProjectForm } from './Projects'
import { BridgeLink } from './Intelligence'
import { Atlas } from './Atlas'
import {
  type Data,
  type Project,
  type Item,
  type Win,
  type Chapter,
  type Adventure,
  type Landmark,
  type Section,
  type Errand,
  type Outing,
  type Purchase,
  uid,
  landscapes,
} from '../core/model'
import { dayOf, spent, localDate } from '../core/time'
import { projectTime, belongs } from '../core/projects'
import {
  put,
  bundles,
  linked,
  stops,
  stopInfo,
  stopFrom,
  totalMinutes,
  scheduleTrip,
  markStop,
  endTrip,
  memories,
  recap,
  references,
} from '../core/journey'
import { download } from '../core/storage'
import { begin } from '../core/timer'
import { openItem } from '../core/schedule'

type J = Data['journey']
type Key = J['disabled'][number]
export const menu = [
  ['maps', 'Adventure Map', 'Explore your projects', Map, Maps],
  ['errands', 'Smart Errand Bundling', 'Plan a single outing', Route, Errands],
  ['wins', 'Little Wins Vault', 'Keep what matters', Sparkles, Vault],
  ['manual', 'My Personal Operating Manual', 'Revisit what works for you', BookMarked, Manual],
  ['chapters', 'Your Life in Chapters', 'Arrange selected memories', BookOpen, Chapters],
] as const
function useJourney() {
  const app = useApp(),
    j = app.d.journey
  const enabled = (k: Key) => !j.disabled.includes(k)
  const update = (patch: Partial<J>, done?: () => void) =>
    app.save({ journey: { ...j, ...patch } }, done)
  return {
    ...app,
    j,
    enabled,
    update,
    today: dayOf(new Date(app.now)),
    back: () => app.show(<Journey />),
  }
}
function input(
  label: string,
  value: string,
  set: (v: string) => void,
  required = false,
  max = 160,
) {
  return (
    <label data-guide={label}>
      {label}
      <input
        required={required}
        pattern={required ? '.*\\S.*' : undefined}
        value={value}
        maxLength={max}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
function area(label: string, value: string, set: (v: string) => void) {
  return (
    <label>
      {label}
      <textarea maxLength={20000} value={value} onChange={(e) => set(e.target.value)} />
    </label>
  )
}
function date(label: string, value: string | null, set: (v: string) => void, required = false) {
  return (
    <label>
      {label}
      <input
        type="date"
        required={required}
        min="1900-01-01"
        max="9999-12-31"
        value={value ?? ''}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
function select(
  label: string,
  value: string | null,
  options: string[][],
  set: (v: string) => void,
  empty = 'None',
) {
  return (
    <label>
      {label}
      <select value={value ?? ''} onChange={(e) => set(e.target.value)}>
        {empty && <option value="">{empty}</option>}
        {options.map(([id, t]) => (
          <option value={id} key={id}>
            {t}
          </option>
        ))}
      </select>
    </label>
  )
}
function flip(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}
export function JourneyLink({ tool, project }: { tool?: Key; project?: Project }) {
  const { show, enabled, j,d } = useJourney()
  const m = menu.find((x) => x[0] === tool)
  if (m) {
    const [k, name, , Icon, Panel] = m
    return enabled(k) ? (
      <button
        className="outline"
        data-guide={k}
        onClick={() => show(project ? <Trail id={project.id} /> : <Panel />)}
      >
        <Icon />
        {name}
      </button>
    ) : null
  }
  return visible(d,'journey')&&j.disabled.length < 5 ? (
    <button className="outline" data-guide="journey" onClick={() => show(<Journey />)}>
      <Map />
      My Journey
    </button>
  ) : null
}
export function JourneySettings() {
  const { j, update, enabled } = useJourney()
  return (
    <section className="card stack">
      <h2>My Journey</h2>
      <small>Hiding a tool keeps your records and scheduled activities.</small>
      {menu.map(([k, name]) => (
        <Toggle
          key={k}
          value={enabled(k)}
          change={() =>
            update({
              disabled: enabled(k) ? [...j.disabled, k] : j.disabled.filter((x) => x !== k),
            })
          }
        >
          {name}
        </Toggle>
      ))}
      <Toggle value={j.suggest} change={(suggest) => update({ suggest })}>
        Suggest saving completed milestones and tasks
      </Toggle>
      <Toggle value={j.revisit} change={(revisit) => update({ revisit })}>
        Show a past favorite in Weekly Reflection
      </Toggle>
      <Toggle value={j.group} change={(group) => update({ group })}>
        Suggest errands to group
      </Toggle>
    </section>
  )
}
export function Journey() {
  const { enabled, show } = useJourney()
  return (
    <Sheet title="My Journey">
      <div className="lifeBanner taglineBanner">
        <p className="script">Your path, at your pace</p>
      </div>
      {menu.map(
        ([k, title, hint, Icon, Panel]) =>
          enabled(k) && (
            <button data-guide={k} key={k} className="lifeDoor" onClick={() => show(<Panel />)}>
              <Icon />
              <span>
                <strong>{title}</strong>
                <small>{hint}</small>
              </span>
              <ChevronRight />
            </button>
          ),
      )}
    </Sheet>
  )
}
function Maps() {
  const { d, j, show, back } = useJourney()
  return (
    <Sheet title="Adventure Map" back={back}>
      <p className="script">Every goal is a journey</p>
      <button className="primary" onClick={() => show(<ProjectForm />)}>
        New project
      </button>
      <p>Choose a project to open its map or start a new adventure.</p>
      {d.projects.map((p) => {
        const a = j.maps.find((m) => m.id === p.id)
        return (
          <button className="lifeDoor" key={p.id} onClick={() => show(<Trail id={p.id} />)}>
            <Map />
            <span>
              <strong>{a?.name ?? p.title}</strong>
              <small>
                {a?.theme ?? 'Create adventure'} · {p.milestones.filter((x) => x.done).length} of{' '}
                {p.milestones.length} milestones
              </small>
            </span>
            <ChevronRight />
          </button>
        )
      })}
    </Sheet>
  )
}
function MapForm({ p, map }: { p: Project; map?: Adventure }) {
  const { j, show, update } = useJourney()
  const [x, set] = useState<Adventure>(
    map ?? {
      id: p.id,
      name: p.title,
      theme: landscapes[0],
      destination: '',
      target: p.target,
      notes: '',
      media: [],
      details: [],
    },
  )
  const open = () => show(<Trail id={p.id} />)
  return (
    <Note
      title={map ? 'Edit adventure' : 'Create adventure'}
      seed={x.notes}
      attachments={x.media}
      custom={{
        optional: true,
        label: 'Journey notes',
        button: 'Save adventure',
        back: map ? open : () => show(<Maps />),
        commit: (notes, media) => update({ maps: put(j.maps, { ...x, notes, media }) }, open),
        fields: (
          <>
            <small>Project · {p.title}</small>
            {input('Adventure name', x.name, (name) => set({ ...x, name }), true)}
            {select(
              'Map theme',
              x.theme,
              landscapes.map((t) => [t, t]),
              (theme) => set({ ...x, theme: theme as Adventure['theme'] }),
              '',
            )}
            {input(
              'Destination',
              x.destination,
              (destination) => set({ ...x, destination }),
              false,
              20000,
            )}
            {date('Target date', x.target, (target) => set({ ...x, target: target || null }))}
          </>
        ),
      }}
    />
  )
}
type Mark = Project['milestones'][number]
function MarkForm({ p, a, m }: { p: Project; a: Adventure; m?: Mark }) {
  const { d, j, show, save } = useJourney()
  const [title, name] = useState(m?.title ?? '')
  const [x, set] = useState<Landmark>(
    () =>
      a.details.find((x) => x.id === m?.id) ?? {
        id: m?.id ?? uid(),
        description: '',
        target: null,
        notes: '',
        media: [],
        link: null,
        estimate: null,
        actual: null,
      },
  )
  const links = new globalThis.Map<string, string>()
  for (const row of [...d.series, ...d.changes.filter((i) => !i.deleted)])
    if (belongs(p, row.group)) {
      links.set(row.group, row.task.title)
      for (const s of row.task.steps)
        links.set(row.group + ':' + s.id, row.task.title + ' · ' + s.title)
    }
  if (x.link && !links.has(x.link)) links.set(x.link, 'Past activity')
  const open = () => show(<Trail id={p.id} />)
  return (
    <Note
      title={m ? 'Edit milestone' : 'New milestone'}
      seed={x.notes}
      attachments={x.media}
      custom={{
        optional: true,
        label: 'Milestone notes',
        button: 'Save milestone',
        back: open,
        commit: (notes, media) => {
          const next = {
            ...p,
            milestones: put(p.milestones, {
              id: x.id,
              title: title.trim(),
              done: m?.done ?? false,
            }),
          }
          save(
            {
              projects: put(d.projects, next),
              journey: {
                ...j,
                maps: put(j.maps, { ...a, details: put(a.details, { ...x, notes, media }) }),
              },
            },
            open,
          )
        },
        fields: (
          <>
            {input('Milestone name', title, name, true)}
            {area('Description', x.description, (description) => set({ ...x, description }))}
            {date('Milestone target', x.target, (target) => set({ ...x, target: target || null }))}
            {select('Linked project task or step', x.link, [...links], (link) =>
              set({ ...x, link: link || null }),
            )}
            <div className="grid2">
              {(['estimate', 'actual'] as const).map((k) => (
                <label key={k}>
                  {k === 'estimate' ? 'Estimated' : 'Actual'} minutes
                  <input
                    type="number"
                    min={k === 'estimate' ? 1 : 0}
                    max={k === 'estimate' ? 1440 : 999999}
                    value={x[k] ?? ''}
                    onChange={(e) =>
                      set({ ...x, [k]: e.target.value === '' ? null : +e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            <small>Manual minutes are a note only. Insights uses recorded sessions.</small>
          </>
        ),
      }}
    />
  )
}
function Trail({ id }: { id: string }) {
  const { d, j, enabled, save, show, confirm, start } = useJourney()
  const p = d.projects.find((p) => p.id === id)!,
    a = j.maps.find((x) => x.id === id)
  const [selected, pick] = useState('')
  if (!a) return <MapForm p={p} />
  const change = (milestones: Mark[], text: string) =>
    put(d.projects, { ...p, milestones, history: [{ at: Date.now(), text }, ...p.history] })
  function visit(id: string) {
    pick(id)
    const el = document.getElementById('landmark-' + id)
    el?.focus()
    el?.scrollIntoView({ block: 'center' })
  }
  return (
    <Sheet title={a.name} wide back={() => show(<Maps />)}>
      <div className="storyMap">
        <Atlas map={a} project={p} select={visit} />
        <div className="stack">
          <small>
            {a.theme} · {p.title}
          </small>
          <h3>{a.destination || 'Choose your next milestone'}</h3>
          <p>
            {p.milestones.filter((m) => m.done).length} of {p.milestones.length} reached ·{' '}
            {spent(projectTime(p, d.sessions))} invested {a.target && ' · ' + a.target}
          </p>
          <p className="prose">{a.notes}</p>
          <MediaList list={a.media} />
          <button className="primary" onClick={() => show(<MarkForm p={p} a={a} />)}>
            Add milestone
          </button>
          <button className="outline" onClick={() => show(<MapForm p={p} map={a} />)}>
            Edit adventure
          </button>
          <button
            className="outline"
            onClick={() =>
              start({ ...begin(p.title, 1500000, Date.now()), category: p.category, group: p.id })
            }
          >
            Project focus · 25 min
          </button>
          <BridgeLink project={p} />
        </div>
      </div>
      <h3>Milestones</h3>
      {p.milestones.map((m, i) => {
        const x = a.details.find((x) => x.id === m.id),
          [group, step] = x?.link?.split(':') ?? []
        const task = [...d.series, ...d.changes].find(
          (s) => s.group === group && (!step || s.task.steps.some((y) => y.id === step)),
        )?.task
        const source = 'goal:' + id + ':' + m.id
        return (
          <article
            tabIndex={-1}
            id={'landmark-' + m.id}
            className={'compassCard ' + (selected === m.id ? 'selectedMark' : '')}
            key={m.id}
          >
            <div className="between">
              <strong>
                {i + 1} · {m.title}
              </strong>
              <Move
                list={p.milestones}
                index={i}
                change={(v) => save({ projects: change(v, 'Reordered milestones') })}
              />
            </div>
            <Toggle
              value={m.done}
              change={(done) =>
                save({
                  projects: change(
                    put(p.milestones, { ...m, done }),
                    (done ? 'Reached · ' : 'Reopened · ') + m.title,
                  ),
                })
              }
            >
              Reached · {m.title}
            </Toggle>
            {x && (
              <>
                <p>{x.description}</p>
                <small>
                  {x.target} {x.estimate && ' · ' + x.estimate + ' min estimated'}{' '}
                  {x.actual != null && ' · ' + x.actual + ' min noted'}
                </small>
                {group && (
                  <p>
                    Linked · {task?.title ?? 'Unavailable'}{' '}
                    {task?.steps.find((y) => y.id === step)?.title}
                  </p>
                )}
                <p>{x.notes}</p>
                <MediaList list={x.media} />
              </>
            )}
            {enabled('wins') && m.done && j.suggest && !j.wins.some((w) => w.source === source) && (
              <button
                className="outline"
                onClick={() => show(<WinForm seed={m.title} source={source} project={id} />)}
              >
                Remember this milestone
              </button>
            )}
            <div className="actions">
              <button className="outline" onClick={() => show(<MarkForm p={p} a={a} m={m} />)}>
                Edit milestone
              </button>
              <button
                className="outline"
                onClick={() =>
                  confirm({
                    title: 'Remove project milestone?',
                    message:
                      'This removes the milestone and its media from the project. Linked chapters and letters may lose their source.',
                    danger: true,
                    accept: 'Remove milestone',
                    action: () =>
                      save({
                        projects: change(
                          p.milestones.filter((y) => y !== m),
                          'Removed · ' + m.title,
                        ),
                        journey: {
                          ...j,
                          maps: put(j.maps, {
                            ...a,
                            details: a.details.filter((y) => y.id !== m.id),
                          }),
                        },
                      }),
                  })
                }
              >
                Remove
              </button>
            </div>
          </article>
        )
      })}
      <div className="actions">
        <JourneyLink tool="wins" />
        <JourneyLink tool="chapters" />
      </div>
    </Sheet>
  )
}
export function ErrandLink({ item }: { item: Item }) {
  const { show, j, enabled } = useJourney()
  if (!enabled('errands')) return null
  const o = j.outings.find((o) => o.id === item.group && o.series === item.source),
    e = j.errands.find((e) => e.key === item.key)
  if (o)
    return (
      <button className="outline" onClick={() => show(<Trip id={o.id} />)}>
        Open outing
      </button>
    )
  return (
    <button className="outline" onClick={() => show(<ErrandForm item={item} errand={e} />)}>
      {e ? 'Edit errand' : 'Mark as errand'}
    </button>
  )
}
function ErrandForm({ errand, item }: { errand?: Errand; item?: Item }) {
  const { j, d, show } = useJourney()
  const [x, set] = useState<Errand>(() =>
    errand
      ? stopInfo(d, errand)
      : item
        ? stopFrom(item, uid())
        : {
            id: uid(),
            key: null,
            name: '',
            place: '',
            description: '',
            address: '',
            priority: 'Normal',
            deadline: null,
            minutes: 15,
            travel: 0,
            notes: '',
            shopping: '',
            category: 'general',
            done: false,
          },
  )
  const draft = useDraft(
    'errand-' + (errand?.id ?? item?.key ?? 'new'),
    errand ?? item ?? null,
    x,
    set,
    draftForms.errand,
    (v) => v.key === x.key && (errand ? v.id === errand.id : !j.errands.some((y) => y.id === v.id)),
  )
  const back = () => show(<Errands />)
  return (
    <Sheet title={errand ? 'Edit errand' : 'New errand'} back={back}>
      {draft.panel}
      {!draft.blocked && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            draft.commit({ journey: { ...j, errands: put(j.errands, x) } }, back)
          }}
        >
          {x.key ? (
            <>
              <h3>{x.name}</h3>
              <small>
                Linked occurrence · edit its title, priority, category and minutes in Planner.
              </small>
            </>
          ) : (
            <>
              {input('Errand name', x.name, (name) => set({ ...x, name }), true)}
              {select(
                'Priority',
                x.priority,
                ['High', 'Normal', 'Low'].map((v) => [v, v]),
                (priority) => set({ ...x, priority: priority as Errand['priority'] }),
                '',
              )}
              {select(
                'Errand category',
                x.category,
                d.categories.map((c) => [c.id, c.name]),
                (category) => set({ ...x, category }),
                '',
              )}
              <label>
                Estimated minutes
                <input
                  type="number"
                  min={1}
                  max={1440}
                  required
                  value={x.minutes || ''}
                  onChange={(e) => set({ ...x, minutes: +e.target.value })}
                />
              </label>
            </>
          )}
          {area('Description', x.description, (description) => set({ ...x, description }))}
          {input('Destination', x.place, (place) => set({ ...x, place }), false, 20000)}
          {input('Address', x.address, (address) => set({ ...x, address }), false, 20000)}
          {date('Deadline', x.deadline, (deadline) => set({ ...x, deadline: deadline || null }))}
          <label>
            Travel minutes you expect
            <input
              type="number"
              min={0}
              max={1440}
              value={x.travel || ''}
              onChange={(e) => set({ ...x, travel: +e.target.value })}
            />
          </label>
          {area('Shopping list', x.shopping, (shopping) => set({ ...x, shopping }))}
          {area('Notes', x.notes, (notes) => set({ ...x, notes }))}
          <button disabled={draft.submitting} className="primary">
            Save errand
          </button>
        </form>
      )}
    </Sheet>
  )
}
function available(d: Data) {
  const used = new Set(
    d.journey.outings.filter((o) => o.status !== 'Finished').flatMap((o) => o.stops),
  )
  return d.journey.errands
    .map((e) => stopInfo(d, e))
    .filter((e) => !e.done && !used.has(e.id) && (!e.key || !!linked(d, e.key)))
}
export function Errands() {
  const { j, d, show, back, save } = useJourney()
  const list = available(d),
    suggest = j.group ? bundles(list) : []
  return (
    <Sheet title="Smart Errand Bundling" back={back}>
      <p className="script">One trip, several stops</p>
<button className="outline" onClick={()=>show(<Shopping/>)}>Review shopping list</button>
      {j.outings.length > 0 && (
        <button
          className="outline"
          onClick={() => {
            const el = document.getElementById('savedTrips')
            el?.focus()
            el?.scrollIntoView({ block: 'start' })
          }}
        >
          View saved outings ({j.outings.length})
        </button>
      )}
      <details className="shoppingGuide">
        <summary>How to plan a shopping trip</summary>
        <ol>
          <li>Choose New shopping trip and name it.</li>
          <li>Add a destination for each store, then add items under that store.</li>
          <li>Tap Save outing and wait for confirmation.</li>
          <li>Return here to Saved outings. A calendar time is optional.</li>
        </ol>
      </details>
      <button data-guide="newTrip" className="primary" onClick={() => show(<TripForm />)}>
        {d.drafts?.some((x) => x.id === 'trip-new') ? 'Resume shopping trip' : 'New shopping trip'}
      </button>
      <div className="actions">
        <button className="primary" onClick={() => show(<ErrandForm />)}>
          New errand
        </button>
        <button className="outline" disabled={!list.length} onClick={() => show(<TripForm />)}>
          New outing
        </button>
      </div>
      <small>
        Open an activity in Planner to mark an existing occurrence as an errand. Only your travel
        estimates are used.
      </small>
      {suggest.slice(0, 3).map(([reason, rows]) => (
        <button
          className="outline"
          key={reason}
          onClick={() => show(<TripForm seed={rows.map((e) => e.id)} />)}
        >
          {reason} · group {rows.length} stops · {totalMinutes(rows)} min
        </button>
      ))}
      <h3 data-guide="savedTrips" id="savedTrips" tabIndex={-1}>
        Saved outings
      </h3>
      {!j.outings.length && (
        <p>
          No outings yet. Start a shopping trip to add stores and items, or group individual errands
          into an outing.
        </p>
      )}
      {j.outings.map((o) => (
        <button
          data-guide="reopen"
          className="lifeDoor"
          key={o.id}
          onClick={() => show(<Trip id={o.id} />)}
        >
          <Route />
          <span>
            <strong>{o.name}</strong>
            <small>
              {o.status === 'Finished' ? 'Completed' : o.status} · {o.stops.length} stops
              {d.drafts?.some((x) => x.id === 'trip-' + o.id) ? ' · Draft available' : ''}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
      <h3>Individual errands</h3>
      {j.errands.map((raw) => {
        const e = stopInfo(d, raw),
          i = linked(d, e.key)
        return (
          <article key={e.id} className="compassCard">
            <strong>
              {e.name} · {e.minutes} min
            </strong>
            <small>
              {e.place} · {e.priority} {e.deadline}
            </small>
            {e.key && !i ? (
              <p>Original activity unavailable.</p>
            ) : i && i.key === d.timer?.key ? (
              <small>Active focus</small>
            ) : (
              <Check value={e.done} change={(v) => save(markStop(d, e, v))}>
                Completed
              </Check>
            )}
            <button className="outline" onClick={() => show(<ErrandForm errand={e} />)}>
              Edit errand
            </button>
          </article>
        )
      })}
    </Sheet>
  )
}
export function TripForm({ seed = [], outing }: { seed?: string[]; outing?: Outing }) {
  const { j, d, show, confirm } = useJourney()
  const [ids, set] = useState(outing?.stops ?? seed),
    [name, title] = useState(outing?.name ?? '')
  const [added, add] = useState<Errand[]>([])
  const [items, edit] = useState<Purchase[]>(outing?.items ?? [])
  const choices = [...available(d), ...(outing ? stops(d, outing) : [])]
  const list = [...choices, ...added]
  const selected = ids.map((id) => list.find((x) => x.id === id)!)
  const locked = !!outing && (outing.status !== 'Saved' || !!outing.series)
  const draft = useDraft(
    'trip-' + (outing?.id ?? 'new'),
    outing ?? null,
    { ids, name, added, items },
    (x) => {
      set(x.ids)
      title(x.name)
      add(x.added)
      edit(x.items)
    },
    draftForms.trip,
    (x) =>
      x.ids.every((id) => choices.some((e) => e.id === id) || x.added.some((e) => e.id === id)) &&
      x.added.every(
        (e) => !j.errands.some((r) => r.id === e.id) && !e.key && x.ids.includes(e.id),
      ) &&
      x.items.every((i) => x.ids.includes(i.stop)) &&
      (!locked || JSON.stringify(ids) === JSON.stringify(x.ids)),
  )
  function remove(id: string) {
    const detach = () => {
      set(ids.filter((x) => x !== id))
      add(added.filter((x) => x.id !== id))
      edit(items.filter((x) => x.stop !== id))
    }
    if (items.some((x) => x.stop === id))
      confirm({
        title: 'Remove destination?',
        message: 'This also removes its shopping items when you save.',
        accept: 'Remove destination',
        danger: true,
        action: detach,
      })
    else detach()
  }
  return (
    <Sheet title="Plan outing" back={() => show(<Errands />)}>
      {draft.panel}
      {!draft.blocked && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const o: Outing = outing
              ? { ...outing, name, stops: ids, items }
              : { name, id: uid(), stops: ids, status: 'Saved', series: null, completed: [], items }
            draft.commit(
              { journey: { ...j, errands: [...j.errands, ...added], outings: put(j.outings, o) } },
              () => show(<Trip id={o.id} justSaved />),
            )
          }}
        >
          {input('Outing name', name, title, true)}
          {!locked &&
            choices.map((e) => (
              <Toggle
                key={e.id}
                value={ids.includes(e.id)}
                change={() => (ids.includes(e.id) ? remove(e.id) : set([...ids, e.id]))}
              >
                {e.name} · {e.place} · {e.minutes} min
              </Toggle>
            ))}
          <small>
            {totalMinutes(selected)} min including entered travel. Each new store starts at 15
            minutes.
          </small>
          {selected.map((e, i) => {
            const lines = items.filter((x) => x.stop === e.id)
            const replace = (v: Purchase[]) => edit([...items.filter((x) => x.stop !== e.id), ...v])
            const patch = (x: Purchase) => edit(items.map((y) => (y.id === x.id ? x : y)))
            return (
              <section key={e.id} className="compassCard stack">
                <div className="between">
                  <strong>
                    {i + 1} · {e.name || 'New destination'}
                  </strong>
                  {!locked && <Move list={ids} index={i} change={set} />}
                </div>
                {added.includes(e) &&
                  input(
                    'Destination',
                    e.name,
                    (name) =>
                      add(added.map((a) => (a.id === e.id ? { ...a, name, place: name } : a))),
                    true,
                  )}
                {e.shopping && <p>{e.shopping}</p>}
                {lines.map((x, n) => (
                  <div className="purchase" key={x.id}>
                    {input('Shopping item', x.name, (name) => patch({ ...x, name }), true)}
                    {input(
                      'Quantity',
                      x.quantity,
                      (quantity) => patch({ ...x, quantity }),
                      false,
                      40,
                    )}
                    <div className="actions">
                      <Move list={lines} index={n} change={replace} />
                      <button
                        type="button"
                        className="outline"
                        onClick={() => replace(lines.filter((y) => y.id !== x.id))}
                      >
                        Remove item
                      </button>
                    </div>
                  </div>
                ))}
                <div className="actions">
                  <button
                    type="button"
                    className="outline"
                    data-guide={'line' + i}
                    onClick={() =>
                      replace([
                        ...lines,
                        { id: uid(), stop: e.id, name: '', quantity: '', done: false },
                      ])
                    }
                  >
                    Add item
                  </button>
                  {!locked && added.includes(e) && (
                    <button type="button" className="outline" onClick={() => remove(e.id)}>
                      Remove destination
                    </button>
                  )}
                </div>
              </section>
            )
          })}
          {!locked && (
            <button
              type="button"
              className="outline"
              data-guide="store"
              onClick={() => {
                const id = uid()
                add([
                  ...added,
                  {
                    id,
                    key: null,
                    name: '',
                    place: '',
                    description: '',
                    address: '',
                    priority: 'Normal',
                    deadline: null,
                    minutes: 15,
                    travel: 0,
                    notes: '',
                    shopping: '',
                    category: 'general',
                    done: false,
                  },
                ])
                set([...ids, id])
              }}
            >
              Add destination
            </button>
          )}
          <small>
            Save now and schedule later if you like. Your list will appear in Saved outings.
          </small>
          <button
            className="primary"
            data-guide="saveTrip"
            disabled={draft.submitting || !ids.length}
          >
            Save outing
          </button>
        </form>
      )}
    </Sheet>
  )
}
function Check({value,change,guide,children}: {
  value:boolean; change:(done:boolean)=>void; guide?:string; children: React.ReactNode
}) {
  return <label className="shoppingCheck" data-guide={guide}>
    <input type="checkbox" checked={value} onChange={e=>change(e.target.checked)}/>
    <span>{children}</span>
  </label>
}

export function Trip({ id, justSaved = false }: { id: string; justSaved?: boolean }) {
  const { d, j, show, back, save, today, update, confirm, start } = useJourney()
  const o = j.outings.find((o) => o.id === id)!,
    list = stops(d, o),
    products = (o.items ?? []).filter(x => x.name.trim() && list.some(e => e.id === x.stop)),
    collected = products.filter(x => x.done).length,
    total = totalMinutes(list)
  const [day, set] = useState(today),
    [time, when] = useState('10:00'),
    [notify, remind] = useState(false),
    [error, warn] = useState('')
  const change = (status: Outing['status']) => update({ outings: put(j.outings, { ...o, status }) })
  const ended = o.status === 'Finished',
    plan = d.series.find((s) => s.id === o.series && s.group === o.id)
  const item = plan && linked(d, plan.id + '_' + plan.task.day)
  return (
    <Sheet title={o.name} back={() => show(<Errands />)}>
      {!ended && <StageLink tool="whatif" subject={item?.key ?? id} />}
      {justSaved && (
        <div className="compassCard">
          <strong>{o.name} saved</strong>
          <p>Find it in Planner → Smart Errand Bundling → Saved outings.</p>
        </div>
      )}
      <small>
        {o.status} · {total} min including entered travel
      </small>
      {!ended && (
        <div className="actions">
          <button
            className="primary"
            onClick={() => change(o.status === 'Active' ? 'Paused' : 'Active')}
          >
            {o.status === 'Saved'
              ? 'Start outing'
              : o.status === 'Paused'
                ? 'Resume outing'
                : 'Pause outing'}
          </button>
          {!plan && o.status === 'Saved' && (
            <button className="outline" onClick={() => show(<TripForm outing={o} />)}>
              Edit stops
            </button>
          )}
          {item && openItem(item) && (
            <button
              className="outline"
              onClick={() => start(begin(o.name, item.task.minutes * 60000, Date.now(), item))}
            >
              Track outing time
            </button>
          )}
        </div>
      )}
      <button
        data-guide="editLists"
        className="outline"
        onClick={() => show(<TripForm outing={o} />)}
      >
        Edit shopping lists
      </button>
      <small>Check off items as you shop. Changes save automatically.</small>
      {products.length > 0 && <div className="shoppingProgress" role="status">
        <strong>{collected} of {products.length} items collected</strong>
        <progress aria-label="Items collected" value={collected} max={products.length}/>
      </div>}
      <div className="routeList">
        {list.map((e, i) => (
          <article key={e.id} className="compassCard">
            <strong>
              {i + 1} · {e.name}
            </strong>
            <small>
              {e.place === e.name ? 'Store' : e.place} {e.address} · {e.minutes} min{' '}
              {e.travel > 0 && ' + ' + e.travel + ' min travel'} · {e.priority} {e.deadline}
            </small>
            {iphone&&!ended&&<button data-guide={'location-'+e.id} className="outline" onClick={()=>show(<DestinationEditor stop={e} outing={o.id}/>)}>{e.destination?'Review saved location':'Use My Location'}</button>}
            {[e.description, e.shopping, e.notes].filter(Boolean).map((v, n) => (
              <p key={n}>{v}</p>
            ))}
            {o.items
              ?.filter((x) => x.stop === e.id)
              .map((x) => (
                <Check
                  guide={'check-' + x.id}
                  key={x.id}
                  value={x.done}
                  change={(done) =>
                    update({
                      outings: put(j.outings, {
                        ...o,
                        items: o.items!.map((y) => (x.id === y.id ? { ...y, done } : y)),
                      }),
                    })
                  }
                >
                  {x.name}
                  {x.quantity ? ' · ' + x.quantity : ''}
                </Check>
              ))}
            {o.status === 'Paused' ? (
              <small>Paused</small>
            ) : ended ? (
              <small>{o.completed.includes(e.id) ? 'Completed' : 'Saved for later'}</small>
            ) : e.key && (!linked(d, e.key) || d.timer?.key === e.key) ? (
              <small>Task unavailable or in focus</small>
            ) : (
              <Check value={e.done} change={(v) => save(markStop(d, e, v))}>
                Complete {e.name}
              </Check>
            )}
          </article>
        ))}
      </div>
      {!ended && (
        <>
          {plan ? (
            <small>
              Planner · {item?.task.day} {item?.task.time} · {item?.task.minutes} min booked. Adjust
              the Planner estimate if stops change.
            </small>
          ) : (
            <details>
              <summary>Schedule as one activity</summary>
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  try {
                    const patch = scheduleTrip(d, o, day, time, notify)
                    confirm({
                      title: 'Schedule outing?',
                      message:
                        'Flexible stops on this day will appear inside the outing. Their individual alerts are replaced by the outing setting. Check Planner for time conflicts.',
                      accept: 'Add outing to Planner',
                      action: () => save(patch),
                    })
                  } catch (err) {
                    warn((err as Error).message)
                  }
                }}
              >
                {date('Outing date', day, set, true)}
                <label>
                  Departure time
                  <input required type="time" value={time} onChange={(e) => when(e.target.value)} />
                </label>
                <Toggle value={notify} change={remind}>
                  Remind me 10 minutes before
                </Toggle>
                {error && <p role="alert">{error}</p>}
                <button className="outline">Review outing</button>
              </form>
            </details>
          )}
          <small>
            Start and pause manage the checklist. Use Focus separately for recorded time.
          </small>
          <button
            className="outline"
            disabled={d.timer?.group === id}
            onClick={() =>
              confirm({
                title: 'Finish outing?',
                message:
                  'The outing itself will be marked complete. Unchecked errands stay available for another outing.',
                accept: 'Finish and save',
                action: () => save(endTrip(d, o)),
              })
            }
          >
            Finish outing
          </button>
        </>
      )}
      {o.status === 'Saved' && !o.series && !d.drafts?.some((x) => x.id === 'trip-' + o.id) && (
        <button
          className="outline"
          onClick={() =>
            confirm({
              title: 'Delete this outing?',
              message:
                'The outing and its shopping lists will be removed. Individual errands will stay.',
              accept: 'Delete outing',
              danger: true,
              action: () =>
                update({ outings: j.outings.filter((x) => x.id !== o.id) }, () =>
                  show(<Errands />),
                ),
            })
          }
        >
          Delete outing
        </button>
      )}
      <button className="outline" onClick={back}>
        My Journey
      </button>
    </Sheet>
  )
}
export function WinPrompt({ item, reflection = false }: { item?: Item; reflection?: boolean }) {
  const { j, enabled, show, today } = useJourney()
  if (!enabled('wins')) return null
  if (reflection) {
    const win = j.revisit && j.wins.find((w) => w.favorite && w.day < today)
    return win ? (
      <article className="compassCard">
        <small>From your favorites · {win.day}</small>
        <strong>{win.name}</strong>
        <JourneyLink tool="wins" />
      </article>
    ) : null
  }
  if (
    !j.suggest ||
    item?.status !== 'Completed' ||
    j.wins.some((w) => w.source === 'task:' + item.key)
  )
    return null
  return (
    <button
      className="outline"
      onClick={() => show(<WinForm seed={item.task.title} source={'task:' + item.key} />)}
    >
      Remember this accomplishment
    </button>
  )
}
function WinForm({
  win,
  seed = '',
  source = null,
  project = null,
}: {
  win?: Win
  seed?: string
  source?: string | null
  project?: string | null
}) {
  const { d, j, show, today, update } = useJourney()
  const [x, set] = useState<Win>(
    () =>
      win ?? {
        id: uid(),
        name: seed,
        description: '',
        text: '',
        favorite: false,
        media: [],
        area: null,
        day: today,
        source,
        project,
      },
  )
  const back = () => show(<Vault />)
  const p = d.projects.find((p) => p.id === x.project)
  return (
    <Note
      title={win ? 'Edit win' : 'A little win'}
      seed={x.text}
      attachments={x.media}
      custom={{
        optional: true,
        back,
        label: 'Personal reflection',
        button: 'Save win',
        commit: (text, media) => update({ wins: put(j.wins, { ...x, text, media }) }, back),
        fields: (
          <>
            {input('Win title', x.name, (name) => set({ ...x, name }), true)}
            {area('Description', x.description, (description) => set({ ...x, description }))}
            {date('Win date', x.day, (day) => set({ ...x, day }), true)}
            {select(
              'Life area',
              x.area,
              d.life.areas.map((a) => [a.id, a.name]),
              (area) => set({ ...x, area: area || null }),
            )}
            {select(
              'Associated project',
              x.project,
              d.projects.map((p) => [p.id, p.title]),
              (project) => set({ ...x, project: project || null, source: null }),
            )}
            {p &&
              select(
                'Reached milestone',
                x.source,
                p.milestones
                  .filter((m) => m.done)
                  .map((m) => ['goal:' + p.id + ':' + m.id, m.title]),
                (source) => set({ ...x, source: source || null }),
              )}
            <Toggle value={x.favorite} change={(favorite) => set({ ...x, favorite })}>
              Favorite
            </Toggle>
          </>
        ),
      }}
    />
  )
}
function Vault() {
  const { j, d, show, back, update, confirm, enabled } = useJourney()
  const [query, search] = useState(''),
    [favorites, filter] = useState(false),
    [areaId, set] = useState(''),
    [recall, remind] = useState(false)
  const list = j.wins
    .filter(
      (w) =>
        (!favorites || w.favorite) &&
        (!areaId || areaId === w.area) &&
        [w.name, w.description, w.text].join(' ').toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => b.day.localeCompare(a.day))
  return (
    <Sheet title="Little Wins Vault" back={back}>
      <p className="script">Every victory deserves a place</p>
      <button className="primary" onClick={() => show(<WinForm />)}>
        Add a win
      </button>
      {input('Search wins', query, search)}
      {select(
        'Filter by life area',
        areaId,
        d.life.areas.map((a) => [a.id, a.name]),
        set,
        'All areas',
      )}
      <Toggle value={favorites} change={filter}>
        Favorites only
      </Toggle>
      <button className="outline" onClick={() => remind(!recall)}>
        {recall ? 'See all matches' : "Remind Me What I've Accomplished"}
      </button>
      {!list.length && <p>No saved wins here yet. Rest is yours whenever you need it.</p>}
      {(recall ? list.slice(0, 3) : list).map((w) => (
        <article key={w.id} className="compassCard keepsake">
          <div className="between">
            <small>
              {w.day} · {d.life.areas.find((a) => a.id === w.area)?.name}{' '}
              {d.projects.find((p) => p.id === w.project)?.title}
            </small>
            <button
              aria-label="Favorite win"
              aria-pressed={w.favorite}
              className="icon"
              onClick={() => update({ wins: put(j.wins, { ...w, favorite: !w.favorite }) })}
            >
              <Star fill={w.favorite ? 'currentColor' : 'none'} />
            </button>
          </div>
          <h3>{w.name}</h3>
          <p>{w.description}</p>
          <MediaList list={w.media} />
          <p>{w.text}</p>
          <div className="actions">
            <button className="outline" onClick={() => show(<WinForm win={w} />)}>
              Edit win
            </button>
            {enabled('chapters') && (
              <button
                className="outline"
                onClick={() => show(<ChapterForm seed={'win:' + w.id} />)}
              >
                Start chapter
              </button>
            )}
            <button
              className="outline"
              onClick={() =>
                confirm({
                  title: 'Delete win?',
                  message: 'The win and its media will no longer be available in chapters.',
                  danger: true,
                  accept: 'Delete win',
                  action: () => update({ wins: j.wins.filter((y) => y !== w) }),
                })
              }
            >
              Delete
            </button>
          </div>
        </article>
      ))}
    </Sheet>
  )
}
type Page = Section['entries'][number]
function ManualEntry({
  section,
  entry,
  link = null,
}: {
  section: Section
  entry?: Page
  link?: string | null
}) {
  const { j, d, update, show } = useJourney(),
    refs = references(d)
  const [x, set] = useState<Page>(
    () =>
      entry ?? {
        id: uid(),
        name: link ? (refs.get(link) ?? '').slice(0, 160) : '',
        text: '',
        link,
        pin: false,
        archive: false,
      },
  )
  const back = () => show(<Manual />)
  if (x.link && !refs.has(x.link)) refs.set(x.link, 'Reference unavailable')
  return (
    <Sheet title={entry ? 'Edit manual entry' : 'New manual entry'} back={back}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          update(
            { sections: put(j.sections, { ...section, entries: put(section.entries, x) }) },
            back,
          )
        }}
      >
        {input('Entry name', x.name, (name) => set({ ...x, name }), true)}
        {area('In my words', x.text, (text) => set({ ...x, text }))}
        {select('Live reference', x.link, [...refs], (link) => set({ ...x, link: link || null }))}
        <Toggle value={x.pin} change={(pin) => set({ ...x, pin })}>
          Pin entry
        </Toggle>
        <button className="primary">Save entry</button>
      </form>
    </Sheet>
  )
}
function Manual() {
  const { returnToTour } = useApp()
  const { j, show, back, update, confirm, d } = useJourney(),
    refs = references(d)
  const [query, search] = useState(''),
    [archive, filter] = useState(false)
  function edit(section?: Section) {
    show(
      <Sheet title={section ? 'Rename section' : 'New section'} back={() => show(<Manual />)}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const name = String(new FormData(e.target as HTMLFormElement).get('name')).trim()
            if (!name) return
            update(
              {
                sections: put(j.sections, { ...(section ?? { id: uid(), entries: [] }), name }),
              },
              () => show(<Manual />),
            )
          }}
        >
          <label>
            Section name
            <input
              name="name"
              maxLength={160}
              required
              defaultValue={section?.name}
              list="sectionIdeas"
            />
          </label>
          <datalist id="sectionIdeas">
            {[
              'How I Start My Day',
              'How I Focus Best',
              'When I Feel Overwhelmed',
              'My Ideal Schedule',
              'How I Recharge',
              'Things I’ve Learned About Myself',
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
          <button className="primary">Save section</button>
        </form>
      </Sheet>,
    )
  }
  const idea = [...refs].find(
    ([key]) => !key.includes(':') && !j.sections.some((s) => s.entries.some((e) => e.link === key)),
  )
  return (
    <Sheet title="My Personal Operating Manual" back={back}>
      <p className="script">A guide to what works for me</p>
      <button className="primary" onClick={() => edit()}>
        Add section
      </button>
      {input('Search manual', query, search)}
      <Toggle value={archive} change={filter}>
        Archived entries
      </Toggle>
      {idea && j.sections[0] && (
        <details>
          <summary>Idea from a saved setting</summary>
          <p>{idea[1]}</p>
          <button
            className="outline"
            onClick={() => show(<ManualEntry section={j.sections[0]} link={idea[0]} />)}
          >
            Review for {j.sections[0].name}
          </button>
        </details>
      )}
      {j.sections.map((s, i) => (
        <section key={s.id} className="handbook stack">
          <small>SECTION {String(i + 1).padStart(2, '0')}</small>
          <div className="between">
            <h3>{s.name}</h3>
            <Move list={j.sections} index={i} change={(sections) => update({ sections })} />
          </div>
          <div className="actions">
            <button className="outline" onClick={() => show(<ManualEntry section={s} />)}>
              Add entry
            </button>
            <button className="outline" onClick={() => edit(s)}>
              Rename section
            </button>
          </div>
          {s.entries
            .filter(
              (e) =>
                e.archive === archive &&
                [e.name, e.text, s.name, refs.get(e.link ?? '')]
                  .join(' ')
                  .toLowerCase()
                  .includes(query.toLowerCase()),
            )
            .sort((a, b) => Number(b.pin) - Number(a.pin))
            .map((e) => (
              <article className="bridgeLine" key={e.id}>
                <strong>
                  {e.pin ? '★ ' : ''}
                  {e.name}
                </strong>
                <p className="prose">{e.text}</p>
                {e.link && <p>Saved reference · {refs.get(e.link) ?? 'Source unavailable'}</p>}
                <div className="actions">
                  <button
                    className="outline"
                    onClick={() => show(<ManualEntry section={s} entry={e} />)}
                  >
                    Edit entry
                  </button>
                  <button
                    className="outline"
                    onClick={() =>
                      update({
                        sections: put(j.sections, {
                          ...s,
                          entries: put(s.entries, { ...e, archive: !archive }),
                        }),
                      })
                    }
                  >
                    {archive ? 'Restore' : 'Archive'}
                  </button>
                </div>
              </article>
            ))}
        </section>
      ))}
      {!!j.sections.length && (
        <div className="actions">
          <button
            className="outline"
            disabled={!!returnToTour}
            onClick={() =>
              download(
                j.sections
                  .map((s) =>
                    [
                      s.name,
                      ...s.entries.map((e) =>
                        [e.archive ? 'Archived' : '', e.name, e.text, refs.get(e.link ?? '')]
                          .filter(Boolean)
                          .join('\n'),
                      ),
                    ].join('\n\n'),
                  )
                  .join('\n\n'),
                'text/plain',
                'my-manual.txt',
              )
            }
          >
            Export manual
          </button>
          <button
            className="outline"
            onClick={() =>
              confirm({
                title: 'Delete manual?',
                message: 'Remove all manual sections and entries. Linked sources stay in place.',
                accept: 'Delete manual',
                danger: true,
                action: () => update({ sections: [] }),
              })
            }
          >
            Delete manual
          </button>
        </div>
      )}
    </Sheet>
  )
}
function ChapterForm({ chapter, seed }: { chapter?: Chapter; seed?: string }) {
  const { d, today, show, j, update } = useJourney()
  const [x, set] = useState<Chapter>(
    () =>
      chapter ?? {
        id: uid(),
        name: '',
        intro: '',
        text: '',
        day: today,
        media: [],
        links: seed ? [seed] : [],
        archive: false,
      },
  )
  const [q, search] = useState(''),
    [max, more] = useState(20)
  const pool = useMemo(() => memories(d, today), [d, today])
  const matches = [...pool.values()].filter((r) =>
    [r.title, r.kind, r.day].join(' ').toLowerCase().includes(q.toLowerCase()),
  )
  const back = () => show(<Chapters />)
  return (
    <Note
      title={chapter ? 'Edit chapter' : 'New chapter'}
      seed={x.text}
      attachments={x.media}
      custom={{
        back,
        optional: true,
        label: 'Closing reflection',
        button: 'Save chapter',
        commit: (text, media) => update({ chapters: put(j.chapters, { ...x, text, media }) }, back),
        fields: (
          <>
            {input('Chapter title', x.name, (name) => set({ ...x, name }), true)}
            {date('Chapter date', x.day, (day) => set({ ...x, day }), true)}
            {area('Introduction', x.intro, (intro) => set({ ...x, intro }))}
            <small>
              First attached photo becomes the cover. Memories stay linked to their originals and
              reflect later edits.
            </small>
            <details>
              <summary>Choose private memories · {x.links.length}</summary>
              {input('Find by title, type or date', q, search)}
              {matches.slice(0, max).map((r) => (
                <Toggle
                  key={r.id}
                  value={x.links.includes(r.id)}
                  change={() => set({ ...x, links: flip(x.links, r.id) })}
                >
                  {r.kind} · {r.day} {r.title}
                </Toggle>
              ))}
              {matches.length > max && (
                <button type="button" className="outline" onClick={() => more(max + 20)}>
                  Show more
                </button>
              )}
            </details>
            {x.links.map((id, i) => (
              <div key={id} className="between">
                <strong>{pool.get(id)?.title ?? 'Source unavailable'}</strong>
                <Move list={x.links} index={i} change={(links) => set({ ...x, links })} />
                <button
                  type="button"
                  className="outline"
                  onClick={() => set({ ...x, links: flip(x.links, id) })}
                >
                  Remove
                </button>
              </div>
            ))}
          </>
        ),
      }}
    />
  )
}
function Chapters() {
  const { j, d, show, back, today, update } = useJourney()
  const [archive, filter] = useState(false),
    [year, group] = useState(false),
    [plain, mode] = useState(false)
  const pool = useMemo(() => memories(d, today), [d, today])
  const list = j.chapters
    .filter((c) => c.archive === archive)
    .sort((a, b) => a.day.localeCompare(b.day))
  const period = (c: Chapter) =>
    localDate(c.day).toLocaleDateString('en-US', {
      year: 'numeric',
      month: year ? undefined : 'long',
    })
  return (
    <Sheet title="Your Life in Chapters" wide back={back}>
      <p className="script">See how far you’ve come</p>
      <button className="primary" onClick={() => show(<ChapterForm />)}>
        New chapter
      </button>
      <div className="actions">
        <Toggle value={archive} change={filter}>
          Archived
        </Toggle>
        <Toggle value={year} change={group}>
          By year
        </Toggle>
        <Toggle value={plain} change={mode}>
          Text only
        </Toggle>
      </div>
      {!list.length && <p>Only the memories you select will appear here.</p>}
      {list.map((c, i) => {
        const cover = c.media.find((m) => m.kind === 'photo'),
          records = c.links.flatMap((k) => pool.get(k) ?? [])
        return (
          <div key={c.id} className={plain ? 'stack' : 'memoir stack'}>
            {(!i || period(c) !== period(list[i - 1])) && <h3>{period(c)}</h3>}
            <article className="handbook stack">
              {!plain && cover && (
                <img
                  className="chapterCover"
                  loading="lazy"
                  alt={'Cover for ' + c.name}
                  src={cover.data}
                />
              )}
              <small>{c.day}</small>
              <h2>{c.name}</h2>
              <p className="prose">{c.intro}</p>
              <details>
                <summary>Recap of selected memories</summary>
                {recap(records) || 'No available records.'}
              </details>
              {c.links.map((id) => {
                const r = pool.get(id)
                return r ? (
                  <section key={id} className="bridgeLine">
                    <small>
                      {r.kind} · {r.day}
                    </small>
                    <h3>{r.title}</h3>
                    <p className="prose">{r.text}</p>
                    {!plain && <MediaList list={r.media} />}
                  </section>
                ) : (
                  <small key={id}>Source unavailable. Edit the chapter to remove the link.</small>
                )
              })}
              <p className="prose">{c.text}</p>
              {!plain && <MediaList list={c.media.filter((m) => m !== cover)} />}
              <div className="actions">
                <button className="outline" onClick={() => show(<ChapterForm chapter={c} />)}>
                  Edit chapter
                </button>
                <button
                  className="outline"
                  onClick={() => update({ chapters: put(j.chapters, { ...c, archive: !archive }) })}
                >
                  {archive ? 'Restore' : 'Archive'}
                </button>
                <button className="outline" onClick={() => show(<ExportChapter chapter={c} />)}>
                  Export chapter
                </button>
              </div>
            </article>
          </div>
        )
      })}
    </Sheet>
  )
}
function ExportChapter({ chapter: c }: { chapter: Chapter }) {
  const { returnToTour } = useApp()
  const { d, show, today } = useJourney()
  const pool = memories(d, today)
  const [picked, set] = useState<string[]>([])
  const parts = [
    ['intro', 'Introduction', c.intro],
    ...c.links.flatMap((id) => {
      const r = pool.get(id)
      return r ? [[id, r.title, [r.kind, r.day, r.title, r.text].filter(Boolean).join('\n')]] : []
    }),
    ['reflection', 'Reflection', c.text],
  ].filter((r) => r[2])
  const preview = [
    c.name,
    c.day,
    ...parts.filter(([id]) => picked.includes(id)).map((r) => r[2]),
  ].join('\n\n')
  return (
    <Sheet title="Export chapter" back={() => show(<Chapters />)}>
      <small>
        Title and date are included. Choose the exact text to save. Photos and audio stay private.
      </small>
      {parts.map(([id, label]) => (
        <Toggle key={id} value={picked.includes(id)} change={() => set(flip(picked, id))}>
          {label}
        </Toggle>
      ))}
      <p className="prose">{preview}</p>
      <button
        className="primary"
        disabled={!!returnToTour}
        onClick={() => download(preview, 'text/plain', 'chapter.txt')}
      >
        Download selected text
      </button>
    </Sheet>
  )
}
