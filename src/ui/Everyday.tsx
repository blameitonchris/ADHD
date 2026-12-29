import {visible} from '../core/nourish'
import {NourishLink} from './Nourish'
import { TalkButton } from './Talk'
import { GlanceButton } from './Glance'
import { StageLink } from './Proactive'
import { JourneyLink, WinPrompt } from './Journey'
import { LifeLink } from './Life'
import { Tools, BridgeLink } from './Intelligence'
import { useState } from 'react'
import { Compass, NotebookPen, Timer, Inbox, Sunrise, ChevronDown } from 'lucide-react'
import { blank, uid, type Item, type Timer as Clock } from '../core/model'
import { dayOf, dateLabel, clock, duration, spent, shift } from '../core/time'
import { budget, rescue, week, nextFixed } from '../core/everyday'
import { agenda, openItem, putItem } from '../core/schedule'
import { begin, planned, resume, finish, elapsed, extend } from '../core/timer'
import { Sheet, useApp, activeItem } from './context'
import { Summary, Toggle } from './common'
import { Quick, MoreTime } from './Focus'
import { Editor, Details } from './Tasks'
import { Reset } from './Reset'
import { Note, MediaList } from './Journal'
import { ProjectForm } from './Projects'

export function Actions() {
  const { show,d } = useApp()
  return (
    <Sheet title="Quick actions">
      <div className="sevenFields">
        <TalkButton />
        <GlanceButton />
      </div>
      <NourishLink/><LifeLink />
      <JourneyLink />
      <Tools />
      <StageLink tool="stuck" />
      <StageLink tool="whatif" label="What if I…?" />
      <StageLink tool="ready" />
      {visible(d,'rescue')&&<button data-guide="rescue" className="primary" onClick={() => show(<Rescue />)}>
        <Compass />
        Focus Rescue
      </button>}
      {visible(d,'dump')&&<><button className="outline" onClick={() => show(<Note capture />)}>
        <NotebookPen />
        Brain Dump
      </button>
      <button className="outline" onClick={() => show(<Thoughts />)}>
        <Inbox />
        Thought inbox
      </button></>}
      {visible(d,'momentum')&&<button data-guide="momentum" className="outline" onClick={() => show(<Momentum />)}>
        <Timer />
        Just Two Minutes
      </button>}
    </Sheet>
  )
}
export function Rescue() {
  const { d, now, show, go, save, start } = useApp()
  const { item, last, note } = rescue(d)
  const { fixed, limit } = nextFixed(d, now)
  return (
    <Sheet title="Focus Rescue">
      <BridgeLink group={last?.group ?? item?.group} />
      <p className="script">Find your next step</p>
      {last ? (
        <>
          <h3>{last.title}</h3>
          <small>
            {'outcome' in last
              ? last.outcome === 'Stopped'
                ? 'Interrupted'
                : last.outcome
              : last.running === null
                ? 'Paused'
                : 'In progress'}
          </small>
        </>
      ) : (
        <p>No recent sessions yet. Start wherever feels right.</p>
      )}
      {item?.task.steps
        .filter((s) => !s.done)
        .map((s) => (
          <button
            key={s.id}
            className="outline"
            onClick={() => show(<Quick item={item} step={s.id} minutes={s.minutes ?? 2} />)}
            disabled={!openItem(item) || !!d.timer}
          >
            {s.title} · unfinished
          </button>
        ))}
      {note ? (
        <details open>
          <summary>Last saved note</summary>
          <p className="prose">{note.text}</p>
          <MediaList list={note.media} />
        </details>
      ) : (
        item?.task.notes && <p>{item.task.notes}</p>
      )}
      <small>
        {fixed
          ? fixed.task.title +
            ' · ' +
            dateLabel(fixed.task.day) +
            ' · ' +
            clock(fixed.task.time!) +
            ' · ' +
            duration(limit) +
            ' available'
          : 'No upcoming fixed appointments.'}
      </small>
      {last && (
        <button
          className="primary"
          onClick={() => {
            if (d.timer) {
              save({ timer: resume(d.timer, Date.now()) })
              go('Focus')
            } else if (item && openItem(item))
              start(begin(item.task.title, planned(d, item), Date.now(), item))
            else if (item) show(<Editor followUp={item} />)
            else
              start({
                ...begin(last.title, last.plan || 120000, Date.now()),
                group: last.group,
                category: last.category,
              })
          }}
        >
          {item && !openItem(item) ? 'Plan another session' : 'Resume my last activity'}
        </button>
      )}
      <button
        className="outline"
        onClick={() => show(<Momentum item={item && openItem(item) ? item : undefined} />)}
      >
        Start a small step
      </button>
      <button className="outline" onClick={() => go('Planner')}>
        Choose another activity
      </button>
      <button className="outline" onClick={() => show(<Reset />)}>
        Reset my day
      </button>
      <button className="link" onClick={() => show(<Quick minutes={5} />)}>
        Take a break
      </button>
    </Sheet>
  )
}
export function Momentum({ item }: { item?: Item }) {
  const { d, now, start, save, go } = useApp()
  const list = agenda(d, now).open
  if (item && !list.some((i) => i.key === item.key)) list.push(item)
  const [key, set] = useState(item?.key ?? ''),
    [text, write] = useState(''),
    [minutes, time] = useState(2)
  const parent = list.find((i) => i.key === key)
  return (
    <Sheet title="Just Two Minutes">
      <p>Pick a task or name one tiny step. Stopping there is enough.</p>
      {d.timer ? (
        <button className="primary" onClick={() => go('Focus')}>
          Review active timer first
        </button>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const title = text.trim() || parent?.task.title
            if (!title) return
            const step = parent ? { id: uid(), title, done: false, minutes } : undefined
            const timer = {
              ...begin(title, minutes * 60000, Date.now(), parent, step?.id),
              momentum: true,
            }
            if (parent && step) {
              save({
                changes: putItem(d, {
                  ...parent,
                  task: { ...parent.task, steps: [...parent.task.steps, step] },
                }),
                timer,
              })
              go('Focus')
            } else start(timer)
          }}
        >
          <label>
            Today's activity
            <select value={key} onChange={(e) => set(e.target.value)}>
              <option value="">Standalone step</option>
              {list.map((i) => (
                <option key={i.key} value={i.key} disabled={i.task.steps.length >= 200}>
                  {i.task.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tiny step
            <input
              value={text}
              maxLength={160}
              onChange={(e) => write(e.target.value)}
              placeholder={parent ? 'Start ' + parent.task.title : 'Open a textbook'}
            />
          </label>
          <label>
            Minutes
            <input
              required
              type="number"
              min={1}
              max={1440}
              value={minutes || ''}
              onChange={(e) => time(+e.target.value)}
            />
          </label>
          <button className="primary" disabled={!text.trim() && !parent}>
            Start small
          </button>
        </form>
      )}
    </Sheet>
  )
}
export function MomentumEnd({ timer }: { timer: Clock }) {
  const { d, save, show, go } = useApp()
  function end(done: boolean) {
    const now = Date.now()
    save(
      finish(d, activeItem(d), timer, done ? 'Completed' : 'Stopped', elapsed(timer, now), '', now),
    )
    go('Today')
  }
  return (
    <Sheet title="A small step counts">
      <p>
        {timer.title} · {spent(elapsed(timer, Date.now()))} elapsed
      </p>
      <button className="primary" onClick={() => end(false)}>
        Stop here
      </button>
      <button className="outline" onClick={() => end(true)}>
        Complete small step
      </button>
      <button
        className="outline"
        onClick={() => {
          save({ timer: extend(timer, 5, Date.now()) })
          go('Focus')
        }}
      >
        Continue for five minutes
      </button>
      <button className="link" onClick={() => show(<MoreTime timer={timer} />)}>
        Custom duration
      </button>
    </Sheet>
  )
}
export function Thoughts() {
  const { d, save, show, confirm } = useApp()
  const [tab, set] = useState('Inbox')
  const rows = d.thoughts.filter((n) => n.state === tab)
  return (
    <Sheet title="Brain Dump">
      <TalkButton />
      <button className="primary" onClick={() => show(<Note capture />)}>
        Capture thought
      </button>
      <select aria-label="Thought folder" value={tab} onChange={(e) => set(e.target.value)}>
        {['Inbox', 'Processed', 'Archived'].map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      {!rows.length && <p>Nothing here yet. Capture a thought whenever it comes.</p>}
      {rows.map((n) => {
        const lines = n.text
          .split(/\n+/)
          .map((x) => x.trim())
          .filter(Boolean)
        const draft = {
          ...blank(dayOf()),
          title: n.text.trim().slice(0, 160) || 'Voice thought',
          notes: n.text,
        }
        return (
          <article className="journalRow stack compact" key={n.id}>
            <small>{new Date(n.at).toLocaleString()}</small>
            <p className="prose">{n.text}</p>
            <MediaList list={n.media} />
            <div className="chips">
              <button className="outline" onClick={() => show(<Note capture entry={n} />)}>
                Edit
              </button>
              {lines.length > 1 && (
                <button
                  className="outline"
                  onClick={() =>
                    save({
                      thoughts: [
                        ...lines.map((text) => ({ ...n, id: uid(), text, media: [] })),
                        ...d.thoughts.map((x) =>
                          x === n ? { ...x, state: 'Archived' as const } : x,
                        ),
                      ],
                    })
                  }
                >
                  Split lines & archive original
                </button>
              )}
              <button
                className="link red"
                onClick={() =>
                  confirm({
                    title: 'Delete thought?',
                    message: 'This removes the original and its attachments.',
                    accept: 'Delete',
                    danger: true,
                    action: () => save({ thoughts: d.thoughts.filter((x) => x !== n) }),
                  })
                }
              >
                Delete
              </button>
            </div>
            <details>
              <summary>Convert a copy</summary>
              <small>
                Save the new item, then mark this thought processed when ready. Recordings stay here
                and copy into journal notes.
              </small>
              <div className="chips">
                <button className="outline" onClick={() => show(<Editor draft={draft} />)}>
                  Task
                </button>
                <button
                  className="outline"
                  onClick={() => show(<Editor draft={{ ...draft, time: '09:00', reminder: 0 }} />)}
                >
                  Reminder
                </button>
                <button
                  className="outline"
                  onClick={() => show(<Note seed={n.text} attachments={n.media} />)}
                >
                  Journal note
                </button>
                <button className="outline" onClick={() => show(<ProjectForm seed={n.text} />)}>
                  Project
                </button>
              </div>
            </details>
            <label>
              Move to
              <select
                value={n.state}
                onChange={(e) =>
                  save({
                    thoughts: d.thoughts.map((x) =>
                      x === n ? { ...x, state: e.target.value as typeof n.state } : x,
                    ),
                  })
                }
              >
                {['Inbox', 'Processed', 'Archived'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </article>
        )
      })}
    </Sheet>
  )
}
export function Budget({ day }: { day: string }) {
  const { d, prefs, show } = useApp()
  const b = budget(d, day)
  const colors = { Fixed: '#9385cc', Breaks: '#edae45', Flexible: '#378e88', Free: 'var(--free)' }
  const groups = (Object.keys(colors) as Array<keyof typeof colors>).map((name) => ({
    name,
    minutes: b.totals[name],
    color: colors[name],
    items: b.timed.filter((x) => b.kind(x) === name),
  }))
  let end = 0
  const segments = groups.map(({ minutes, color }) => {
    const start = end
    end += minutes
    return color + ' ' + (100 * start) / b.capacity + '% ' + (100 * end) / b.capacity + '%'
  })
  return (
    <Sheet title="Time budget" wide>
      <StageLink tool="whatif" />
      <small>
        {dateLabel(day)} · {duration(b.capacity)} awake
      </small>
      <div className="grid2 budgetHours">
        <label>
          Wake
          <input
            type="time"
            value={d.prefs.wake ?? '07:00'}
            onChange={(e) => e.target.value && prefs({ wake: e.target.value })}
          />
        </label>
        <label>
          Sleep
          <input
            type="time"
            value={d.prefs.sleep ?? '23:00'}
            onChange={(e) => e.target.value && prefs({ sleep: e.target.value })}
          />
        </label>
      </div>
      <div className="budgetOverview">
        <div
          className="budgetWheel"
          style={{ background: 'conic-gradient(' + segments.join(',') + ')' }}
        >
          <div aria-live="polite">
            <Sunrise aria-hidden size={26} />
            <strong>{duration(b.totals.Free)}</strong>
            <span>Free time</span>
          </div>
        </div>
        <div className="budgetLegend">
          {groups.map(({ name, minutes, color, items }) => (
            <details key={name}>
              <summary>
                <i style={{ background: color }} />
                {name}
                <b>{duration(minutes)}</b>
                <ChevronDown aria-hidden size={16} />
              </summary>
              {name === 'Free' ? (
                <p>
                  {minutes
                    ? 'Leave room to breathe. This time is yours.'
                    : 'Your waking hours are fully scheduled.'}
                </p>
              ) : items.length ? (
                items.map((x) => x.source==='calendar'?<p key={x.key}>Apple Calendar · {x.task.time} · {duration(x.task.minutes)}</p>:(
                  <button className="row" key={x.key} onClick={() => show(<Details item={x} />)}>
                    <Summary item={x} />
                  </button>
                ))
              ) : (
                <p>No activities in this category during waking hours.</p>
              )}
            </details>
          ))}
        </div>
      </div>
      <small>
        Overlaps count once. Fixed time comes first, then breaks and rest, then other flexible time.
        Activity details show full durations.
      </small>
      <h3>
        {duration(b.capacity - b.totals.Free)} scheduled · {spent(b.actual)} logged
      </h3>
      <small>
        Logged time includes sessions ending on this calendar day. Anytime activities don’t reserve
        a slot.
      </small>
      {b.anytime.map((i) => (
        <button key={i.key} onClick={() => show(<Details item={i} />)}>
          <Summary item={i} />
        </button>
      ))}
      {(b.overlap > 0 || b.demand > b.capacity) && (
        <>
          <p>
            {b.demand > b.capacity ? 'Your plans may need more room. ' : ''}
            {b.overlap > 0 &&
              duration(b.overlap) +
                ' overlap · ' +
                b.timed
                  .filter((i) => b.conflicts.has(i.key))
                  .map((i) => i.task.title)
                  .join(', ')}
          </p>
          {day === dayOf() && (
            <button className="primary" onClick={() => show(<Reset />)}>
              Reset my day
            </button>
          )}
        </>
      )}
    </Sheet>
  )
}
export function EverydaySettings() {
  const {
    d: { prefs: p },
    prefs,
  } = useApp()
  return (
    <section className="card stack">
      <h2>Everyday support</h2>
      <Toggle value={p.coach !== false} change={(coach) => prefs({ coach })}>
        Time estimation coach
      </Toggle>
      <Toggle value={!!p.ritual} change={(ritual) => prefs({ ritual })}>
        Transition rituals
      </Toggle>
      {p.ritual && (
        <>
          <label>
            Steps, one per line
            <textarea
              maxLength={1000}
              value={p.routine ?? routine}
              onChange={(e) => prefs({ routine: e.target.value })}
            />
          </label>
          <label>
            Optional break minutes (0 to omit)
            <input
              type="number"
              min={0}
              max={120}
              defaultValue={p.pauseMinutes ?? 3}
              onChange={(e) => e.target.validity.valid && prefs({ pauseMinutes: +e.target.value })}
            />
          </label>
        </>
      )}
    </section>
  )
}
const routine = 'Put away materials\nTake a few quiet breaths\nReview what’s next'
export function Ritual() {
  const { d, now, show, close, go, start } = useApp()
  const minutes = d.prefs.pauseMinutes ?? 3
  const next = agenda(d, now).current
  return (
    <Sheet title="A little space between">
      <p>Your progress is saved. Take only the steps you want.</p>
      {(d.prefs.routine ?? routine)
        .split('\n')
        .filter((s) => s.trim())
        .map((s, i) => (
          <label className="row" key={i}>
            <input type="checkbox" />
            {s}
          </label>
        ))}
      {minutes > 0 && (
        <button
          className="outline"
          onClick={() =>
            start({ ...begin('Transition break', minutes * 60000, Date.now()), category: 'break' })
          }
        >
          Start {minutes} min break
        </button>
      )}
      {next && (
        <button onClick={() => show(<Details item={next} />)}>
          <Summary item={next} />
        </button>
      )}
      <button className="outline" onClick={() => go('Planner')}>
        Review planner
      </button>
      <button className="link" onClick={close}>
        Skip ritual
      </button>
    </Sheet>
  )
}
export function Reflection({ end }: { end: string }) {
  const { d, show } = useApp()
  const s = week(d, end)
  const prompts = [
    'What went well?',
    'What felt difficult?',
    'What would I like more time for?',
    'What would I change next week?',
  ]
  const [answers, write] = useState(prompts.map(() => ''))
  const title = 'Weekly reflection · ' + s.dates[0] + ' – ' + end
  return (
    <Sheet title="Weekly reflection" wide>
      <WinPrompt reflection />
      <div className="actions">
        <LifeLink tool="compass" />
        <LifeLink tool="lab" />
        <JourneyLink />
      </div>
      <small>{title}</small>
      <h3>
        {duration(s.planned)} planned · {spent(s.actual)} logged
      </h3>
      <details>
        <summary>{s.completed} completed activities</summary>
        {s.completedItems.map((i) => (
          <p key={i.key}>{i.task.title}</p>
        ))}
      </details>
      <p>Rest, breaks & creative time · {spent(s.rest)}</p>
      {s.projects.map((p) => (
        <p key={p.id}>
          {p.title} · {spent(p.ms)}
        </p>
      ))}
      {s.milestones.map((m, i) => (
        <p key={i}>{m}</p>
      ))}
      {s.postponed.map((p, i) => (
        <p key={i}>
          {p.title} · postponed {p.count} times
        </p>
      ))}
      <small>Answer any question, or continue to record a voice memo.</small>
      {prompts.map((q, i) => (
        <label key={q}>
          {q}
          <textarea
            maxLength={4000}
            value={answers[i]}
            onChange={(e) => write(answers.map((a, j) => (i === j ? e.target.value : a)))}
          />
        </label>
      ))}
      <button
        className="primary"
        onClick={() =>
          show(
            <Note
              title={title}
              seed={answers
                .map((a, i) => (a.trim() ? prompts[i] + '\n' + a : ''))
                .filter(Boolean)
                .join('\n\n')}
            />,
          )
        }
      >
        Continue to journal
      </button>
      <details>
        <summary>Ideas for the following week</summary>
        <small>
          Save your reflection first. Nothing is scheduled until you select Add to plan.
        </small>
        <button
          className="outline"
          onClick={() =>
            show(
              <Editor
                draft={{
                  ...blank(shift(end, 1)),
                  title: 'Time for myself',
                  category: 'break',
                  minutes: 15,
                }}
              />,
            )
          }
        >
          Plan a 15 min break
        </button>
        {s.postponed.map((p, i) => (
          <button
            key={i}
            className="link"
            onClick={() =>
              show(<Editor draft={{ ...blank(shift(end, 1)), title: p.title, minutes: 10 }} />)
            }
          >
            Try ten minutes of {p.title}
          </button>
        ))}
      </details>
    </Sheet>
  )
}
