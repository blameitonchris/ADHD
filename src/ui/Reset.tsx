import { StageLink } from './Proactive'
import { recommend } from '../core/companion'
import { levels, type Energy } from '../core/model'
import { duration, localDate, shift } from '../core/time'
import { useState } from 'react'
import { LockKeyhole, RotateCcw, ArrowRight } from 'lucide-react'
import { type Data, type Item, type Session, uid } from '../core/model'
import { agenda, replan, postponeCopy, type Choice } from '../core/schedule'
import { clock } from '../core/time'
import { Sheet, useApp } from './context'
import { Summary, Move } from './common'
export function Reset() {
  const { d, save, close, show, now } = useApp()
  const { today, open } = agenda(d, now)
  const locked = open.filter((i) => i.task.fixed || d.timer?.key === i.key)
  const [order, setOrder] = useState(() => open.filter((i) => !locked.includes(i)))
  const [choices, choose] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(order.map((i) => [i.key, { action: 'Fit', minutes: i.task.minutes }])),
  )
  function update(i: Item, patch: Partial<Choice>) {
    choose({ ...choices, [i.key]: { ...choices[i.key], ...patch } })
  }
  const [gap, setGap] = useState(5)
  const [until, end] = useState(
    (d.prefs.sleep ?? '23:00') <= (d.prefs.wake ?? '07:00') ? '00:00' : (d.prefs.sleep ?? '23:00'),
  )
  const [energy, setEnergy] = useState<Energy>(d.energy?.day === today ? d.energy.level : 'Medium')
  const plan = replan(d, new Date(now), order, choices, gap, until)
  const left = Math.max(
    0,
    Math.floor((+localDate(until === '00:00' ? shift(today, 1) : today, until) - now) / 60000),
  )

  function apply() {
    const series = [...d.series],
      sessions: Session[] = []
    const changes = d.changes.filter((c) => !plan.some((i) => i.key === c.key))
    for (const i of plan) {
      if (i.status === 'Postponed') series.push(postponeCopy(i, today))
      if (i.status === 'Skipped' || i.status === 'Postponed')
        sessions.push({
          id: uid(),
          key: i.key,
          group: i.group,
          title: i.task.title,
          category: i.task.category,
          step: null,
          start: now,
          end: now,
          plan: i.task.minutes * 60000,
          ms: 0,
          outcome: i.status,
        })
      changes.push(i)
    }
    save({ series, sessions: [...sessions, ...d.sessions], changes })
    show(<Undo before={d} />)
  }
  return (
    <Sheet title="Reset my day" wide>
      <StageLink tool="whatif" />
      <p>Plans change. Let’s find a new direction for today.</p>
      {locked.length > 0 && (
        <>
          <h3>
            <LockKeyhole /> Staying in place
          </h3>
          {locked.map((i) => (
            <Summary item={i} key={i.key} />
          ))}
        </>
      )}
      {order.length ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            apply()
          }}
        >
          <h3>Smart schedule assistant</h3>
          <div className="grid2">
            <label>
              Finish by
              <input type="time" required value={until} onChange={(e) => end(e.target.value)} />
            </label>
            <label>
              Transition minutes
              <input
                type="number"
                min="0"
                max="90"
                value={gap}
                onChange={(e) => setGap(Math.max(0, Math.min(90, Math.round(+e.target.value))))}
              />
            </label>
          </div>
          <small>
            {duration(left)} left before your cutoff, including fixed commitments. Midnight means
            the end of today.
          </small>
          <label>
            Current energy
            <select value={energy} onChange={(e) => setEnergy(e.target.value as Energy)}>
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="outline"
            onClick={() => setOrder(recommend(order, energy))}
          >
            Suggest an order
          </button>
          <small>
            Suggestions put high priorities first, then favor manageable effort and shorter tasks.
            Rest and breaks keep their place in the list. Adjust the order below.
          </small>
          <h3>Rearrange flexible activities</h3>
          <small>
            We’ll fit these around fixed events, starting now. Anything that won’t fit stays on
            today’s anytime list without a timed reminder.
          </small>
          {order.map((i, n) => (
            <div key={i.key} className="stack compact resetrow">
              <div className="between">
                <b>{i.task.title}</b>
                <Move list={order} index={n} change={setOrder} />
              </div>
              <small>
                {i.task.priority} priority · {i.task.energy ?? 'Any'} energy
              </small>
              <div className="grid2">
                <label>
                  Plan
                  <select
                    value={choices[i.key].action}
                    onChange={(e) => update(i, { action: e.target.value as Choice['action'] })}
                  >
                    <option value="Fit">Fit today</option>
                    <option value="Postpone">Tomorrow</option>
                    <option>Skip</option>
                  </select>
                </label>
                {choices[i.key].action === 'Fit' && (
                  <label>
                    Minutes
                    <input
                      type="number"
                      min={1}
                      max={1440}
                      required
                      value={choices[i.key].minutes || ''}
                      onChange={(e) => update(i, { minutes: +e.target.value })}
                    />
                  </label>
                )}
              </div>
            </div>
          ))}
          <h3>Preview</h3>
          {plan.map((i, n) => (
            <div className="between" key={i.key}>
              <span>
                {i.task.title}
                <br />
                {order[n].task.time ? clock(order[n].task.time!) : 'Anytime'} ·{' '}
                {order[n].task.minutes} min
              </span>
              <ArrowRight />
              <strong>
                {i.status === 'Postponed'
                  ? 'Tomorrow'
                  : i.status === 'Skipped'
                    ? 'Skip'
                    : i.task.time
                      ? clock(i.task.time) + ' · ' + i.task.minutes + ' min'
                      : 'Anytime'}
              </strong>
            </div>
          ))}
          <small>
            Only these activities will change. Completed activities and journal entries stay safe.
          </small>
          <button className="primary" disabled={plan.length !== order.length}>
            Apply new plan
          </button>
        </form>
      ) : (
        <p>There’s nothing flexible to rearrange right now.</p>
      )}
      <button className="outline" onClick={close}>
        Close
      </button>
    </Sheet>
  )
}
function Undo({ before }: { before: Data }) {
  const { save, close } = useApp()
  return (
    <Sheet title="A fresh start">
      <p>Your updated plan is ready.</p>
      <button className="primary" onClick={close}>
        See my day
      </button>
      <button
        className="outline"
        onClick={() => {
          save({ series: before.series, changes: before.changes, sessions: before.sessions })
          close()
        }}
      >
        <RotateCcw />
        Undo changes
      </button>
    </Sheet>
  )
}
