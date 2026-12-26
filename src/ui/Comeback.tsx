import { useEffect, useMemo, useState } from 'react'
import { Sheet, useApp } from './context'
import { dayOf, shift, dateLabel } from '../core/time'
import { onDay, openItem } from '../core/schedule'
import { Editor, Details } from './Tasks'
import { Budget, Momentum } from './Everyday'
import { Bridge, Simplify } from './Intelligence'
import { Trip } from './Journey'
import { ProjectDetail } from './Projects'
import { StageLink } from './Proactive'
import { Reset } from './Reset'
import { CalendarRows } from './Calendar'

const lastVisit = 'direction.lastActive'
export function useReturn() {
  const { d } = useApp()
  const days = d.prefs.comebackDays ?? 3
  const [offer, set] = useState(false)
  useEffect(() => {
    function record() {
      if (document.hidden) return
      try {
        const before = Number(localStorage.getItem(lastVisit)),
          now = Date.now()
        localStorage.setItem(lastVisit, String(now))
        if (!days) set(false)
        else if (before > 0 && now - before >= days * 86400000) set(true)
      } catch {
        /* Optional on devices with limited storage. */
      }
    }
    record()
    const interval = setInterval(record, 60000)
    document.addEventListener('visibilitychange', record)
    window.addEventListener('focus', record)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', record)
      window.removeEventListener('focus', record)
    }
  }, [days])
  return { offer, dismiss: () => set(false) }
}
export function WelcomeBack({ dismiss }: { dismiss: () => void }) {
  const { show } = useApp()
  return (
    <section className="compassCard stack compact">
      <h2>Welcome back</h2>
      <p>Your day doesn’t have to start where you left off. Let’s find what matters now.</p>
      <div className="actions">
        <button
          className="primary"
          onClick={() => {
            dismiss()
            show(<Comeback initial="review" />)
          }}
        >
          Review what still matters
        </button>
        <button
          className="outline"
          onClick={() => {
            dismiss()
            show(<Comeback initial="lighter" />)
          }}
        >
          Make a lighter plan
        </button>
        <button className="link" onClick={dismiss}>
          Continue my normal day
        </button>
      </div>
    </section>
  )
}
export function Comeback({ initial = 'home' }: { initial?: 'review' | 'lighter' | 'home' }) {
  const { d, show, close, prefs } = useApp()
  const [mode, set] = useState(initial)
  const [chosen, pick] = useState<string[]>([])
  const [ignored, ignore] = useState<string[]>([])
  const day = dayOf()
  const items = useMemo(() => {
    const dates = new Set(Array.from({ length: 39 }, (_, i) => shift(day, i - 31)))
    for (const { task, days } of d.series) if (!days.length && task.day < day) dates.add(task.day)
    for (const { task } of d.changes) if (task.day < day) dates.add(task.day)
    return [...dates]
      .sort()
      .flatMap((date) => onDay(d, date))
      .filter((i) => openItem(i) && !i.task.sample)
  }, [d, day])
  const review = items.filter(
    (i) => !ignored.includes(i.key) && (i.task.day < day ? !i.task.fixed : i.task.fixed),
  )
  const projects = d.projects.filter((x) => x.status === 'Active' || x.status === 'On hold')
  return (
    <Sheet title="Gentle Comeback">
      <p className="script">Start where you are</p>
      <small>
        Nothing moves without your approval. Keep a plan by leaving it alone. Dismiss hides it for
        this review only.
      </small>
      <label>
        Offer a welcome back after
        <select
          value={d.prefs.comebackDays ?? 3}
          onChange={(e) => prefs({ comebackDays: Number(e.target.value) as 0 | 3 | 7 | 14 })}
        >
          <option value="3">3 days away</option>
          <option value="7">7 days away</option>
          <option value="14">14 days away</option>
          <option value="0">Off</option>
        </select>
      </label>
      <button className="outline" aria-pressed={mode === 'review'} onClick={() => set('review')}>
        Review what still matters
      </button>
      {mode === 'review' && (
        <>
          <h3>Earlier plans and this week’s appointments</h3>
          <small>
            Includes the last month of repeating plans. Open a task to check its status or edit
            steps.
          </small>
          {!review.length && <p>No unfinished tasks or appointments here.</p>}
          {review.map((i) => (
            <article key={i.key} className="compassCard">
              <strong>{i.task.title}</strong>
              <small>
                {i.task.fixed ? 'Fixed · ' : ''}
                {dateLabel(i.task.day)} {i.task.time}
                {i.task.reminder !== null ? ' · Reminder' : ''}
              </small>
              <button className="outline" onClick={() => show(<Details item={i} />)}>
                Review task
              </button>
              {!i.task.fixed && i.key !== d.timer?.key && (
                <button className="outline" onClick={() => show(<Editor item={i} />)}>
                  Reschedule or break down
                </button>
              )}
              <button className="link" onClick={() => ignore([...ignored, i.key])}>
                Dismiss
              </button>
            </article>
          ))}
          <CalendarRows day={day} privateView />
          {projects.map((p) => (
            <button
              className="outline"
              key={p.id}
              onClick={() => show(<ProjectDetail id={p.id} />)}
            >
              Review project · {p.title}
            </button>
          ))}
          {d.journey.outings
            .filter((o) => o.status !== 'Finished')
            .map((o) => (
              <button className="outline" key={o.id} onClick={() => show(<Trip id={o.id} />)}>
                Review outing · {o.name}
              </button>
            ))}
          {d.life.people
            .filter((x) => x.notify)
            .map((x) => (
              <p key={x.id}>
                Follow up · {x.name} · {x.time}
              </p>
            ))}
        </>
      )}
      <button className="outline" aria-pressed={mode === 'lighter'} onClick={() => set('lighter')}>
        Make a lighter plan
      </button>
      {mode === 'lighter' && (
        <>
          <h3>Pick up to two priorities</h3>
          <small>
            This shortlist helps you choose a starting point. It won’t change your schedule.
          </small>
          {items
            .filter((i) => i.task.day === day && !i.task.fixed)
            .map((i) => (
              <label className="shoppingCheck" key={i.key}>
                <input
                  type="checkbox"
                  disabled={chosen.length === 2 && !chosen.includes(i.key)}
                  checked={chosen.includes(i.key)}
                  onChange={(e) =>
                    pick(e.target.checked ? [...chosen, i.key] : chosen.filter((k) => k !== i.key))
                  }
                />
                {i.task.title}
              </label>
            ))}
          {items
            .filter((i) => chosen.includes(i.key))
            .map((i) => (
              <button key={i.key} className="primary" onClick={() => show(<Momentum item={i} />)}>
                Start small · {i.task.title}
              </button>
            ))}
          <button className="outline" onClick={() => show(<Budget day={day} />)}>
            Time budget
          </button>
          {!d.companion.disabled.includes('simplify') && (
            <button className="outline" onClick={() => show(<Simplify />)}>
              Simplify My Day
            </button>
          )}
          <button className="outline" onClick={() => show(<Reset />)}>
            Reset my day
          </button>
          <StageLink tool="whatif" />
          <StageLink tool="stuck" />
          {projects.slice(0, 2).map((p) => (
            <button className="outline" key={p.id} onClick={() => show(<Bridge project={p} />)}>
              Memory Bridge · {p.title}
            </button>
          ))}
        </>
      )}
      <button className="link" onClick={close}>
        Continue my normal day
      </button>
    </Sheet>
  )
}
