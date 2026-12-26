import {Pins} from './Favorites'
import { BackupNudge } from './Proactive'
import { Discovery } from './Discover'
import { Tools } from './Intelligence'
import { Actions } from './Everyday'
import { useState } from 'react'
import {
  CalendarDays,
  Check,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  Timer,
  Sun,
  MoonStar,
  Sunset,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Zap,
  LockKeyhole,
  ArrowRight,
  Play,
  Compass,
} from 'lucide-react'
import { type Item, levels } from '../core/model'
import { agenda, starts, openItem, suggest } from '../core/schedule'
import { clock, dateLabel, duration } from '../core/time'
import { Sheet, useApp } from './context'
import { Add, Badge, Summary } from './common'
import { CheckIn, Hero, Quick } from './Focus'
import { Details, Editor } from './Tasks'
import { Reset } from './Reset'
import { Welcome } from './Settings'

export function Timeline({
  rows,
  day,
  home = false,
}: {
  rows: Item[]
  day: string
  home?: boolean
}) {
  const { show, d, now, go } = useApp()
  const { live } = agenda(d, now)
  const done = rows.filter((i) => i.status === 'Completed').length
  const open = rows.filter(openItem).length
  const timed = rows.filter((i) => i.task.time)
  const anytime = rows.filter((i) => !i.task.time)
  const samples = rows.some((i) => i.task.sample)
  function row(i: Item) {
    const active = d.timer?.key === i.key
    const current = active || (!d.timer && live[0]?.key === i.key)
    const t = i.task,
      completed = i.status === 'Completed'
    return (
      <div
        key={i.key}
        className={'timelineRow' + (current ? ' current' : '') + (completed ? ' done' : '')}
      >
        <button className="rowInfo" onClick={() => show(<Details item={i} />)}>
          <span className="rowTime">{t.time ? clock(t.time) : 'Anytime'}</span>
          <Badge id={t.category} />
          <span className="grow">
            <strong>{t.title}</strong>
            <small>
              {t.fixed && <LockKeyhole size={12} aria-label="Fixed" />} {duration(t.minutes)}
              {!completed && i.status !== 'Planned' ? ' · ' + i.status : ''}
              {t.priority === 'High' ? ' · High' : ''}
              {t.steps.length
                ? ' · ' + t.steps.filter((s) => s.done).length + '/' + t.steps.length + ' steps'
                : ''}
            </small>
          </span>
          {current && <span className="now">{active ? 'Focus' : 'Now'}</span>}
        </button>
        <button
          aria-label={
            (completed
              ? 'Completed · '
              : active
                ? 'Finish '
                : openItem(i)
                  ? 'Check in · '
                  : i.status + ' · ') + t.title
          }
          className="statusBtn"
          onClick={() =>
            show(
              openItem(i) ? (
                <CheckIn item={i} timer={active ? d.timer! : undefined} />
              ) : (
                <Details item={i} />
              ),
            )
          }
        >
          <span>
            {completed ? (
              <Check size={15} strokeWidth={3} />
            ) : i.status !== 'Planned' ? (
              i.status === 'Partial' ? (
                '½'
              ) : (
                '–'
              )
            ) : null}
          </span>
        </button>
      </div>
    )
  }
  return (
    <section className="card timeline">
      <div className="between">
        <h2 data-guide="timeline">
          {home
            ? 'Today’s timeline'
            : dateLabel(day, { weekday: 'long', month: 'short', day: 'numeric' })}
        </h2>
        {samples ? (
          <button className="sample" onClick={() => show(<Welcome />)}>
            Sample day <ChevronDown />
          </button>
        ) : (
          <CalendarDays />
        )}
      </div>
      {rows.length > 0 ? (
        <>
          <div className="between progressText">
            <span>
              <b>
                {done} of {rows.length}
              </b>{' '}
              completed
            </span>
            <span>{open} remaining</span>
          </div>
          <div className="meter">
            <i style={{ width: (done / rows.length) * 100 + '%' }} />
          </div>
          <div className="timelineList">
            {timed.map(row)}
            {anytime.length > 0 && (
              <>
                <h3 className="eyebrow">Anytime</h3>
                {anytime.map(row)}
              </>
            )}
          </div>
        </>
      ) : (
        <div className="empty">
          <Compass />
          <h3>A day to shape</h3>
          <p>Start with one small thing. You can change it anytime.</p>
          <Add text="Plan this day" action={() => show(<Editor day={day} />)} />
        </div>
      )}
      {home && (
        <button className="timelineFoot" onClick={() => go('Planner')}>
          View planner <ArrowRight />
        </button>
      )}
    </section>
  )
}
import { guidance, windowBeforeFixed } from '../core/schedule'
function EnergySheet() {
  const { d, now, show } = useApp()
  const { open } = agenda(d, now)
  const { fixed, limit } = windowBeforeFixed(d, now)
  const [time, set] = useState(fixed ? Math.max(0, Math.floor((starts(fixed) - now) / 60000)) : 60)
  if (!d.energy) return null
  const fits = suggest(
    open.filter((i) => i.key !== d.timer?.key),
    d.energy.level,
    Math.min(time, limit),
  )
  return (
    <Sheet title={d.energy.level + ' energy'}>
      <p>
        Flexible activities that fit your time and energy or need less. Nothing gets moved
        automatically. Higher priorities come first, then{' '}
        {d.energy.level === 'High' ? 'more demanding projects' : 'shorter activities'}. Open a
        suggestion to start or close to ignore it.
      </p>
      {fixed && (
        <small>
          {starts(fixed) <= now ? 'Fixed activity underway since' : 'Next fixed activity at'}{' '}
          {clock(fixed.task.time!)} · {fixed.task.title} · {limit} min available
        </small>
      )}
      <label>
        Minutes available
        <input
          type="number"
          min={1}
          max={limit}
          value={time || ''}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      {fits.map((i) => (
        <button className="between" key={i.key} onClick={() => show(<Details item={i} />)}>
          <div className="grow">
            <Summary item={i} />
            <small>
              {i.task.priority} priority · {i.task.energy ?? 'Any'} energy
            </small>
          </div>
          <ChevronRight />
        </button>
      ))}
      {!fits.length && <p>No matches right now. A little rest counts, too.</p>}
      <button
        disabled={Math.min(limit, time) < 5}
        className="outline"
        onClick={() => show(<Quick minutes={5} />)}
      >
        Take five minutes
      </button>
    </Sheet>
  )
}
export function Shortcuts() {
  const { d, show, save, now } = useApp()
  const { today } = agenda(d, now)
  return (
    <div className="shortcuts">
      <section className="card">
        <div className="row">
          <Timer />
          <h3>Quick focus</h3>
          <button className="icon" aria-label="Custom focus timer" onClick={() => show(<Quick />)}>
            <ChevronRight />
          </button>
        </div>
        <div className="miniOpts">
          {[5, 15, 25].map((n) => (
            <button key={n} onClick={() => show(<Quick minutes={n} />)}>
              <Play size={14} />
              {n} min
            </button>
          ))}
        </div>
      </section>
      <section className="card">
        <div className="row">
          <Zap />
          <h3>Energy check-in</h3>
        </div>
        <div data-guide="energy" className="miniOpts">
          {levels.map((level, i) => {
            const Icon = [BatteryLow, BatteryMedium, BatteryFull][i]
            return (
              <button
                key={level}
                aria-pressed={d.energy?.day === today && d.energy.level === level}
                onClick={() => {
                  save({ energy: { day: today, level } })
                  show(<EnergySheet />)
                }}
              >
                <Icon size={17} />
                {level}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
export function Today() {
  const { d, now, show } = useApp()
  const { today, rows } = agenda(d, now)
  const h = new Date(now).getHours()
  const dawn = h < 12,
    night = h >= 20 || h < 5
  const Icon = night ? MoonStar : h >= 17 ? Sunset : Sun
  return (
    <>
      <div className="welcome between">
        <div>
          <div className="date">
            <CalendarDays />
            {dateLabel(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
          <h1>
            Good {dawn ? 'morning' : h < 17 ? 'afternoon' : 'evening'},{' '}
            {d.prefs.name.trim() || 'friend'} <Icon />
          </h1>
          {d.prefs.motivation && <p>{guidance(d, now)}</p>}
        </div>
        <div className="actions">
          <Tools only="decide" />
          <button
            data-guide="quick"
            className="outline quickActions"
            onClick={() => show(<Actions />)}
          >
            <Compass />
            Quick actions
          </button>
          <button data-guide="reset" className="outline" onClick={() => show(<Reset />)}>
            <RotateCcw />
            Reset my day
          </button>
          <Add action={() => show(<Editor />)} />
        </div>
      </div>
      <BackupNudge />
      <Pins/>
      <div className="dashboard">
        <div className="feature">
          <Hero
            empty={
              <>
                <div className="eyebrow live">
                  <i />A fresh page
                </div>
                <h2>{rows.length ? 'Time to breathe' : 'Let’s shape your day'}</h2>
                <p>
                  {rows.length
                    ? 'You have room for yourself.'
                    : 'Make space for something that matters to you.'}
                </p>
                <button
                  className="gold"
                  onClick={() => show(rows.length || d.prefs.setup ? <Editor /> : <Welcome />)}
                >
                  {rows.length || d.prefs.setup ? 'Add a task' : 'Get started'}
                  <ArrowRight />
                </button>
              </>
            }
          />
          <Shortcuts />
          {!d.prefs.setup && (
            <button className="setupLink" onClick={() => show(<Welcome />)}>
              <Compass />
              <span>Make this day yours</span> <ChevronRight />
            </button>
          )}
        </div>
        <Timeline rows={rows} day={today} home />
      </div>
      <Discovery intro />
    </>
  )
}
