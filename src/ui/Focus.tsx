import { StageLink } from './Proactive'
import { Guide, RoutineStart } from './Life'
import { uid } from '../core/model'
import { belongs } from '../core/projects'
import { Studio, Presence } from './Companion'
import { Ritual, MomentumEnd } from './Everyday'
import { useEffect, useState } from 'react'
import {
  Check,
  Pause,
  Play,
  Plus,
  Timer as Stopwatch,
  Square,
  Expand,
  Ellipsis,
  Clock3,
  ChevronRight,
  AlarmClock,
  ArrowRight,
} from 'lucide-react'
import { Sheet, activeItem, useApp } from './context'
import { begin, elapsed, extend, finish, pause, planned, remaining, resume } from '../core/timer'
import { agenda, openItem, starts } from '../core/schedule'
import { digital, duration, clock, range, spent } from '../core/time'
import { type Timer, type Item, type Outcome } from '../core/model'
import { Heading, Summary } from './common'
import { Details } from './Tasks'
import { quiet } from '../core/reminders'

export function Quick({
  minutes = 25,
  item,
  step,
}: {
  minutes?: number
  item?: Item
  step?: string
}) {
  const { start, d } = useApp()
  const [name, set] = useState(item?.task.steps.find((s) => s.id === step)?.title ?? '')
  return (
    <Sheet title={step ? 'Focus on this step' : 'Quick focus'}>
      <p>
        Track time for anything, from a quiet break to a creative project. You decide when to stop.
      </p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const ms = Number(new FormData(e.currentTarget).get('minutes')) * 60000
          start(begin(name.trim() || 'Quick focus', ms, Date.now(), item, step))
        }}
      >
        <label>
          Activity
          <input
            maxLength={160}
            value={name}
            onChange={(e) => set(e.target.value)}
            placeholder="Quick focus"
          />
        </label>
        {!step && (
          <div className="chips">
            {['Take a break', 'Study', 'Screen time'].map((n) => (
              <button key={n} type="button" className="outline" onClick={() => set(n)}>
                {n}
              </button>
            ))}
          </div>
        )}
        <label data-guide="focusTime">
          Minutes
          <input type="number" name="minutes" required min={1} max={1440} defaultValue={minutes} />
        </label>
        <small>
          {d.prefs.interval
            ? 'Check-ins every ' + d.prefs.interval + ' min.'
            : 'Set optional interval check-ins in Settings.'}{' '}
          This timer doesn’t monitor or limit other apps.
        </small>
        <button data-guide="beginFocus" className="primary">
          <Play />
          Start focus
        </button>
      </form>
    </Sheet>
  )
}
export function MoreTime({ timer }: { timer: Timer }) {
  const { save, close, d } = useApp()
  function add(n: number) {
    if (d.timer?.id === timer.id) save({ timer: extend(d.timer, n, Date.now()) })
    close()
  }
  return (
    <Sheet title="Need more time?">
      <p>Choose how much time to add. Your session will resume.</p>
      <div className="chips">
        {[5, 10, 15].map((n) => (
          <button key={n} className="outline" onClick={() => add(n)}>
            +{n} min
          </button>
        ))}
      </div>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          add(Number(new FormData(e.currentTarget).get('extra')))
        }}
      >
        <label>
          Custom minutes
          <input type="number" name="extra" min={1} max={1440} required defaultValue={20} />
        </label>
        <button className="primary">Extend session</button>
      </form>
    </Sheet>
  )
}
export function CheckIn({
  item,
  timer,
  initial = 'Completed',
}: {
  item?: Item
  timer?: Timer
  initial?: Outcome
}) {
  const { d, save, close, show, toast, go } = useApp()
  const [outcome, choose] = useState<Outcome>(initial)
  const [at] = useState(Date.now)
  const ms = timer ? elapsed(timer, at) : 0
  const over = timer && ms >= timer.plan
  const [actual, setActual] = useState('')
  const [text, setText] = useState('')
  const outcomes: Outcome[] = ['Completed', 'Partial', 'Postponed', 'Skipped']
  const [nextTime, setNextTime] = useState('')
  const project = d.projects.find((p) => belongs(p, timer?.group ?? item?.group ?? null))
  function submit() {
    const result = finish(
      d,
      item,
      timer ?? null,
      outcome,
      actual === '' ? ms : Math.round(Number(actual) * 60000),
      text,
      at,
    )
    if (project && nextTime.trim())
      result.entries = [
        {
          id: uid(),
          title: project.title,
          group: project.id,
          text: 'Next time — ' + nextTime.trim(),
          at,
          media: [],
        },
        ...(result.entries ?? d.entries),
      ]
    save(result)
    if (timer) go('Today')
    close()
    if (d.prefs.ritual && timer?.title !== 'Transition break') show(<Ritual />)
    toast(
      outcome === 'Completed'
        ? 'Saved. Take a breath.'
        : outcome === 'Postponed' && !timer?.step
          ? 'Moved to tomorrow’s anytime list.'
          : 'Progress saved.',
    )
  }
  return (
    <Sheet title={over ? 'Your planned time is up. How did it go?' : 'How did it go?'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div>
          <strong>{timer?.title ?? item?.task.title}</strong>
          {timer && <small>{spent(ms)} recorded at check-in · Edit below if needed</small>}
        </div>
        {project && !d.companion.disabled.includes('bridge') && (
          <label>
            Next Time · {project.title}
            <textarea
              maxLength={3000}
              value={nextTime}
              onChange={(e) => setNextTime(e.target.value)}
            />
          </label>
        )}
        <div className="grid2" data-guide="results">
          {outcomes.map((o) => (
            <button
              type="button"
              key={o}
              className={o === outcome ? 'primary' : 'outline'}
              aria-pressed={o === outcome}
              onClick={() => choose(o)}
            >
              {
                {
                  Completed: 'Completed',
                  Partial: 'Partially completed',
                  Postponed: 'Postpone',
                  Skipped: 'Skip',
                }[o]
              }
            </button>
          ))}
        </div>
        {outcome === 'Postponed' && !timer?.step && item && (
          <small>
            A flexible copy goes to the next day’s anytime list. This doesn’t change any external
            appointment.
          </small>
        )}
        {timer?.step && <small>Step results go to history. The main task stays open.</small>}
        {timer && (
          <button
            className="outline"
            type="button"
            onClick={() => show(<MoreTime timer={timer} />)}
          >
            <Plus />
            Need more time
          </button>
        )}
        <label>
          Actual minutes (optional)
          <input
            type="number"
            step="any"
            min={0}
            max={525600}
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            placeholder={timer ? String(Math.round(ms / 600) / 100) : 'No time logged'}
          />
        </label>
        <label>
          Reflection (optional)
          <textarea
            maxLength={20000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What did you do? What’s left for next time?"
          />
        </label>
        <button className="primary">
          <Check />
          Save progress
        </button>
      </form>
    </Sheet>
  )
}
export function TimerPrompt() {
  const { d, now, show, modal, tour } = useApp()
  const t = d.timer
  const [seen, mark] = useState('')
  useEffect(() => {
    if ((tour >= 0 && (d.learn?.path === 'quick' || d.learn?.path === 'complete')) || !t || t.guide || modal || t.running === null || quiet(d.prefs, new Date(now))) return
    const id = t.id + '-' + t.plan
    if (remaining(t, now) === 0) {
      if (id !== seen) {
        mark(id)
        show(t.momentum ? <MomentumEnd timer={t} /> : <CheckIn timer={t} item={activeItem(d)} />)
      }
      return
    }
    const n = d.notices.find((n) => n.id.startsWith(t.id + '-interval-'))
    if (
      d.prefs.reminders &&
      n &&
      n.id !== seen &&
      !quiet(d.prefs, new Date(n.at)) &&
      now >= n.at &&
      now - n.at < 5000
    ) {
      mark(n.id)
      show(<IntervalCheck timer={t} text={n.text} />)
    }
  }, [d, t, now, modal, seen, show, tour])
  return null
}
function IntervalCheck({ timer, text }: { timer: Timer; text: string }) {
  const { show, close, d, save, go, confirm } = useApp()
  return (
    <Sheet title="A moment to check in">
      <p>{text}</p>
      <button className="primary" onClick={close}>
        Keep going
      </button>
      <button
        className="outline"
        onClick={() => show(<CheckIn timer={timer} item={activeItem(d)} />)}
      >
        Finish now
      </button>
      <button
        className="outline"
        onClick={() => {
          save({ timer: extend(timer, 5, Date.now()) })
          close()
        }}
      >
        Five more minutes
      </button>
      <button
        className="outline"
        onClick={() => {
          save({ timer: pause(timer, Date.now()) })
          close()
        }}
      >
        Pause
      </button>
      <button
        className="link"
        onClick={() =>
          confirm({
            title: 'Switch tasks?',
            message: 'Save this time and choose another activity in Planner?',
            accept: 'Save and switch',
            action: () => {
              const end = Date.now()
              save(finish(d, activeItem(d), timer, 'Stopped', elapsed(timer, end), '', end))
              go('Planner')
            },
          })
        }
      >
        Switch tasks
      </button>
      <button className="outline" onClick={() => show(<MoreTime timer={timer} />)}>
        Add time
      </button>
    </Sheet>
  )
}
export function Controls({ timer, full }: { timer: Timer; full: boolean }) {
  const { save, show, go, confirm, d, now, toast } = useApp()
  if (timer.guide)
    return (
      <div className="controls">
        <button className="gold" onClick={() => show(<Guide />)}>
          Continue routine
        </button>
      </div>
    )
  const running = timer.running !== null
  function cancel() {
    confirm({
      title: 'Stop this session?',
      message: 'Your time will stay in Journal. The activity will stay open.',
      accept: 'Stop session',
      action: () => {
        const end = Date.now()
        save(finish(d, activeItem(d), timer, 'Stopped', elapsed(timer, end), '', end))
        toast('Session saved to Journal.')
        go('Today')
      },
    })
  }
  return (
    <div className="controls" data-guide="sessionControls">
      {remaining(timer, now) > 0 && (
        <button
          data-guide={running ? "pauseFocus" : "resumeFocus"} className="gold"
          onClick={() =>
            save({ timer: running ? pause(timer, Date.now()) : resume(timer, Date.now()) })
          }
        >
          {running ? <Pause /> : <Play />}
          {running ? 'Pause' : 'Resume'}
        </button>
      )}
      <button
        data-guide="finishFocus" className="glass"
        onClick={() => show(<CheckIn item={activeItem(d)} timer={timer} />)}
      >
        <Check />
        Finish
      </button>
      {full ? (
        <>
          <button data-guide="extendFocus" className="glass" onClick={() => show(<MoreTime timer={timer} />)}>
            <Plus />
            Extend
          </button>
          <button className="glass" onClick={cancel}>
            <Square />
            Stop
          </button>
        </>
      ) : (
        <button className="glass round" aria-label="Open focus" onClick={() => go('Focus')}>
          <Expand />
        </button>
      )}
    </div>
  )
}
export function Hero({ full = false, empty }: { full?: boolean; empty?: React.ReactNode }) {
  const { d, show, now, start, go } = useApp()
  const { current, next, today, live, open } = agenda(d, now)
  const timer = d.timer,
    item = timer ? activeItem(d) : current,
    t = item?.task
  const anytime = open.find((i) => !i.task.time && i.key !== item?.key)
  const ms = timer ? remaining(timer, now) : item ? planned(d, item) : 0
  const active = timer
    ? timer.running === null
      ? 'Paused'
      : ms
        ? 'Focusing'
        : 'Check in'
    : live.length
      ? 'Right now'
      : t?.time && starts(item!) > now
        ? 'Coming up'
        : 'Suggested focus'
  const details = () => item && show(<Details item={item} />)
  return (
    <section className={'hero' + (full ? ' full' : '')}>
      <div
        className={
          'scene' + (full || timer?.companion ? ' roomArt ' + (d.prefs.room ?? 'valley') : '')
        }
      >
        {timer?.companion && <Presence timer={timer} />}
        {timer || item ? (
          <>
            <div className="eyebrow live">
              <i />
              {active}
            </div>
            <h2 data-guide="currentActivity">{timer?.title ?? t?.title}</h2>
            <div className="timing">
              <Clock3 />
              {t?.time ? range(t.time, t.minutes) : 'Anytime'}
              <b /> {duration(timer ? Math.round(timer.plan / 60000) : t!.minutes)}
            </div>
            <div
              className={'digits' + (ms >= 3600000 ? ' long' : '')}
              aria-label={timer ? 'Focus time remaining' : 'Planned focus time'}
              role="timer"
            >
              {digital(ms)}
            </div>
            {timer && (
              <>
                <div className="meter">
                  <i style={{ width: 100 * (1 - ms / timer.plan) + '%' }} />
                </div>
                <div className="timerinfo">
                  {spent(elapsed(timer, now))} elapsed ·{' '}
                  {ms
                    ? spent(timer.plan) + ' planned' + (ms <= 300000 ? ' · Nearly there' : '')
                    : spent(timer.plan) + ' planned · Check in when ready'}
                </div>
              </>
            )}
            {timer ? (
              <Controls timer={timer} full={full} />
            ) : (
              <div className="controls">
                {item && <RoutineStart item={item} />}
                <button
                  className="gold"
                  onClick={() => start(begin(t!.title, ms, Date.now(), item))}
                >
                  <Play fill="currentColor" />
                  {item?.status === 'Partial' ? 'Continue' : 'Start focus'}
                </button>
                <button className="glass" onClick={() => show(<CheckIn item={item} />)}>
                  <Check />
                  Complete
                </button>
                <button className="glass round" aria-label="Activity details" onClick={details}>
                  <Ellipsis />
                </button>
              </div>
            )}
          </>
        ) : (
          empty
        )}
      </div>
      {next ? (
        <button className="next" onClick={() => show(<Details item={next} />)}>
          <span className="nexticon">
            <ArrowRight />
          </span>
          <span className="grow">
            <span className="eyebrow">Up next</span>
            <strong>{next.task.title}</strong>
          </span>
          <span className="when">
            <strong>
              {next.task.day !== today ? 'Tomorrow · ' : ''}
              {clock(next.task.time!)}
            </strong>
            <small>in {duration(Math.ceil((starts(next) - now) / 60000))}</small>
          </span>
          <ChevronRight />
        </button>
      ) : anytime ? (
        <button className="next" onClick={() => show(<Details item={anytime} />)}>
          <span className="nexticon">
            <ArrowRight />
          </span>
          <span className="grow">
            <span className="eyebrow">Anytime</span>
            <strong>{anytime.task.title}</strong>
          </span>
          {duration(anytime.task.minutes)}
          <ChevronRight />
        </button>
      ) : (
        <button className="next" onClick={() => go('Planner')}>
          <span className="nexticon">
            <AlarmClock />
          </span>
          <span className="grow">Nothing else scheduled · Open planner</span>
          <ChevronRight />
        </button>
      )}
    </section>
  )
}
export function Focus() {
  const { d, show, now } = useApp()
  const items = agenda(d, now).rows.filter(openItem)
  const i = activeItem(d)
  return (
    <div className="focusPage">
      <Heading title="Focus" subtitle="One thing at a time.">
        <button data-guide="focus" className="primary" onClick={() => show(<Quick />)}>
          <Stopwatch />
          Quick focus
        </button>
      </Heading>
      <div className="stack">
        <Studio />
        {d.timer?.running === null && <StageLink tool="stuck" subject={i?.key} />}
        <Hero
          full
          empty={
            <>
              <h2>Make a little space.</h2>
              <button className="gold" onClick={() => show(<Quick />)}>
                Start a session
              </button>
            </>
          }
        />
        {i && (
          <button className="card between" onClick={() => show(<Details item={i} />)}>
            <Summary item={i} />
            <ChevronRight />
          </button>
        )}
        {!d.timer && items.length > 0 && (
          <div className="card stack">
            <h2 data-guide="chooseActivity">Choose an activity</h2>
            {items.map((i) => (
              <button key={i.key} className="between" onClick={() => show(<Details item={i} />)}>
                <Summary item={i} />
                <ChevronRight />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
export function ActiveBar() {
  const { page, d, go, now } = useApp()
  if (!d.timer || ['Focus', 'Today', 'At a Glance'].includes(page)) return null
  return (
    <button className="activeBar" onClick={() => go('Focus')}>
      <Stopwatch />
      <span>{d.timer.title}</span> {digital(remaining(d.timer, now))} <ChevronRight />
    </button>
  )
}
