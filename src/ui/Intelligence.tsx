import { StageLink } from './Proactive'
import { JourneyLink } from './Journey'
import { useState } from 'react'
import { Waypoints, Hourglass, Feather, Bookmark, BookOpen, Leaf } from 'lucide-react'
import { type Data, type Project, type Strategy, uid } from '../core/model'
import { options, bridge, simplify, applyPlan } from '../core/intelligence'
import { activities, belongs, projectTime } from '../core/projects'
import { dayOf, spent, clock } from '../core/time'
import { begin } from '../core/timer'
import { onDay, openItem } from '../core/schedule'
import { Sheet, useApp } from './context'
import { Toggle } from './common'
import { Note, MediaList } from './Journal'
import { Details } from './Tasks'
import { Momentum } from './Everyday'

type Feature = Data['companion']['disabled'][number]
const labels: Record<Feature, string> = {
  decide: 'Help Me Decide',
  bridge: 'Memory Bridge',
  playbook: 'My Personal Playbook',
  simplify: 'Simplify My Day',
  waiting: 'I Have a Few Minutes',
  suggestions: 'Suggest saved strategies',
}
function useTools() {
  const app = useApp(),
    c = app.d.companion
  const update = (patch: Partial<typeof c>) => app.save({ companion: { ...c, ...patch } })
  return { ...app, c, update, enabled: (k: Feature) => !c.disabled.includes(k) }
}
function flip<T>(list: T[], x: T) {
  return list.includes(x) ? list.filter((y) => y !== x) : [x, ...list]
}
export function ToolSettings() {
  const { c, update, enabled } = useTools()
  return (
    <section className="card stack">
      <h2>Companion tools</h2>
      {(Object.keys(labels) as Feature[]).map((k) => (
        <Toggle key={k} value={enabled(k)} change={() => update({ disabled: flip(c.disabled, k) })}>
          {labels[k]}
        </Toggle>
      ))}
      <Buffer />
    </section>
  )
}
function Buffer() {
  const { c, update } = useTools()
  return (
    <label>
      Minutes to leave before appointments
      <input
        type="number"
        min="0"
        max="120"
        required
        defaultValue={c.buffer}
        onChange={(e) => {
          if (e.target.validity.valid) update({ buffer: +e.target.value })
        }}
      />
    </label>
  )
}
export function Tools({ only }: { only?: 'decide' | 'playbook' }) {
  const { enabled, show } = useTools()
  const buttons = [
    ['decide', Waypoints, <Decide />],
    ['waiting', Hourglass, <Decide waiting />],
    ['simplify', Feather, <Simplify />],
    ['playbook', BookOpen, <Book />],
  ] as const
  return (
    <>
      {buttons.map(([key, Icon, node]) =>
        enabled(key) && (!only || only === key) ? (
          <button className="outline" data-guide={key} key={key} onClick={() => show(node)}>
            <Icon />
            {labels[key]}
          </button>
        ) : null,
      )}
    </>
  )
}
export function Decide({ waiting = false }) {
  const { d, show, start, go, now, enabled, c, close } = useTools()
  const [minutes, set] = useState(10),
    [offset, rotate] = useState(0)
  const requested = waiting
    ? Number.isInteger(minutes) && minutes > 0 && minutes <= 1440
      ? minutes
      : 0
    : 1440
  const { picks, limit, fixed, buffer } = options(d, now, requested)
  const order = picks.length
    ? [...picks.slice(offset % picks.length), ...picks.slice(0, offset % picks.length)]
    : []
  const first = order[0],
    second =
      order.find((x) => x.item.key !== first.item.key && first.care !== x.care) ??
      order.find((x) => x.item.key !== first.item.key)
  const selected = waiting ? [first] : [first, second]
  const strategy =
    enabled('playbook') &&
    enabled('suggestions') &&
    c.strategies.find(
      (s) =>
        !s.archived &&
        s.link &&
        first &&
        (s.link === first.item.group ||
          d.projects.some((p) => p.id === s.link && belongs(p, first.item.group))),
    )
  const [warning, warn] = useState('')
  function launch(title: string, n: number, pick?: typeof first) {
    const at = Date.now()
    if (dayOf(new Date(at)) !== dayOf(new Date(now)) || options(d, at, requested).limit < n)
      return warn('There’s less time now. Choose a shorter option.')
    start(begin(title, n * 60000, at, pick?.item, pick?.step))
  }
  return (
    <Sheet title={waiting ? labels.waiting : labels.decide}>
      <StageLink tool="whatif" />
      {waiting && (
        <>
          <div className="actions">
            {[5, 10, 15, 20].map((n) => (
              <button
                key={n}
                aria-pressed={minutes === n}
                className={minutes === n ? 'primary' : 'outline'}
                onClick={() => {
                  set(n)
                  rotate(0)
                }}
              >
                {n} min
              </button>
            ))}
          </div>
          <label>
            Custom minutes
            <input
              type="number"
              min={1}
              max={1440}
              value={minutes || ''}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          <details>
            <summary>Adjust buffer</summary>
            <Buffer />
          </details>
        </>
      )}
      <p className="script">What feels right for now?</p>
      <small>
        {limit} min available{' '}
        {fixed
          ? '· ' +
            fixed.task.title +
            ' at ' +
            clock(fixed.task.time!) +
            ' · ' +
            buffer +
            ' min reserved'
          : '· within your day'}
        {d.energy?.day === dayOf(new Date(now)) ? ' · ' + d.energy.level + ' energy' : ''}
      </small>
      {warning && <p role="alert">{warning}</p>}
      {!first && (
        <p>
          {limit
            ? 'No saved tasks fit this window and energy level.'
            : 'There’s no clear time right now. It’s okay to wait.'}
        </p>
      )}
      {selected.map(
        (x, i) =>
          x && (
            <article className="compassCard" key={x.item.key}>
              <small>
                {waiting
                  ? 'A short activity'
                  : i && x.care === first.care
                    ? 'Another option'
                    : x.care
                      ? 'Take care of something'
                      : 'Make progress'}
              </small>
              <h3>
                {x.title} · {x.minutes} min
              </h3>
              <p>
                {x.step && x.item.task.title + ' · '}
                {x.reason}
              </p>
              <div className="actions">
                <button className="primary" onClick={() => launch(x.title, x.minutes, x)}>
                  Start focus
                </button>
                <button className="outline" onClick={() => show(<Details item={x.item} />)}>
                  View task
                </button>
              </div>
            </article>
          ),
      )}
      {limit > 0 && (
        <article className="compassCard">
          <small>Recharge</small>
          <h3>Quiet break · {Math.min(limit, 10)} min</h3>
          <p>Leave room to breathe. Nothing needs finishing.</p>
          <button className="outline" onClick={() => launch('Quiet break', Math.min(limit, 10))}>
            <Leaf />
            Take a break
          </button>
        </article>
      )}
      {strategy && !waiting && (
        <button className="outline" onClick={() => show(<Try entry={strategy} />)}>
          Try your strategy · {strategy.name}
        </button>
      )}
      <div className="actions">
        {picks.length > 1 && (
          <button className="outline" onClick={() => rotate(offset + 1)}>
            Another suggestion
          </button>
        )}
        {waiting && limit > 0 && (
          <button className="outline" onClick={() => launch('Short focus', limit)}>
            Focus for {limit} min
          </button>
        )}
        {!waiting && limit >= 2 && (
          <button className="outline" onClick={() => show(<Momentum item={first?.item} />)}>
            Try Momentum
          </button>
        )}
        <button className="outline" onClick={() => go('Planner')}>
          Choose in Planner
        </button>
        <button className="outline" onClick={close}>
          Not now
        </button>
      </div>
    </Sheet>
  )
}
export function BridgeLink({ project, group }: { project?: Project; group?: string | null }) {
  const { d, show, enabled } = useTools()
  const p = project ?? d.projects.find((p) => belongs(p, group ?? null))
  return p && enabled('bridge') ? (
    <button
      data-guide="resumeDinner"
      className="outline"
      onClick={() => show(<Bridge project={p} />)}
    >
      <Bookmark />
      Pick Up Where You Left Off
    </button>
  ) : null
}
export function Bridge({ project: p }: { project: Project }) {
  const { d, now, c, update, start, show } = useTools()
  const { notes, progress, remaining, done, items, last } = bridge(d, p, dayOf(new Date(now)))
  const [mins, set] = useState(25),
    [count, more] = useState(5)
  return (
    <Sheet title="Memory Bridge">
      <JourneyLink project={p} tool="maps" />
      <p className="script">Welcome back</p>
      <h3>{p.title}</h3>
      <details>
        <summary>Choose what appears</summary>
        {(['Progress', 'Steps', 'Notes', 'Media'] as const).map((x) => (
          <Toggle
            key={x}
            value={!c.hidden.includes(x)}
            change={() => update({ hidden: flip(c.hidden, x) })}
          >
            {x}
          </Toggle>
        ))}
      </details>
      {!last && !notes.length && !progress.length && !done.length && (
        <p>No recorded progress yet. Leave a note for next time.</p>
      )}
      {!c.hidden.includes('Progress') && (
        <article className="compassCard">
          <small>{spent(projectTime(p, d.sessions))} recorded</small>
          {last && (
            <p>
              Last session · {new Date(last.end).toLocaleDateString()} · {last.title} ·{' '}
              {spent(last.ms)} · {last.outcome}
            </p>
          )}
          {done.map((m) => (
            <p key={m.id}>✓ {m.title}</p>
          ))}
          {progress.map((m, i) => (
            <div key={i} className="bridgeLine">
              <small>{new Date(m.at).toLocaleDateString()}</small>
              <p>{m.text}</p>
            </div>
          ))}
        </article>
      )}
      {!c.hidden.includes('Steps') && (
        <article className="compassCard">
          <h3>Remaining steps</h3>
          {remaining.map((m, i) => (
            <p key={m.id}>
              {i ? '○ ' : 'Next milestone · '}
              {m.title}
            </p>
          ))}
          {items.map((i) => (
            <div key={i.key}>
              <button className="outline" onClick={() => show(<Details item={i} />)}>
                {i.task.title}
              </button>
              {i.task.steps
                .filter((s) => !s.done)
                .map((s) => (
                  <p key={s.id}>○ {s.title}</p>
                ))}
              {i.task.notes && <p>{i.task.notes}</p>}
            </div>
          ))}
          {!remaining.length && !items.length && (
            <p>No pending milestones or active steps to show.</p>
          )}
        </article>
      )}
      <label>
        Focus minutes
        <input
          type="number"
          min={1}
          max={1440}
          value={mins || ''}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <button
        className="primary"
        disabled={!Number.isInteger(mins) || mins < 1 || mins > 1440}
        onClick={() =>
          start({ ...begin(p.title, mins * 60000, Date.now()), group: p.id, category: p.category })
        }
      >
        Resume Project
      </button>
      <button
        className="outline"
        onClick={() => show(<Note group={p.id} title="Next Time" seed="Next time — " />)}
      >
        Next Time · note, photo or voice
      </button>
      {notes
        .filter(
          (n) => !c.hidden.includes('Notes') || (n.media.length && !c.hidden.includes('Media')),
        )
        .slice(0, count)
        .map((n) => {
          const media = !c.hidden.includes('Media') && n.media.length > 0
          if (!media && c.hidden.includes('Notes')) return null
          return (
            <article className="compassCard" key={n.id}>
              <small>{new Date(n.at).toLocaleString()}</small>
              {!c.hidden.includes('Notes') && <p className="prose">{n.text}</p>}
              {media && <MediaList list={n.media} />}
              <button
                className="outline"
                aria-pressed={c.pins.includes(n.id)}
                onClick={() => update({ pins: flip(c.pins, n.id) })}
              >
                <Bookmark />
                {c.pins.includes(n.id) ? 'Unpin' : 'Pin note & media'}
              </button>
            </article>
          )
        })}
      {count <
        notes.filter(
          (n) => !c.hidden.includes('Notes') || (n.media.length && !c.hidden.includes('Media')),
        ).length && (
        <button className="outline" onClick={() => more(count + 5)}>
          Earlier notes
        </button>
      )}
    </Sheet>
  )
}
export function Book() {
  const { c, show, update, confirm } = useTools()
  const [query, search] = useState(''),
    [archive, set] = useState(false)
  const list = c.strategies
    .filter(
      (s) =>
        s.archived === archive &&
        [s.name, s.description, s.category, s.when, s.notes]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
  return (
    <Sheet title={labels.playbook}>
      <JourneyLink tool="manual" />
      <p className="script">Discover what works for you</p>
      <button className="primary" onClick={() => show(<Write />)}>
        Add strategy
      </button>
      <label>
        Search strategies
        <input type="search" value={query} onChange={(e) => search(e.target.value)} />
      </label>
      <Toggle value={archive} change={set}>
        Show archived
      </Toggle>
      {!list.length && (
        <p>
          {query || archive
            ? 'No strategies here.'
            : 'Save a routine or a small step that helped you.'}
        </p>
      )}
      {list.map((s) => {
        const last = s.reflections.find((r) => r.tried)
        return (
          <article key={s.id} className="compassCard">
            <small>
              {s.pinned ? '★ ' : ''}
              {s.category} · {new Date(s.created).toLocaleDateString()}
            </small>
            <h3>{s.name}</h3>
            <p>{s.description}</p>
            {s.when && <p>Useful when · {s.when}</p>}
            {s.notes && <p className="prose">{s.notes}</p>}
            {last && <small>Last tried · {new Date(last.at).toLocaleDateString()}</small>}
            {!!s.reflections.length && (
              <details>
                <summary>Reflections ({s.reflections.length})</summary>
                {s.reflections.map((r, i) => (
                  <p key={i}>
                    {new Date(r.at).toLocaleDateString()} · {r.tried ? 'Tried' : 'Didn’t try'} ·
                    Helpful? {r.help} · Try again? {r.again ? 'Yes' : 'No'}
                    <br />
                    {r.text}
                  </p>
                ))}
              </details>
            )}
            <div className="actions">
              {!archive && (
                <button className="primary" onClick={() => show(<Try entry={s} />)}>
                  Try This Strategy
                </button>
              )}
              <button className="outline" onClick={() => show(<Write entry={s} />)}>
                Edit
              </button>
              <button
                className="outline"
                onClick={() =>
                  update({
                    strategies: c.strategies.map((x) =>
                      x === s ? { ...s, archived: !archive } : x,
                    ),
                  })
                }
              >
                {archive ? 'Restore' : 'Archive'}
              </button>
              <button
                className="outline"
                onClick={() =>
                  confirm({
                    title: 'Delete strategy?',
                    message: 'This also removes its reflections.',
                    accept: 'Delete',
                    danger: true,
                    action: () => update({ strategies: c.strategies.filter((x) => x !== s) }),
                  })
                }
              >
                Delete
              </button>
            </div>
          </article>
        )
      })}
    </Sheet>
  )
}
function Write({ entry }: { entry?: Strategy }) {
  const { d, c, show, update } = useTools()
  const [s, set] = useState<Strategy>(
    () =>
      entry ?? {
        id: uid(),
        created: Date.now(),
        name: '',
        category: 'General',
        link: null,
        when: '',
        notes: '',
        description: '',
        tool: 'Momentum',
        pinned: false,
        archived: false,
        reflections: [],
      },
  )
  const links = activities(d)
  d.projects.forEach((p) => links.set(p.id, 'Project · ' + p.title))
  if (s.link && !links.has(s.link)) links.set(s.link, 'Past activity')
  return (
    <Sheet title={entry ? 'Edit strategy' : 'New strategy'} back={() => show(<Book />)}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          update({
            strategies: entry
              ? c.strategies.map((x) => (x.id === s.id ? s : x))
              : [s, ...c.strategies],
          })
          show(<Book />)
        }}
      >
        {(['name', 'category', 'description', 'when', 'notes'] as const).map((k, i) => (
          <label key={k}>
            {
              ['Strategy name', 'Category', 'Description', 'When could it help?', 'Personal notes'][
                i
              ]
            }
            {i < 2 ? (
              <input
                maxLength={160}
                required
                pattern=".*\S.*"
                value={s[k]}
                onChange={(e) => set({ ...s, [k]: e.target.value })}
              />
            ) : (
              <textarea
                maxLength={k === 'when' ? 1000 : 3000}
                value={s[k]}
                onChange={(e) => set({ ...s, [k]: e.target.value })}
              />
            )}
          </label>
        ))}
        <label>
          Associated activity or project
          <select
            value={s.link ?? ''}
            onChange={(e) => set({ ...s, link: e.target.value || null })}
          >
            <option value="">None</option>
            {[...links].map(([id, title]) => (
              <option value={id} key={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tool to try
          <select
            value={s.tool}
            onChange={(e) => set({ ...s, tool: e.target.value as Strategy['tool'] })}
          >
            {['Momentum', 'Steps', 'Focus environment', 'Journal'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <Toggle value={s.pinned} change={(pinned) => set({ ...s, pinned })}>
          Pin strategy
        </Toggle>
        <button className="primary">Save strategy</button>
      </form>
    </Sheet>
  )
}
function Try({ entry: s }: { entry: Strategy }) {
  const { c, d, now, update, show, go } = useTools()
  const [r, set] = useState<Strategy['reflections'][number]>({
    at: now,
    tried: false,
    help: 'Unsure',
    again: false,
    text: '',
  })
  const p = d.projects.find((p) => p.id === s.link)
  const item = onDay(d, dayOf(new Date(now))).find(
    (i) => openItem(i) && (p ? belongs(p, i.group) : i.group === s.link),
  )
  return (
    <Sheet title={s.name} back={() => show(<Book />)}>
      <p>{s.description}</p>
      <small>
        Open your tool first, then return here to reflect. Unsaved reflections stay only while this
        form is open.
      </small>
      <button
        className="primary"
        onClick={() => {
          switch (s.tool) {
            case 'Momentum':
              show(<Momentum item={item} />)
              break
            case 'Steps':
              if (item) show(<Details item={item} />)
              else go('Planner')
              break
            case 'Journal':
              show(<Note group={s.link ?? undefined} />)
              break
            case 'Focus environment':
              go('Focus')
          }
        }}
      >
        Open {s.tool === 'Steps' && !item ? 'Planner to choose a task' : s.tool}
      </button>
      <h3>Reflect when you’re ready</h3>
      <Toggle value={r.tried} change={(tried) => set({ ...r, tried })}>
        I tried this strategy
      </Toggle>
      <label>
        Did it feel helpful?
        <select
          value={r.help}
          onChange={(e) => set({ ...r, help: e.target.value as typeof r.help })}
        >
          <option>Unsure</option>
          <option>Yes</option>
          <option>No</option>
        </select>
      </label>
      <label>
        Reflection
        <textarea
          maxLength={2000}
          value={r.text}
          onChange={(e) => set({ ...r, text: e.target.value })}
        />
      </label>
      <Toggle value={r.again} change={(again) => set({ ...r, again })}>
        I’d try it again
      </Toggle>
      <button
        className="primary"
        onClick={() => {
          update({
            strategies: c.strategies.map((x) =>
              x.id === s.id
                ? { ...x, reflections: [{ ...r, at: Date.now() }, ...x.reflections] }
                : x,
            ),
          })
          show(<Book />)
        }}
      >
        Save reflection
      </button>
    </Sheet>
  )
}
export function Simplify() {
  const { d, save, close, confirm, show } = useTools()
  const [at, refresh] = useState(Date.now)
  const [keep, set] = useState(
    () =>
      new Set(
        onDay(d, dayOf())
          .filter((i) => i.task.priority === 'High' || ['break', 'rest'].includes(i.task.category))
          .map((i) => i.key),
      ),
  )
  const [short, shorten] = useState(new Set<string>())
  const plan = simplify(d, at, keep, short)
  const [warning, warn] = useState('')
  function apply() {
    const fresh = simplify(d, Date.now(), keep, short)
    if (fresh.day !== plan.day || JSON.stringify(fresh.changes) !== JSON.stringify(plan.changes)) {
      refresh(Date.now())
      warn('Time moved on. Please review the updated times.')
      return
    }
    const patch = applyPlan(d, plan.changes, plan.day)
    save(patch)
    show(<Undo before={d} patch={patch} />)
  }
  return (
    <Sheet title={labels.simplify} wide>
      <p className="script">Let’s make room for what matters</p>
      <StageLink tool="whatif" />
      <p>
        Choose what’s essential. High priority activities, breaks and rest start selected. Leave at
        least {plan.gap} minutes between newly placed tasks. Fixed and active commitments stay as
        they are.
      </p>
      <small>
        Tomorrow means untimed, with reminders off. Anything that won’t fit stays on today’s anytime
        list without a reminder.
      </small>
      {plan.rows.map((i, n) => {
        const next = plan.proposed[n],
          locked = !plan.flexible.includes(i)
        return (
          <article className="compassCard" key={i.key}>
            <h3>
              {i.task.title} · {i.task.minutes} min
            </h3>
            <small>
              {i.task.priority} priority ·{' '}
              {d.categories.find((c) => c.id === i.task.category)?.name}
            </small>
            <div className="grid2">
              <span>Original · {i.task.time ? clock(i.task.time) : 'Anytime'}</span>
              <strong>
                Proposed ·{' '}
                {locked
                  ? 'Unchanged'
                  : next.status === 'Postponed'
                    ? 'Tomorrow'
                    : next.task.time
                      ? clock(next.task.time)
                      : 'Anytime today'}
              </strong>
            </div>
            {!locked &&
              keep.has(i.key) &&
              !d.life.disabled.includes('routines') &&
              d.life.routines.some((r) => r.id === i.group && r.short) && (
                <Toggle
                  value={short.has(i.key)}
                  change={() => shorten(new Set(flip([...short], i.key)))}
                >
                  Use short routine · {next.task.minutes} min
                </Toggle>
              )}
            {locked ? (
              <small>{i.task.fixed ? 'Fixed commitment' : 'Active focus'}</small>
            ) : (
              <Toggle value={keep.has(i.key)} change={() => set(new Set(flip([...keep], i.key)))}>
                Keep today
              </Toggle>
            )}
          </article>
        )
      })}
      {!plan.flexible.length && <p>No flexible activities to move.</p>}
      {warning && <p role="alert">{warning}</p>}
      <div className="actions">
        <button className="outline" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={!plan.flexible.length}
          onClick={() =>
            confirm({
              title: 'Apply this lighter day?',
              message:
                plan.changes.filter((i) => i.status === 'Postponed').length +
                ' to tomorrow. Only today’s flexible occurrences change. Existing overlaps between protected commitments remain.',
              accept: 'Apply changes',
              action: apply,
            })
          }
        >
          Review changes
        </button>
      </div>
    </Sheet>
  )
}
function Undo({ before, patch }: { before: Data; patch: ReturnType<typeof applyPlan> }) {
  const { d, save, close } = useTools()
  return (
    <Sheet title="Your lighter day">
      <p>There’s room to change your mind. Undo is available until you close this window.</p>
      <button
        className="outline"
        disabled={patch.series !== d.series || patch.changes !== d.changes}
        onClick={() => {
          save({ series: before.series, changes: before.changes })
          close()
        }}
      >
        Undo changes
      </button>
      <button className="primary" onClick={close}>
        Done
      </button>
    </Sheet>
  )
}
