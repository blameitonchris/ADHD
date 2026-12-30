import {visible,option} from '../core/nourish'
import {MealSummary} from './Nourish'
import { JourneyLink } from './Journey'
import { LifeLink } from './Life'
import { Garden } from './Garden'
import { Sprout } from 'lucide-react'
import { Reflection } from './Everyday'
import { useMemo, useState } from 'react'
import { stats } from '../core/insights'
import { dayOf, duration, spent, dateLabel, shift } from '../core/time'
import { useApp } from './context'
import { Badge, Heading } from './common'
export function Insights() {
  const { d, show } = useApp()
  const [days, set] = useState(7),
    [end, select] = useState(dayOf())
  const s = useMemo(() => stats(d, end, days), [d, end, days])
  const previous = useMemo(() => (days === 7 ? stats(d, shift(end, -7), 7) : null), [d, end, days])
  const max = Math.max(1, ...s.byDay.values())
  return (
    <>
      <div className="insightsHeader">
        <Heading
          title="Insights"
          subtitle="A gentle look at your recorded activities."
          aside={(
            <div className="insightDates" data-guide="insightRange">
              <select
                data-guide="range"
                aria-label="Date range"
                value={days}
                onChange={(e) => set(+e.target.value)}
              >
                {[1, 7, 14, 30].map((n) => (
                  <option value={n} key={n}>
                    {n === 1 ? 'One day' : n + ' days'}
                  </option>
                ))}
              </select>
              <input
                type="date"
                aria-label="Ending on"
                min="1900-01-01"
                max="9999-12-31"
                value={end}
                onChange={(e) => e.target.value && select(e.target.value)}
              />
            </div>
          )}
        >
          {visible(d, 'nourish') && option(d, 'summary') && (
            <button data-guide="mealSummary" className="outline" onClick={() => show(<MealSummary />)}>Nourish Insights</button>
          )}
          <LifeLink />
          <JourneyLink />
          {visible(d,'garden')&&<button data-guide="garden" className="outline" onClick={() => show(<Garden />)}>
            <Sprout />
            Life Balance Garden
          </button>}
          <button className="primary" onClick={() => show(<Reflection end={end} />)}>
            Weekly reflection
          </button>
        </Heading>
      </div>
      <div className="stack">
        <div className="grid3 metrics" data-guide="summaryCards">
          <section className="card">
            <small>Planned time</small>
            <h2>{duration(s.planned)}</h2>
          </section>
          <section data-guide="logged" className="card">
            <small>Time logged</small>
            <h2>{spent(s.actual)}</h2>
          </section>
          <section data-guide="completedCount" className="card">
            <small>Activities completed</small>
            <h2>
              {s.completed} of {s.count}
            </h2>
          </section>
        </div>
        <div className="grid2">
          <section className="card stack">
            <h2 data-guide="category">Time by category</h2>
            {!s.actual && <p>Log a little time to see where it goes.</p>}
            {d.categories
              .filter((c) => s.totals.get(c.id))
              .map((c) => (
                <div className="row" key={c.id}>
                  <Badge id={c.id} />
                  <div className="grow stack compact">
                    <div className="between">
                      <b>{c.name}</b>
                      {spent(s.totals.get(c.id)!)}
                    </div>
                    <div className="meter">
                      <i
                        style={{
                          background: c.color,
                          width: (s.totals.get(c.id)! / s.actual) * 100 + '%',
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
          </section>
          <section className="card stack">
            <h2 data-guide="dailyRhythm">Daily rhythm</h2>
            {s.dates.map((date) => (
              <div className="row" key={date}>
                <small>{dateLabel(date, { month: 'short', day: 'numeric' })}</small>
                <div className="meter grow">
                  <i style={{ width: ((s.byDay.get(date) ?? 0) / max) * 100 + '%' }} />
                </div>
                <small>{spent(s.byDay.get(date) ?? 0)}</small>
              </div>
            ))}
          </section>
        </div>
        <section className="card stack">
          <h2>{days === 7 ? 'Week in review' : 'Across your days'}</h2>
          <p>
            Time recorded on {s.recordedDays} of {days} days · {spent(s.rest)} in Rest, Break &
            Creative
          </p>
          {previous && (
            <details>
              <summary data-guide="compareWeek">Compare with the previous seven days</summary>
              {[s, previous].map((period) => (
                <div key={period.dates[0]} className="stack compact">
                  <small>
                    {period.dates[0]} – {period.dates[6]} · {spent(period.actual)} logged ·{' '}
                    {period.recordedDays} days with time
                  </small>
                  <div className="meter">
                    <i
                      style={{
                        width: (100 * period.actual) / Math.max(1, s.actual, previous.actual) + '%',
                      }}
                    />
                  </div>
                </div>
              ))}
            </details>
          )}
          {s.projects.length > 0 && (
            <>
              <h3 data-guide="projectTime">Project time</h3>
              {s.projects.map((p) => (
                <div className="between" key={p.id}>
                  <span>{p.title}</span>
                  <strong>{spent(p.ms)}</strong>
                </div>
              ))}
              <small>
                Shared activities count toward each linked project and once in your overall time.
              </small>
            </>
          )}
          {s.postponed.length > 0 && (
            <details>
              <summary>Activities moved more than once</summary>
              {s.postponed.map((p, n) => (
                <p key={n}>
                  {p.title} · postponed {p.count} times
                </p>
              ))}
              <small>A different time slot might suit these activities.</small>
            </details>
          )}
        </section>
        <small>
          Plans include activities on your schedule. Logged time includes quick focus and is counted
          on the day each session ends. These records don’t indicate anything about your health.
          Hide Insights anytime in Settings.
        </small>
      </div>
    </>
  )
}
