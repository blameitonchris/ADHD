import {visible} from '../core/nourish'
import {ScheduleMeal} from './Nourish'
import {CalendarRows} from './Calendar'
import { iphone } from '../core/device'
import { ExplainDay } from './AppleHelp'
import { TalkButton } from './Talk'
import { StageLink } from './Proactive'
import { JourneyLink } from './Journey'
import { LifeLink } from './Life'
import { Budget } from './Everyday'
import { Projects } from './Projects'
import { useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight, LockKeyhole } from 'lucide-react'
import { dayOf, dateLabel, shift, monday, clock, duration } from '../core/time'
import { onDay } from '../core/schedule'
import { useApp } from './context'
import { Add, Choices, Heading } from './common'
import { Details, Editor } from './Tasks'
import { Timeline } from './Today'

export function Planner({ previewProjects = false }: { previewProjects?: boolean } = {}) {
  const { show, d } = useApp()
  const [projects, setProjects] = useState(false)
  const previewTour = useApp().tour >= 0
  const [day, select] = useState(dayOf())
  const [view, set] = useState<'Day' | 'Week'>('Week')
  const week = Array.from({ length: 7 }, (_, n) => shift(monday(day), n))
  const step = view === 'Week' ? 7 : 1
  if (projects || previewProjects)
    return (
      <>
        <Heading title="Projects" subtitle="Small steps toward a longer goal.">
          <button className="outline" onClick={() => setProjects(false)}>
            Back to planner
          </button>
        </Heading>
        <Projects />
      </>
    )
  return (
    <>
      <div className="plannerHeader">
        <Heading title="Planner" subtitle="Make time for what matters.">
          <Add action={() => show(<Editor day={day} />)} />
        </Heading>
        <div className="plannerTools" data-guide="planningTools" role="group" aria-label="Planning tools">
          <TalkButton />
          <LifeLink />
          <JourneyLink tool="errands" />
          <StageLink tool="whatif" />
          <StageLink tool="ready" />
          {iphone && (
            <button className="outline" onClick={() => show(<ExplainDay day={day} />)}>
              Explain my schedule
            </button>
          )}
          {visible(d,'budget')&&<button data-guide="budget" className="outline" onClick={() => show(<Budget day={day} />)}>
            Time budget
          </button>}
          {visible(d,'projects')&&<button data-guide="projects" className="outline" onClick={() => setProjects(true)}>
            Projects
          </button>}
        </div>
      </div>
      <section className="card stack planner">
 {visible(d,'nourish')&&<button data-guide="mealPlan" className="link mealPlanLink" onClick={()=>show(<ScheduleMeal day={day}/>)}>Meal Schedule</button>}
        <div className="between tools" data-guide="planViews">
          <div className="row">
            <button className="icon" aria-label="Previous" onClick={() => select(shift(day, -step))}>
              <ChevronLeft />
            </button>
            <h2>{dateLabel(day, { month: 'long', year: 'numeric' })}</h2>
            <button className="icon" aria-label="Next" onClick={() => select(shift(day, step))}>
              <ChevronRight />
            </button>
          </div>
          <div className="row">
            <button className="outline" onClick={() => select(dayOf())}>
              Today
            </button>
            <input
              data-guide="chooseDate" aria-label="Choose date"
              type="date"
              min="1900-01-01"
              max="9999-12-31"
              value={day}
              onChange={(e) => e.target.value && select(e.target.value)}
            />
          </div>
          <Choices options={['Day', 'Week'] as const} value={view} change={set} />
        </div>
        <div className="week">
          {week.map((s) => (
            <button
              key={s}
              className={'day' + (dayOf() === s ? ' today' : '')}
              aria-pressed={s === day}
              onClick={() => select(s)}
            >
              <small>{dateLabel(s, { weekday: 'short' })}</small>
              <b>{Number(s.slice(-2))}</b>
            </button>
          ))}
        </div>
        {view === 'Week' && (
          <div className="week columns">
            {week.map((s) => (
              <div key={s} className={'column' + (day === s ? ' chosen' : '')}>
                <button className="columnTitle" onClick={() => select(s)}>
                  {dateLabel(s)} <ChevronRight />
                </button>
                {iphone && !previewTour && <CalendarRows day={s}/>}
                {onDay(d, s).map((i) => (
                  <button
                    key={i.key}
                    className="event"
                    style={
                      {
                        '--accent': d.categories.find((c) => c.id === i.task.category)?.color,
                      } as CSSProperties
                    }
                    onClick={() => show(<Details item={i} />)}
                  >
                    <small>
                      {i.task.fixed && <LockKeyhole size={12} />}{' '}
                      {i.task.time ? clock(i.task.time) : 'Anytime'}
                    </small>
                    <strong>{i.task.title}</strong>
                    <small>
                      {duration(i.task.minutes)}
                      {i.status !== 'Planned' ? ' · ' + i.status : ''}
                    </small>
                  </button>
                ))}
                <button
                  className="addDay"
                  aria-label={'Add task on ' + dateLabel(s)}
                  onClick={() => show(<Editor day={s} />)}
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
      <div className="dayDetail">
        {iphone && !previewTour && <CalendarRows day={day}/> }
        <Timeline rows={onDay(d, day)} day={day} />
      </div>
    </>
  )
}
