import {visible} from '../core/nourish'
import { JourneyLink } from './Journey'
import { useState, useMemo } from 'react'
import {
  Compass,
  Mail,
  NotebookPen,
  Sunrise,
  Heart,
  Leaf,
  ChevronRight,
  X,
  Moon,
  Coffee,
} from 'lucide-react'
import { useApp, Sheet, activeItem } from './context'
import { Toggle, Move } from './common'
import { Note, MediaList } from './Journal'
import { Editor } from './Tasks'
import { Tools } from './Intelligence'
import { Momentum, Ritual } from './Everyday'
import {
  uid,
  blank,
  type Area,
  type Person,
  type Data,
  type Letter,
  type Experiment,
  type Routine,
  type Item,
  levels,
} from '../core/model'
import {
  assign,
  balance,
  ready,
  anniversary,
  after,
  findings,
  routineTask,
  guideTimer,
} from '../core/life'
import { dayOf, shift, spent, digital } from '../core/time'
import { activities } from '../core/projects'
import { onDay, openItem } from '../core/schedule'
import { elapsed, pause, resume, finish, begin } from '../core/timer'
import { download } from '../core/storage'

type Life = Data['life']
type Key = Life['disabled'][number]
export const menu = [
  ['compass', 'Life Compass', 'Find your direction', Compass, CompassView],
  ['letters', 'Future Me', 'Messages across time', Mail, Letters],
  ['lab', 'Habit Laboratory', 'Notice what helps', NotebookPen, Lab],
  ['routines', 'Routine Builder', 'Find your rhythm', Sunrise, Routines],
  ['people', 'Connection Keeper', 'Make room for your people', Heart, People],
] as const
const week = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
function useLife() {
  const app = useApp(),
    l = app.d.life
  const enabled = (k: Key) => !l.disabled.includes(k)
  const update = (patch: Partial<Life>, done?: () => void) =>
    app.save({ life: { ...l, ...patch } }, done)
  return {
    ...app,
    l,
    enabled,
    update,
    today: dayOf(new Date(app.now)),
    back: () => app.show(<Hub />),
  }
}
function put<T extends { id: string }>(list: T[], x: T) {
  return list.some((y) => y.id === x.id) ? list.map((y) => (y.id === x.id ? x : y)) : [x, ...list]
}
function field(
  label: string,
  value: string,
  set: (v: string) => void,
  required = false,
  max = 160,
) {
  return (
    <label>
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
function dateField(
  label: string,
  value: string,
  set: (s: string) => void,
  min = '1900-01-01',
  required = true,
) {
  return (
    <label>
      {label}
      <input
        type="date"
        value={value}
        min={min}
        max="9999-12-31"
        required={required}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
function AreaSelect({ value, set }: { value: string | null; set: (id: string) => void }) {
  const { l, enabled } = useLife()
  return enabled('compass') ? (
    <label>
      Life area
      <select value={value ?? ''} onChange={(e) => set(e.target.value)}>
        <option value="">Unassigned</option>
        {l.areas.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
    </label>
  ) : null
}
export function LifeLink({ tool }: { tool?: Key }) {
  const { enabled, show, l,d } = useLife()
  const entry = menu.find((x) => x[0] === tool)
  if (entry) {
    const [key, title, , Icon, Panel] = entry
    return enabled(key) ? (
      <button className="outline" onClick={() => show(<Panel />)}>
        <Icon />
        {title}
      </button>
    ) : null
  }
  return visible(d,'life')&&l.disabled.length < 5 ? (
    <button className="outline" data-guide="life" onClick={() => show(<Hub />)}>
      <Leaf />
      My Life
    </button>
  ) : null
}
export function LifeSettings() {
  const { enabled, update, l } = useLife()
  return (
    <section className="card stack">
      <h2>My Life</h2>
      <p>Hide tools without removing their records. Scheduled activities stay in Planner.</p>
      {menu.map(([k, title]) => (
        <Toggle
          key={k}
          value={enabled(k)}
          change={(on) =>
            update({ disabled: on ? l.disabled.filter((v) => v !== k) : [...l.disabled, k] })
          }
        >
          {title}
        </Toggle>
      ))}
    </section>
  )
}
export function Hub() {
  const { enabled, show, d, today, l } = useLife()
  const count = l.letters.filter((m) => !m.archived && !m.opened && ready(d, m, today)).length
  return (
    <Sheet title="My Life">
      <div className="lifeBanner taglineBanner">
        <p className="script">Your day. Your path. Your pace.</p>
      </div>
      {menu.map(
        ([k, title, subtitle, Icon, Panel]) =>
          enabled(k) && (
            <button data-guide={k} key={k} className="lifeDoor" onClick={() => show(<Panel />)}>
              <Icon />
              <span>
                <strong>{title}</strong>
                <small>{k === 'letters' && count ? count + ' ready to open' : subtitle}</small>
              </span>
              <ChevronRight />
            </button>
          ),
      )}
      <small>Private to this browser. Export regular backups and keep them somewhere safe.</small>
    </Sheet>
  )
}
const palette = ['#36725d', '#cb9133', '#96745a', '#627e95', '#986a83', '#66834d', '#ab644f']
const starters = [
  'Health and Fitness',
  'Family and Relationships',
  'Work and Responsibilities',
  'Learning and Personal Growth',
  'Hobbies and Creativity',
  'Home and Everyday Life',
  'Rest and Recovery',
]
function AreaForm({ area, seed = '' }: { area?: Area; seed?: string }) {
  const { d, l, update, show } = useLife()
  const [a, set] = useState<Area>(
    () =>
      area ?? {
        id: uid(),
        name: seed,
        color: palette[l.areas.length % 7],
        priority: 'Medium',
        hidden: false,
        target: null,
        groups: [],
        categories: [],
      },
  )
  const back = () => show(<CompassView />)
  const links = activities(d)
  for (const p of d.projects) links.set(p.id, 'Project · ' + p.title)
  for (const r of l.routines) links.set(r.id, 'Routine · ' + r.name)
  for (const p of l.people) links.set(p.id, 'Connection · ' + p.name)
  const total = l.areas
    .filter((x) => x.id !== a.id)
    .reduce((n, x) => n + (x.target ?? 0), a.target ?? 0)
  return (
    <Sheet title="Life area" back={back}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const areas = l.areas
            .filter((x) => x.id !== a.id)
            .map((x) => ({
              ...x,
              groups: x.groups.filter((id) => !a.groups.includes(id)),
              categories: x.categories.filter((id) => !a.categories.includes(id)),
            }))
          areas.splice(area ? l.areas.indexOf(area) : areas.length, 0, a)
          update({ areas }, back)
        }}
      >
        {field('Area name', a.name, (name) => set({ ...a, name }), true)}
        <label>
          Color
          <input
            type="color"
            value={a.color}
            onChange={(e) => set({ ...a, color: e.target.value })}
          />
        </label>
        <label>
          Personal priority
          <select
            value={a.priority}
            onChange={(e) => set({ ...a, priority: e.target.value as Area['priority'] })}
          >
            {levels.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Intended share (%) · optional
          <input
            type="number"
            min={0}
            max={100}
            value={a.target ?? ''}
            onChange={(e) => set({ ...a, target: e.target.value === '' ? null : +e.target.value })}
          />
        </label>
        <small>
          {total}% allocated across all areas.{' '}
          {total > 100
            ? 'Reduce targets to 100% or less.'
            : 'These are intentions. Leave room for change.'}
        </small>
        <Toggle value={a.hidden} change={(hidden) => set({ ...a, hidden })}>
          Hide in compass
        </Toggle>
        <p>
          Assignments also apply to history. Selecting a link moves it here from its previous area.
          Direct activities take priority over projects and categories.
        </p>
        {(['categories', 'groups'] as const).map((k) => (
          <details key={k}>
            <summary>
              {k === 'groups' ? 'Activities and projects' : 'Categories'} · {a[k].length}
            </summary>
            {(k === 'groups' ? [...links] : d.categories.map((x) => [x.id, x.name])).map(
              ([id, title]) => (
                <Toggle
                  key={id}
                  value={a[k].includes(id)}
                  change={(v) =>
                    set({ ...a, [k]: v ? [...a[k], id] : a[k].filter((x) => x !== id) })
                  }
                >
                  {title}
                </Toggle>
              ),
            )}
          </details>
        ))}
        <button disabled={total > 100} className="primary">
          Save area
        </button>
      </form>
    </Sheet>
  )
}
function CompassView() {
  const { d, l, show, today, back, update, go } = useLife()
  const [days, set] = useState(7),
    [id, pick] = useState('')
  const [current, prior] = useMemo(
    () => [balance(d, today, days), balance(d, shift(today, -days), days)],
    [d, today, days],
  )
  const visible = l.areas.filter((a) => !a.hidden)
  const chosen = visible.find((x) => x.id === id)
  const actual = current.reduce((n, r) => n + r.actual, 0)
  const hint = visible.find(
    (a) =>
      a.priority === 'High' && a.target && current.find((r) => r.id === a.id)!.percent < a.target,
  )
  return (
    <Sheet title="Life Compass" wide back={back}>
      <div className="actions">
        {[7, 30].map((n) => (
          <button
            key={n}
            className={days === n ? 'primary' : 'outline'}
            aria-pressed={days === n}
            onClick={() => set(n)}
          >
            Last {n} days
          </button>
        ))}
        <button className="outline" onClick={() => show(<AreaForm />)}>
          Add life area
        </button>
      </div>
      <div className="rose">
        <svg viewBox="-150 -150 300 300" aria-hidden="true">
          {[72, 100, 128, 143].map((r) => (
            <circle key={r} r={r} fill="none" stroke="#c3a57c" strokeOpacity=".36" />
          ))}
          {Array.from({ length: 72 }, (_, i) => (
            <path
              key={i}
              transform={'rotate(' + i * 5 + ')'}
              d={'M0 -143V-' + (i % 6 ? 139 : 132)}
              stroke="#eac584"
            />
          ))}
          {visible.map((a, i) => {
            const arc = 360 / visible.length,
              share = current.find((r) => r.id === a.id)!.percent
            return (
              <g
                key={a.id}
                transform={'rotate(' + (arc * i - 90) + ')'}
                onClick={() => pick(a.id)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  r="100"
                  fill="none"
                  stroke={a.color}
                  strokeWidth="50"
                  strokeOpacity={id === a.id ? '.75' : '.32'}
                  pathLength="360"
                  strokeDasharray={arc * 0.96 + ' 360'}
                />
                {!!share && (
                  <circle
                    r="100"
                    fill="none"
                    stroke={a.color}
                    strokeWidth="49"
                    pathLength="360"
                    strokeDasharray={(arc * 0.96 * share) / 100 + ' 360'}
                  />
                )}
                {a.target !== null && (
                  <path
                    d="M74 0H126"
                    transform={'rotate(' + (arc * 0.96 * a.target) / 100 + ')'}
                    stroke="#ffdc88"
                    strokeWidth="3"
                  />
                )}
                <g
                  transform={
                    'rotate(' +
                    arc * 0.48 +
                    ') translate(100 0) rotate(' +
                    (90 - arc * (i + 0.48)) +
                    ')'
                  }
                >
                  <text y="5" textAnchor="middle" fill="white">
                    {i + 1}
                  </text>
                </g>
              </g>
            )
          })}
          <path d="M0 -65L9 -9L60 0L9 9L0 65L-9 9L-60 0L-9 -9Z" fill="#e8c584" />
          <path d="M0 -65V0L9 -9ZM60 0H0L9 9ZM0 65V0L-9 9ZM-60 0H0L-9 -9Z" fill="#a37432" />
          <circle r="10" fill="#102f26" stroke="#ffe2a6" />
        </svg>
        <div>
          <small>Find your direction</small>
          <h3>{chosen?.name ?? 'Recorded time'}</h3>
          <strong>{spent(chosen ? current.find((x) => x.id === id)!.actual : actual)}</strong>
          <p>Each sector fills with its share of recorded time. Gold marks your intended share.</p>
        </div>
      </div>
      <small>
        Includes hidden and unassigned time in totals. Overlapping time counts once. Previous period
        compares the preceding {days} days.
      </small>
      {!l.areas.length && (
        <>
          <p>Add a custom area or choose a starting point. You decide what belongs there.</p>
          <div className="actions">
            {starters.map((x) => (
              <button className="outline" key={x} onClick={() => show(<AreaForm seed={x} />)}>
                {x}
              </button>
            ))}
          </div>
        </>
      )}
      {current.map((row, i) => {
        const a = l.areas.find((x) => x.id === row.id),
          diff = row.actual - prior[i].actual
        if (a?.hidden) return null
        return (
          <article
            key={row.id}
            className="compassCard"
            style={{ borderInlineStartColor: a?.color }}
          >
            {a ? (
              <div className="between">
                <button className="outline" aria-pressed={a.id === id} onClick={() => pick(a.id)}>
                  {visible.indexOf(a) + 1} · {a.name}
                </button>
                <button className="outline" onClick={() => show(<AreaForm area={a} />)}>
                  Edit area
                </button>
              </div>
            ) : (
              <h3>Unassigned</h3>
            )}
            <strong>
              {spent(row.actual)} recorded · {row.percent.toFixed(1)}% · {spent(row.planned)}{' '}
              planned
            </strong>
            <small>
              {a && a.priority + ' priority · '}
              {a?.target != null && a.target + '% intended · '}
              {diff < 0 ? '−' : '+'}
              {spent(Math.abs(diff))} vs previous period
            </small>
            {a && <Move list={l.areas} index={i} change={(areas) => update({ areas })} />}
          </article>
        )
      })}
      {l.areas
        .filter((a) => a.hidden)
        .map((a) => (
          <button className="outline" key={a.id} onClick={() => show(<AreaForm area={a} />)}>
            Hidden · {a.name}
          </button>
        ))}
      <Toggle value={l.guidance} change={(guidance) => update({ guidance })}>
        Offer gentle planning ideas
      </Toggle>
      {l.guidance && hint && actual > 0 && (
        <article className="compassCard">
          Would you like to make room for {hint.name} this week?
          <button className="outline" onClick={() => update({ guidance: false })}>
            Dismiss suggestions
          </button>
          <LifeLink tool="people" />
        </article>
      )}
      <div className="actions">
        <button className="outline" onClick={() => go('Planner')}>
          Plan some time
        </button>
        <Tools only="decide" />
        <JourneyLink />
        <Tools only="playbook" />
      </div>
    </Sheet>
  )
}
function LetterForm({ letter }: { letter?: Letter }) {
  const { d, l, show, update, today } = useLife()
  const [x, set] = useState<Letter>(
    () =>
      letter ?? {
        id: uid(),
        name: '',
        created: Date.now(),
        text: '',
        media: [],
        area: null,
        project: null,
        milestone: null,
        day: shift(today, 1),
        early: false,
        notify: true,
        opened: null,
        archived: false,
      },
  )
  const [mode, choose] = useState(x.milestone ? 'Milestone' : 'Date'),
    [amount, change] = useState(1)
  const date =
    mode === 'Milestone' ? null : mode === 'Date' ? x.day : after(today, amount, mode === 'Months')
  const p = d.projects.find((p) => p.id === x.project)
  const back = () => show(<Letters />)
  return (
    <Note
      title={letter ? 'Edit letter' : 'Write to Future Me'}
      seed={x.text}
      attachments={x.media}
      custom={{
        label: 'Your message',
        button: 'Seal letter',
        back,
        commit: (text, media) =>
          update(
            {
              letters: put(l.letters, {
                ...x,
                text,
                media,
                day: date,
                milestone: date ? null : x.milestone,
              }),
            },
            back,
          ),
        fields: (
          <>
            {field('Letter title', x.name, (name) => set({ ...x, name }), true)}
            <AreaSelect value={x.area} set={(area) => set({ ...x, area: area || null })} />
            <label>
              Open after
              <select
                value={mode}
                onChange={(e) => {
                  choose(e.target.value)
                  if (!x.day) set({ ...x, day: shift(today, 1) })
                }}
              >
                {['Date', 'Days', 'Months', 'Milestone'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {mode === 'Date'
              ? dateField(
                  'Opening date',
                  x.day ?? '',
                  (day) => set({ ...x, day }),
                  letter ? '1900-01-01' : today,
                )
              : mode !== 'Milestone' && (
                  <label>
                    {mode} from today · {date}
                    <input
                      required
                      type="number"
                      min={1}
                      max={1200}
                      value={amount || ''}
                      onChange={(e) => change(+e.target.value)}
                    />
                  </label>
                )}
            <label>
              Project
              <select
                required={mode === 'Milestone'}
                value={x.project ?? ''}
                onChange={(e) => set({ ...x, project: e.target.value || null, milestone: null })}
              >
                <option value="">Choose project</option>
                {d.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            {mode === 'Milestone' && (
              <label>
                Recorded milestone
                <select
                  required
                  value={x.milestone ?? ''}
                  onChange={(e) => set({ ...x, milestone: e.target.value })}
                >
                  <option value="">Choose a milestone</option>
                  {p?.milestones.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                      {m.done ? ' · completed' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Toggle value={x.early} change={(early) => set({ ...x, early })}>
              Allow opening early
            </Toggle>
            <Toggle value={x.notify} change={(notify) => set({ ...x, notify })}>
              Private reminder when ready
            </Toggle>
            <small>
              Sealing is a personal preference. Editing and backups can reveal the message. Local
              storage is not encrypted by this app.
            </small>
          </>
        ),
      }}
    />
  )
}
function Letters() {
  const { d, l, back, update, show, today, confirm } = useLife()
  const [opened, read] = useState('')
  const status = (x: Letter) =>
    x.archived
      ? 'Archived'
      : x.opened
        ? 'Opened messages'
        : ready(d, x, today)
          ? 'Ready to open'
          : 'Waiting for me'
  return (
    <Sheet title="Future Me" back={back}>
      <p className="script">Messages across time</p>
      <button className="primary" onClick={() => show(<LetterForm />)}>
        <Mail />
        Write a letter
      </button>
      <small>
        Ready dates are checked when you return. Alerts may wait while the browser is closed or
        asleep.
      </small>
      {['Ready to open', 'Waiting for me', 'Opened messages', 'Archived'].map((k) => {
        const list = l.letters.filter((x) => status(x) === k)
        return (
          <section className="stack" key={k}>
            <h3>
              {k} · {list.length}
            </h3>
            {list.map((x) => {
              const patch = (v: Partial<Letter>) =>
                update({ letters: put(l.letters, { ...x, ...v }) })
              const project = d.projects.find((p) => p.id === x.project)
              const milestone = project?.milestones.find((m) => m.id === x.milestone)
              return (
                <article className="compassCard letter" key={x.id}>
                  <Mail />
                  <h3>{x.name}</h3>
                  <small>
                    Written {dayOf(new Date(x.created))} ·{' '}
                    {x.day ?? milestone?.title ?? 'Milestone unavailable'} {project?.title}{' '}
                    {l.areas.find((a) => a.id === x.area)?.name}
                  </small>
                  {opened === x.id && x.opened && !x.archived ? (
                    <div className="paperLetter">
                      <p>{x.text}</p>
                      <MediaList list={x.media} />
                    </div>
                  ) : (
                    !x.archived &&
                    (x.opened || ready(d, x, today) || x.early) && (
                      <button
                        className="primary"
                        onClick={() => {
                          if (!x.opened) patch({ opened: Date.now() })
                          read(x.id)
                        }}
                      >
                        {x.opened || ready(d, x, today) ? 'Open letter' : 'Open early'}
                      </button>
                    )
                  )}
                  <div className="actions">
                    <button
                      className="outline"
                      onClick={() => {
                        const edit = () => show(<LetterForm letter={x} />)
                        if (!x.opened && !ready(d, x, today))
                          confirm({
                            title: 'Edit a sealed message?',
                            message: 'Editing reveals its contents before opening day.',
                            accept: 'Continue editing',
                            action: edit,
                          })
                        else edit()
                      }}
                    >
                      Edit letter
                    </button>
                    <button className="outline" onClick={() => patch({ archived: !x.archived })}>
                      {x.archived ? 'Restore' : 'Archive'}
                    </button>
                    <button
                      className="outline"
                      onClick={() =>
                        confirm({
                          title: 'Delete letter?',
                          message: 'The message and attachments will be removed.',
                          danger: true,
                          accept: 'Delete',
                          action: () => update({ letters: l.letters.filter((y) => y.id !== x.id) }),
                        })
                      }
                    >
                      Delete
                    </button>
                  </div>
                </article>
              )
            })}
          </section>
        )
      })}
    </Sheet>
  )
}
function PersonForm({ person }: { person?: Person }) {
  const { l, show, update, today } = useLife(),
    back = () => show(<People />)
  const [x, set] = useState<Person>(
    () =>
      person ?? {
        id: uid(),
        name: '',
        relation: '',
        notes: '',
        preference: '',
        dates: [],
        weekday: null,
        time: '09:00',
        notify: false,
        media: [],
      },
  )
  const [area, map] = useState(l.areas.find((a) => a.groups.includes(x.id))?.id ?? '')
  return (
    <Note
      title={person ? 'Edit connection' : 'New connection'}
      seed={x.notes}
      attachments={x.media}
      custom={{
        label: 'Personal notes',
        button: 'Save connection',
        optional: true,
        back,
        commit: (notes, media) =>
          update(
            {
              people: put(l.people, { ...x, notes, media }),
              areas: assign(l.areas, area, 'groups', x.id),
            },
            back,
          ),
        fields: (
          <>
            {field('Name or nickname', x.name, (name) => set({ ...x, name }), true)}
            {field('Relationship', x.relation, (relation) => set({ ...x, relation }), false, 20000)}
            {field(
              'Communication preferences',
              x.preference,
              (preference) => set({ ...x, preference }),
              false,
              20000,
            )}
            <AreaSelect value={area} set={map} />
            {x.dates.map((v, i) => (
              <article className="compassCard" key={i}>
                {field(
                  'Occasion',
                  v.label,
                  (label) =>
                    set({ ...x, dates: x.dates.map((a, n) => (i === n ? { ...a, label } : a)) }),
                  true,
                )}
                {dateField('Annual date', v.day, (day) =>
                  set({ ...x, dates: x.dates.map((a, n) => (i === n ? { ...a, day } : a)) }),
                )}
                <button
                  type="button"
                  className="outline"
                  onClick={() => set({ ...x, dates: x.dates.filter((_, n) => n !== i) })}
                >
                  Remove date
                </button>
              </article>
            ))}
            <button
              type="button"
              className="outline"
              onClick={() => set({ ...x, dates: [...x.dates, { day: today, label: '' }] })}
            >
              Add important date
            </button>
            <Toggle value={x.notify} change={(notify) => set({ ...x, notify })}>
              Remind me on annual dates
            </Toggle>
            <label>
              Weekly check-in
              <select
                value={x.weekday ?? ''}
                onChange={(e) =>
                  set({ ...x, weekday: e.target.value === '' ? null : +e.target.value })
                }
              >
                <option value="">Off</option>
                {week.map((day, i) => (
                  <option value={i} key={day}>
                    {day}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Reminder time
              <input
                required
                type="time"
                value={x.time}
                onChange={(e) => set({ ...x, time: e.target.value })}
              />
            </label>
          </>
        ),
      }}
    />
  )
}
function People() {
  const { d, l, show, back, confirm, update, today, returnToTour } = useLife()
  const occasions = l.people
    .flatMap((p) => p.dates.map((v) => ({ ...v, person: p.name, next: anniversary(v.day, today) })))
    .sort((a, b) => a.next.localeCompare(b.next))
  const planned = Array.from({ length: 30 }, (_, n) => onDay(d, shift(today, n)))
    .flat()
    .filter((i) => openItem(i) && l.people.some((p) => p.id === i.group))
  return (
    <Sheet title="Connection Keeper" back={back}>
      <p className="script">People I care about</p>
      <button className="primary" onClick={() => show(<PersonForm />)}>
        <Heart />
        Add connection
      </button>
      <small>
        Only the people you add. No contact access or messages. Alerts are generic and depend on
        your reminder settings.
      </small>
      <h3>Upcoming important dates</h3>
      {occasions.map((o, i) => (
        <p key={i}>
          {o.next} · {o.person} · {o.label}
        </p>
      ))}
      <details>
        <summary>Planned connections · next 30 days ({planned.length})</summary>
        {planned.map((i) => (
          <p key={i.key}>
            {i.task.day} · {i.task.time} {i.task.title} ·{' '}
            {l.people.find((p) => p.id === i.group)?.name}
          </p>
        ))}
      </details>
      {l.people.map((p) => (
        <article key={p.id} className="compassCard person">
          <div className="row">
            <span>{p.name[0]}</span>
            <div>
              <h3>{p.name}</h3>
              <small>{p.relation}</small>
            </div>
          </div>
          <p>{p.preference}</p>
          {p.weekday !== null && (
            <small>
              {week[p.weekday]} · {p.time}
            </small>
          )}
          <details>
            <summary>Personal notes & photos</summary>
            <p>{p.notes}</p>
            <MediaList list={p.media} />
          </details>
          <div className="actions">
            <button
              className="primary"
              onClick={() =>
                show(
                  <Editor linkedGroup={p.id} draft={{ ...blank(today), title: 'Time together' }} />,
                )
              }
            >
              Plan time
            </button>
            <button className="outline" onClick={() => show(<PersonForm person={p} />)}>
              Edit connection
            </button>
            <button
              className="outline"
              disabled={!!returnToTour}
              onClick={() => download(JSON.stringify(p), 'application/json', 'connection.json')}
            >
              Export profile
            </button>
            <button
              className="outline"
              onClick={() =>
                confirm({
                  title: 'Delete connection?',
                  message:
                    'Remove this profile, its attachments and reminders. Planner activities and recorded time stay.',
                  accept: 'Delete',
                  danger: true,
                  action: () => update({ people: l.people.filter((v) => v.id !== p.id) }),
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
function LabForm({ experiment }: { experiment?: Experiment }) {
  const { d, l, update, today, show } = useLife(),
    back = () => show(<Lab />)
  const [x, set] = useState<Experiment>(
    () =>
      experiment ?? {
        id: uid(),
        name: '',
        idea: '',
        why: '',
        frequency: '',
        question: '',
        notes: '',
        link: null,
        start: today,
        end: null,
        status: 'Active',
        finding: '',
        routine: null,
        strategy: null,
        checks: [],
      },
  )
  const links = activities(d)
  for (const r of l.routines) links.set(r.id, 'Routine · ' + r.name)
  return (
    <Sheet title="Experiment" back={back}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          update({ experiments: put(l.experiments, x) }, back)
        }}
      >
        {field('Experiment name', x.name, (name) => set({ ...x, name }), true)}
        {field('What would you like to try?', x.idea, (idea) => set({ ...x, idea }), true, 20000)}
        {field('Why?', x.why, (why) => set({ ...x, why }), false, 20000)}
        <label>
          Linked activity or routine
          <select
            value={x.link ?? ''}
            onChange={(e) => set({ ...x, link: e.target.value || null })}
          >
            <option value="">None</option>
            {[...links].map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {dateField('Start date', x.start, (start) => set({ ...x, start }))}
        {dateField(
          'Optional end date',
          x.end ?? '',
          (end) => set({ ...x, end: end || null }),
          x.start,
          false,
        )}
        {field(
          'Suggested frequency',
          x.frequency,
          (frequency) => set({ ...x, frequency }),
          false,
          20000,
        )}
        {field(
          'Check-in question',
          x.question,
          (question) => set({ ...x, question }),
          false,
          20000,
        )}
        <label>
          Notes
          <textarea
            maxLength={20000}
            value={x.notes}
            onChange={(e) => set({ ...x, notes: e.target.value })}
          />
        </label>
        <button className="primary">Save experiment</button>
      </form>
    </Sheet>
  )
}
function Observation({ x }: { x: Experiment }) {
  const { l, show, update } = useLife()
  const [check, set] = useState<Experiment['checks'][number]>(() => ({
    id: uid(),
    at: Date.now(),
    tried: false,
    feel: '',
    help: 'Unsure',
    rating: null,
    text: '',
    media: [],
  }))
  const back = () => show(<Lab />)
  return (
    <Note
      title="Experiment check-in"
      custom={{
        back,
        label: 'Reflection',
        optional: true,
        button: 'Save observation',
        commit: (text, media) =>
          update(
            {
              experiments: put(l.experiments, {
                ...x,
                checks: [{ ...check, at: Date.now(), text, media }, ...x.checks],
              }),
            },
            back,
          ),
        fields: (
          <>
            <h3>{x.name}</h3>
            <p>{x.question}</p>
            <Toggle value={check.tried} change={(tried) => set({ ...check, tried })}>
              I tried it
            </Toggle>
            {field('How did it feel?', check.feel, (feel) => set({ ...check, feel }), false, 20000)}
            <label>
              Did it help?
              <select
                value={check.help}
                onChange={(e) => set({ ...check, help: e.target.value as typeof check.help })}
              >
                {['Unsure', 'Yes', 'No'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Optional rating · 1 to 5
              <input
                type="number"
                min={1}
                max={5}
                value={check.rating ?? ''}
                onChange={(e) => set({ ...check, rating: +e.target.value || null })}
              />
            </label>
          </>
        ),
      }}
    />
  )
}
function Lab() {
  const { l, show, back, update, confirm, d, enabled, today, start, save, toast } = useLife()
  const [tab, set] = useState<Experiment['status'] | 'Findings'>('Active')
  const list = l.experiments.filter((x) => (tab === 'Findings' ? x.finding : x.status === tab))
  return (
    <Sheet title="Habit Laboratory" back={back}>
      <p className="script">Discover what works for you</p>
      <button className="primary" onClick={() => show(<LabForm />)}>
        New experiment
      </button>
      <div className="actions">
        {(['Active', 'Paused', 'Completed', 'Findings'] as const).map((s) => (
          <button
            key={s}
            aria-pressed={tab === s}
            className={tab === s ? 'primary' : 'outline'}
            onClick={() => set(s)}
          >
            {s}
          </button>
        ))}
      </div>
      <small>Your observations are personal. Skipping a day is always okay.</small>
      {!list.length && <p>No entries here yet.</p>}
      {list.map((x) => {
        const patch = (v: Partial<Experiment>) =>
          update({ experiments: put(l.experiments, { ...x, ...v }) })
        const results = findings(x),
          item = onDay(d, today).find((i) => i.group === x.link && openItem(i)),
          r = l.routines.find((r) => r.id === x.link)
        return (
          <article className="compassCard labPage" key={x.id}>
            <small>
              {x.start} {x.end && ' – ' + x.end} · {x.frequency}
            </small>
            <h3>{x.name}</h3>
            <p>{x.idea}</p>
            <p>{x.why}</p>
            <p>{x.notes}</p>
            <div className="observationDots" aria-hidden="true">
              {x.checks.slice(0, 21).map((c) => (
                <i key={c.id} className={c.tried ? 'tried' : ''} />
              ))}
            </div>
            <strong>
              Tried on {results.days} distinct days · marked helpful {results.helpful} of{' '}
              {results.count} tries
            </strong>
            {x.end && today >= x.end && x.status === 'Active' && (
              <p>Your review date is here. Continue, adjust or finish when you’re ready.</p>
            )}
            <details>
              <summary>Observation history ({x.checks.length})</summary>
              {x.checks.map((c) => (
                <div className="bridgeLine" key={c.id}>
                  <small>
                    {new Date(c.at).toLocaleString()} · {c.tried ? 'Tried' : 'Skipped'} · Helpful?{' '}
                    {c.help} {c.rating && c.rating + '/5'}
                  </small>
                  <p>
                    {c.feel} {c.text}
                  </p>
                  <MediaList list={c.media} />
                </div>
              ))}
            </details>
            <div className="actions">
              {x.status === 'Active' && (
                <>
                  <button className="primary" onClick={() => show(<Observation x={x} />)}>
                    Check in
                  </button>
                  {r && enabled('routines') ? (
                    <button className="outline" onClick={() => show(<Routines />)}>
                      Open {r.name}
                    </button>
                  ) : (
                    <button
                      className="outline"
                      onClick={() =>
                        start(
                          begin(
                            item?.task.title ?? x.name,
                            (item?.task.minutes ?? 10) * 60000,
                            Date.now(),
                            item,
                          ),
                        )
                      }
                    >
                      Focus · {item?.task.minutes ?? 10} min
                    </button>
                  )}
                  <button
                    className="outline"
                    onClick={() => show(<Editor draft={{ ...blank(today), title: x.name }} />)}
                  >
                    Plan a try
                  </button>
                </>
              )}
              <button className="outline" onClick={() => show(<LabForm experiment={x} />)}>
                Edit experiment
              </button>
              <button
                className="outline"
                onClick={() => {
                  const status = x.status === 'Active' ? 'Paused' : 'Active'
                  patch({ status })
                  set(status)
                }}
              >
                {x.status === 'Active' ? 'Pause' : 'Resume'}
              </button>
              {x.status !== 'Completed' && (
                <button
                  className="outline"
                  onClick={() => {
                    patch({ status: 'Completed' })
                    set('Completed')
                  }}
                >
                  Complete experiment
                </button>
              )}
            </div>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                patch({ finding: String(new FormData(e.currentTarget).get('finding')).trim() })
                toast('Finding saved.')
              }}
            >
              <label>
                What did you notice? What would you adjust?
                <textarea required maxLength={3000} name="finding" defaultValue={x.finding} />
              </label>
              <button className="outline">Save finding</button>
            </form>
            {x.finding && <p>{x.finding}</p>}
            {enabled('routines') && !x.routine && (
              <button
                className="outline"
                onClick={() =>
                  confirm({
                    title: 'Turn into a routine?',
                    message:
                      'Create a manual routine with one editable step. No Planner event will be added.',
                    accept: 'Create routine',
                    action: () => {
                      const routine = makeRoutine(x.name)
                      routine.description = x.idea
                      update({
                        routines: [routine, ...l.routines],
                        experiments: put(l.experiments, {
                          ...x,
                          routine: routine.id,
                          link: routine.id,
                        }),
                      })
                      show(<Routines />)
                    },
                  })
                }
              >
                Turn into routine
              </button>
            )}
            {x.finding && !x.strategy && !d.companion.disabled.includes('playbook') && (
              <button
                className="outline"
                onClick={() =>
                  confirm({
                    title: 'Save to Playbook?',
                    message: x.finding,
                    accept: 'Save strategy',
                    action: () => {
                      const strategy = uid()
                      save({
                        life: { ...l, experiments: put(l.experiments, { ...x, strategy }) },
                        companion: {
                          ...d.companion,
                          strategies: [
                            {
                              id: strategy,
                              name: x.name,
                              description: x.finding.slice(0, 3000),
                              category: 'Experiment',
                              link: x.link,
                              when: '',
                              notes: '',
                              created: Date.now(),
                              pinned: false,
                              archived: false,
                              tool: 'Momentum',
                              reflections: [],
                            },
                            ...d.companion.strategies,
                          ],
                        },
                      })
                      toast('Saved in My Personal Playbook.')
                    },
                  })
                }
              >
                Save to Playbook
              </button>
            )}
          </article>
        )
      })}
      <Tools only="playbook" />
    </Sheet>
  )
}
function makeStep(title = '') {
  return { id: uid(), title, notes: '', essential: true, minutes: null }
}
function makeRoutine(name = ''): Routine {
  return {
    id: uid(),
    name,
    description: '',
    category: 'general',
    icon: 'Sunrise',
    short: false,
    schedule: null,
    steps: [makeStep(name)],
  }
}
const icons = { Sunrise, Moon, Coffee, Leaf }
function RoutineForm({ routine }: { routine?: Routine }) {
  const { d, l, show, save, today } = useLife(),
    back = () => show(<Routines />)
  const [x, set] = useState(() => routine ?? makeRoutine())
  const old = d.series.find((s) => s.id === x.schedule && s.group === x.id)
  const [days, select] = useState<number[]>(old?.days ?? [])
  const [time, when] = useState(old?.task.time ?? '08:00')
  const [area, map] = useState(l.areas.find((a) => a.groups.includes(x.id))?.id ?? '')
  const [energy, effort] = useState(old?.task.energy ?? '')
  const full = routineTask(x, today),
    short = routineTask(x, today, true)
  const invalid =
    full.minutes > 1440 || !short.minutes || (x.short && short.minutes === full.minutes)
  return (
    <Sheet title="Design routine" back={back}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (invalid) return
          if (old && d.timer?.group === x.id) return
          const schedule = days.length ? (old?.id ?? uid()) : null
          const series = d.series.filter((s) => s !== old)
          // Retiring a plan keeps previous occurrences and their original history keys.
          if (old && !schedule && old.task.day < today)
            series.push({ ...old, until: shift(today, -1) })
          if (schedule)
            series.push({
              id: schedule,
              group: x.id,
              days,
              every: 1,
              until: null,
              task: {
                ...full,
                day: old?.task.day ?? today,
                time,
                energy: (energy as Item['task']['energy']) || null,
                reminder: old?.task.reminder ?? null,
              },
            })
          save(
            {
              series,
              life: {
                ...l,
                routines: put(l.routines, { ...x, schedule }),
                areas: assign(l.areas, area, 'groups', x.id),
              },
            },
            back,
          )
        }}
      >
        {field('Routine name', x.name, (name) => set({ ...x, name }), true)}
        <label>
          Description
          <textarea
            maxLength={20000}
            value={x.description}
            onChange={(e) => set({ ...x, description: e.target.value })}
          />
        </label>
        <label>
          Energy needed
          <select value={energy} onChange={(e) => effort(e.target.value)}>
            <option value="">Any</option>
            {levels.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Routine icon
          <select
            value={x.icon}
            onChange={(e) => set({ ...x, icon: e.target.value as Routine['icon'] })}
          >
            {Object.keys(icons).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select value={x.category} onChange={(e) => set({ ...x, category: e.target.value })}>
            {d.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <AreaSelect value={area} set={map} />
        {x.steps.map((s, i) => {
          const edit = (v: Partial<typeof s>) => set({ ...x, steps: put(x.steps, { ...s, ...v }) })
          return (
            <article key={s.id} className="compassCard">
              <div className="between">
                <strong>Step {i + 1}</strong>
                <Move list={x.steps} index={i} change={(steps) => set({ ...x, steps })} />
                <button
                  type="button"
                  aria-label={'Remove step ' + (i + 1)}
                  className="icon"
                  disabled={x.steps.length === 1}
                  onClick={() => set({ ...x, steps: x.steps.filter((a) => a.id !== s.id) })}
                >
                  <X />
                </button>
              </div>
              {field('Step title ' + (i + 1), s.title, (title) => edit({ title }), true)}
              <label>
                Estimated minutes
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={s.minutes ?? ''}
                  onChange={(e) => edit({ minutes: e.target.value ? +e.target.value : null })}
                />
              </label>
              {field('Step notes', s.notes, (notes) => edit({ notes }), false, 2000)}
              <Toggle value={s.essential} change={(essential) => edit({ essential })}>
                Essential in short version
              </Toggle>
            </article>
          )
        })}
        <button
          type="button"
          className="outline"
          disabled={x.steps.length >= 200}
          onClick={() => set({ ...x, steps: [...x.steps, makeStep()] })}
        >
          Add step
        </button>
        <Toggle value={x.short} change={(short) => set({ ...x, short })}>
          Offer short version
        </Toggle>
        <small>
          Full · {full.minutes} min {x.short && ' · Short · ' + short.minutes + ' min'}. Untimed
          steps reserve one minute in Planner. Keep at least one essential step and at most 24 hours
          total.
        </small>
        {invalid && (
          <p role="alert">
            Check your duration and include both essential and optional steps for a short version.
          </p>
        )}
        <h3>Preferred schedule</h3>
        <p>
          Leave all days clear for manual use. Saving updates this routine’s repeating plan.
          Existing exceptions stay separate.
        </p>
        <div className="actions">
          <button type="button" className="outline" onClick={() => select([])}>
            Manual
          </button>
          <button type="button" className="outline" onClick={() => select(week.map((_, i) => i))}>
            Daily
          </button>
          {week.map((v, i) => (
            <button
              type="button"
              className={days.includes(i) ? 'primary' : 'outline'}
              aria-pressed={days.includes(i)}
              key={v}
              onClick={() => select(days.includes(i) ? days.filter((n) => n !== i) : [...days, i])}
            >
              {v}
            </button>
          ))}
        </div>
        {!!days.length && (
          <label>
            Preferred start time
            <input type="time" required value={time} onChange={(e) => when(e.target.value)} />
          </label>
        )}
        {old && d.timer?.group === x.id && (
          <p>Finish the active routine before editing its schedule.</p>
        )}
        <button className="primary" disabled={invalid || (!!old && d.timer?.group === x.id)}>
          Save routine
        </button>
      </form>
    </Sheet>
  )
}
export function LifeAssignment({ item }: { item: Item }) {
  const { enabled, l, update } = useLife()
  if (!enabled('compass') || !l.areas.length) return null
  return (
    <details>
      <summary>Life Compass · activity history</summary>
      <p>
        This assignment includes every activity sharing this link. Leave unassigned to use project
        or category defaults.
      </p>
      <AreaSelect
        value={l.areas.find((a) => a.groups.includes(item.group))?.id ?? null}
        set={(area) => update({ areas: assign(l.areas, area, 'groups', item.group) })}
      />
    </details>
  )
}
export function RoutineStart({ item, routine }: { item?: Item; routine?: Routine }) {
  const { l, enabled, d, show, save, go } = useLife()
  const r = routine ?? l.routines.find((x) => x.id === item?.group)
  if (!r || !enabled('routines') || (item && !openItem(item))) return null
  function launch(short: boolean) {
    if (d.timer) return go('Focus')
    save({ timer: guideTimer(r!, short, Date.now(), item) })
    show(<Guide />)
  }
  const shortened =
    item &&
    r.short &&
    r.steps.some((s) => !s.essential && !item.task.steps.some((a) => a.id === s.id))
  return (
    <div className="actions">
      {!shortened && (
        <button className="primary" onClick={() => launch(false)}>
          {d.timer ? 'Return to focus' : 'Start full routine'}
        </button>
      )}
      {shortened && d.timer && (
        <button className="primary" onClick={() => go('Focus')}>
          Return to focus
        </button>
      )}
      {r.short && !d.timer && (
        <button className="outline" onClick={() => launch(true)}>
          Start short version
        </button>
      )}
    </div>
  )
}
function Routines() {
  const { d, l, today, show, back } = useLife()
  const items = onDay(d, today)
  return (
    <Sheet title="Routine Builder" back={back}>
      <p className="script">Find your rhythm</p>
      <button className="primary" onClick={() => show(<RoutineForm />)}>
        New routine
      </button>
      {d.timer?.guide && (
        <button className="outline" onClick={() => show(<Guide />)}>
          Continue routine
        </button>
      )}
      {l.routines.map((r) => {
        const Icon = icons[r.icon],
          scheduled = items.find((i) => i.group === r.id && openItem(i)),
          series = d.series.find((s) => s.id === r.schedule)
        const history = d.sessions.filter((s) => s.guide?.routine === r.id)
        return (
          <article key={r.id} className="compassCard">
            <div className="row">
              <Icon />
              <h3>{r.name}</h3>
            </div>
            <p>{r.description}</p>
            <small>
              {series
                ? series.days.map((n) => week[n].slice(0, 3)).join(' ') + ' · ' + series.task.time
                : 'Manual'}{' '}
              · {r.steps.length} steps · {routineTask(r, today).minutes} min{' '}
              {r.short && ' · Short ' + routineTask(r, today, true).minutes + ' min'}
            </small>
            {scheduled && <small>Linked to today’s Planner activity</small>}
            <RoutineStart routine={r} item={scheduled} />
            <div className="actions">
              <button className="outline" onClick={() => show(<RoutineForm routine={r} />)}>
                Edit routine
              </button>
              <button
                className="outline"
                onClick={() =>
                  show(
                    <RoutineForm
                      routine={{
                        ...r,
                        id: uid(),
                        schedule: null,
                        name: (r.name + ' copy').slice(0, 160),
                      }}
                    />,
                  )
                }
              >
                Save a version
              </button>
              <button className="outline" onClick={() => show(<Momentum item={scheduled} />)}>
                Momentum
              </button>
            </div>
            <details>
              <summary>Routine history ({history.length})</summary>
              {history.map((s) => (
                <div className="bridgeLine" key={s.id}>
                  <p>
                    {new Date(s.start).toLocaleString()} – {new Date(s.end).toLocaleString()} ·{' '}
                    {spent(s.ms)} · {s.guide?.short ? 'Short' : 'Full'} · {s.outcome}
                  </p>
                  {s.guide?.steps.map((step) => (
                    <small key={step.id}>
                      {step.title} · {step.result ?? 'Open'}
                    </small>
                  ))}
                </div>
              ))}
            </details>
          </article>
        )
      })}
    </Sheet>
  )
}
export function Guide() {
  const { d, save, now, show, go, confirm } = useLife()
  const t = d.timer,
    g = t?.guide
  if (!t || !g) return null
  const step = g.steps.find((s) => !s.result),
    next = g.steps.filter((s) => !s.result)[1],
    count = g.steps.filter((s) => s.result).length
  const paused = t.running === null
  function mark(result: 'Done' | 'Skipped') {
    const bank = elapsed(t!, Date.now())
    save({
      timer: {
        ...t!,
        guide: {
          ...g!,
          since: bank,
          steps: g!.steps.map((s) => (s === step ? { ...s, result } : s)),
        },
      },
    })
  }
  function end(stopped: boolean) {
    const at = Date.now(),
      i = activeItem(d)
    const complete = g!.steps.every((s) => s.result === 'Done')
    const result = finish(
      d,
      i,
      t!,
      stopped ? 'Stopped' : complete ? 'Completed' : 'Partial',
      elapsed(t!, at),
      '',
      at,
    )
    if (i && !stopped && result.changes)
      result.changes = result.changes.map((row) =>
        row.key !== i.key
          ? row
          : {
              ...row,
              task: {
                ...row.task,
                steps: row.task.steps.map((s) =>
                  g!.steps.some((a) => a.id === s.id && a.result === 'Done')
                    ? { ...s, done: true }
                    : s,
                ),
              },
            },
      )
    save(result)
    go('Today')
    if (d.prefs.ritual) show(<Ritual />)
  }
  return (
    <Sheet title={t.title}>
      <div className="lifeBanner">
        <small>
          {g.short ? 'Short' : 'Full'} · {count} of {g.steps.length} steps reviewed
        </small>
        <progress aria-label="Routine progress" value={count} max={g.steps.length} />
        <h2>{step?.title ?? 'A moment to breathe'}</h2>
        <p>{step?.notes}</p>
        <strong>
          {step?.minutes
            ? digital(Math.max(0, step.minutes * 60000 - elapsed(t, now) + g.since))
            : digital(elapsed(t, now))}
        </strong>
        <small>
          {paused ? 'Paused' : step?.minutes ? 'Step time remaining' : 'Routine time so far'}
        </small>
      </div>
      {next && <p>Up next · {next.title}</p>}
      {step && (
        <div className="actions">
          <button className="primary" onClick={() => mark('Done')}>
            Step done
          </button>
          <button className="outline" onClick={() => mark('Skipped')}>
            Skip step
          </button>
          <button
            className="outline"
            onClick={() => save({ timer: paused ? resume(t, Date.now()) : pause(t, Date.now()) })}
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
        </div>
      )}
      {g.steps
        .filter((s) => s.result)
        .map((s) => (
          <small key={s.id}>
            {s.result} · {s.title}
          </small>
        ))}
      <button
        className={step ? 'outline' : 'primary'}
        onClick={() =>
          step
            ? confirm({
                title: 'Stop here?',
                message: 'Your time and reviewed steps will stay in history.',
                accept: 'Stop routine',
                action: () => end(true),
              })
            : end(false)
        }
      >
        {step ? 'Stop routine' : 'Finish routine'}
      </button>
    </Sheet>
  )
}
