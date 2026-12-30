import {CalendarRows} from './Calendar'
import {iphone} from "../core/device"
import { Eye, Settings2, Pause, Play } from 'lucide-react'
import { agenda, ends, starts, onDay, openItem } from '../core/schedule'
import { nextFixed } from '../core/everyday'
import { dayOf, clock, dateLabel, digital, shift } from '../core/time'
import { remaining, pause, resume } from '../core/timer'
import { type Item } from '../core/model'
import { Toggle } from './common'
import { activeItem, Sheet, useApp } from './context'
import { TalkButton } from './Talk'
import { Editor } from './Tasks'

const base = {
  startup: false,
  compact: false,
  names: false,
  appointments: false,
  notes: false,
  countdown: true,
  next: true,
  actions: true,
}
export function GlanceButton() {
  const { go } = useApp()
  return (
    <button data-guide="glance" className="outline" onClick={() => go('At a Glance')}>
      <Eye />
      At a Glance
    </button>
  )
}
export function GlanceSettings() {
  const { d, prefs, returnToTour, go } = useApp()
  const p = d.prefs.glance ?? base
  return (
    <Sheet title="Always in View">
      <p>
        At a Glance uses your existing plan and timer. Anyone looking at your screen can see the
        details you enable.
      </p>
      {(
        [
          ['startup', 'Open At a Glance on startup'],
          ['compact', 'Compact focus'],
          ['names', 'Show activity names'],
          ['appointments', 'Show appointment names'],
          ['notes', 'Show current activity notes'],
          ['countdown', 'Show countdown'],
          ['next', 'Show next appointment'],
          ['actions', 'Show quick actions'],
        ] as const
      ).map(([key, label]) => (
        <Toggle
          key={key}
          guide={'view-' + key}
          value={p[key]}
          change={(v) => prefs({ glance: { ...p, [key]: v } })}
        >
          {label}
        </Toggle>
      ))}
      <small>
        {iphone? "Choose iPhone Features & Permissions in Settings to share with widgets and Live Activities." : <>Bookmark the #glance link or use Today → Quick actions. Some installed apps offer a
        long-press shortcut. Native Lock Screen widgets are unavailable. Time updates when you
        return.</>}
      </small>
      {!returnToTour && (
        <a
          href="#glance"
          onClick={(e) => {
            e.preventDefault()
            history.replaceState(null, '', '#glance')
            go('At a Glance')
          }}
        >
          At a Glance link
        </a>
      )}
    </Sheet>
  )
}
export function Glance() {
  const { d, save, prefs, now, go, show, returnToTour } = useApp()
  const p = d.prefs.glance ?? base,
    t = d.timer
  const { today, live, open } = agenda(d, now)
  const current = t ? activeItem(d) : live[0]
  const { fixed } = nextFixed(d, now)
  const upcoming = [...open, ...onDay(d, shift(today, 1)).filter(openItem)].filter(
    (x) => x.key !== current?.key,
  )
  const next =
    upcoming.find((x) => x.task.time && starts(x) > now) ??
    upcoming.find((x) => !x.task.time) ??
    fixed
  const name = (i?: Item) =>
    i?.task.fixed
      ? p.appointments
        ? i.task.title
        : 'Appointment'
      : p.names
        ? i?.task.title || 'Focus'
        : d.categories.find((x) => x.id === i?.task.category)?.name || 'Focus'
  const ms = t ? remaining(t, now) : current ? ends(current) - now : 0
  const total = t?.plan ?? (current?.task.minutes ?? 0) * 60000
  const when = (i: Item) =>
    (i.task.day === today
      ? ''
      : dateLabel(i.task.day, { month: 'short', day: 'numeric' }) + ' · ') +
    (i.task.time ? clock(i.task.time) : 'Anytime')
  return (
    <div className={'glance7 stack ' + (p.compact ? 'mini7' : '')}>
      <div className="between">
        {returnToTour ? <strong>Today</strong> : <h1>At a Glance</h1>}
        <button
          className="icon"
          aria-label="Always in View settings"
          onClick={() => show(<GlanceSettings />)}
        >
          <Settings2 />
        </button>
      </div>
      {iphone && !returnToTour && p.next && <CalendarRows day={dayOf()} privateView/>}
      <section className="now7 stack" data-guide="current7">
        <strong>
          {t
            ? t.running == null
              ? 'Paused'
              : 'Focusing'
            : current
              ? 'Happening now'
              : 'A little breathing room'}
        </strong>
        <h2>
          {t && !current && p.names
            ? t.title
            : current || t
              ? name(current)
              : 'Nothing scheduled right now'}
        </h2>
        {!!total && p.countdown && (
          <>
            <div className="clock7" role="timer">
              {digital(ms)}
            </div>
            <progress aria-label="Activity progress" value={Math.max(0, total - ms)} max={total} />
          </>
        )}
        {p.notes && current?.task.notes && <p>{current.task.notes}</p>}
        {t && (
          <button
            data-guide="pause7"
            className="primary"
            onClick={() =>
              save({ timer: t.running == null ? resume(t, Date.now()) : pause(t, Date.now()) })
            }
          >
            {t.running == null ? (
              <>
                <Play />
                Resume focus
              </>
            ) : (
              <>
                <Pause />
                Pause focus
              </>
            )}
          </button>
        )}
      </section>
      <section className="card stack" data-guide="next7">
        <strong>Up next</strong>
        {next ? (
          <span>
            {when(next)} · {name(next)}
          </span>
        ) : (
          <small>No other plans today or tomorrow</small>
        )}
        {p.next && (
          <>
            <strong>Next appointment</strong>
            <span>
              {fixed
                ? when(fixed) + (p.appointments ? ' · ' + fixed.task.title : '')
                : 'No upcoming appointments'}
            </span>
          </>
        )}
      </section>
      {p.actions && (
        <div className="sevenFields">
          <TalkButton />
          <button className="outline" onClick={() => show(<Editor />)}>
            Add quick task
          </button>
        </div>
      )}
      <div className="actions">
        <button data-guide="back7" className="primary" onClick={() => go('Today')}>
          Back to Today
        </button>
        <button className="outline" onClick={() => go('Focus')}>
          Open Focus
        </button>
        <button className="link" onClick={() => prefs({ glance: { ...p, compact: !p.compact } })}>
          {p.compact ? 'Large view' : 'Compact focus'}
        </button>
      </div>
    </div>
  )
}
