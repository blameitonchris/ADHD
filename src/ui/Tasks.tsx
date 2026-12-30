import {visible} from '../core/nourish'
import {MealActions} from './Nourish'
import {onDay as mealDay} from '../core/schedule'
import { AppleHelp } from './AppleHelp'
import { iphone } from '../core/device'
import { TalkButton } from './Talk'
import { StageLink } from './Proactive'
import { useDraft } from './Draft'
import { draftForms } from '../core/model'
import { ErrandLink, WinPrompt } from './Journey'
import { RoutineStart, LifeAssignment } from './Life'
import { useState } from 'react'
import {
  Pencil,
  Trash2,
  Repeat2,
  Play,
  Check,
  Plus,
  BookOpen,
  CalendarPlus,
  History,
  ArrowRight,
  RotateCcw,
} from 'lucide-react'
import { type Item, type Task, uid, type Series, blank, newSeries, levels } from '../core/model'
import { dateLabel, localDate, dayOf, spent } from '../core/time'
import { occurs, openItem, overlaps, putItem } from '../core/schedule'
import { calendar } from '../core/reminders'
import { begin, logged, planned } from '../core/timer'
import { Sheet, useApp } from './context'
import { Move, Summary, Choices, Toggle } from './common'
import { CheckIn, Quick } from './Focus'
import { estimate } from '../core/everyday'
import { Progress } from './Projects'
import { Note } from './Journal'
export const limitation = iphone
  ? 'Enable iPhone reminders in Settings. Delivery depends on iOS and the scheduling window.'
  : 'Browser alerts can be delayed or missed while asleep or closed. Use a separate alarm or calendar for important events.'

export function Details({ item }: { item: Item }) {
  const { d, show, save, close, start, go, history, confirm, toast } = useApp()
  const i = d.changes.find((c) => c.key === item.key) ?? item
  const t = i.task
  const source = d.series.find((s) => s.id === i.source)
  const recurring = !!source?.days.length
  const active = d.timer?.key === i.key
  const ms = logged(d, i.key)
  function remove(all: boolean) {
    confirm({
      title: all ? 'Delete the series?' : 'Delete this activity?',
      message: all
        ? 'This removes the repeating plan and open occurrences. Completed records, sessions and journal notes stay safe.'
        : 'This removes the activity from your plan. Sessions and journal entries stay in history.',
      danger: true,
      accept: 'Delete',
      action: () => {
        if (all)
          save({
            series: d.series.filter((s) => s.id !== i.source),
            changes: d.changes.filter((c) => c.source !== i.source || c.status !== 'Planned'),
          })
        else if (recurring) save({ changes: putItem(d, { ...i, deleted: true }) })
        else
          save({
            series: d.series.filter((s) => s.id !== i.source),
            changes: d.changes.filter((c) => c.key !== i.key),
          })
        close()
        toast('Removed from your plan.')
      },
    })
  }
  return (
    <Sheet title="Activity details">{t.meal&&visible(d,'nourish')&&<MealActions item={i}/>}
      <RoutineStart item={item} />
      <LifeAssignment item={item} />
      <Summary item={i} />
      <WinPrompt item={i} />
      <ErrandLink item={i} />
      <StageLink tool="stuck" subject={i.key} />
      <StageLink tool="ready" subject={i.key} />
      <small>
        {dateLabel(t.day)} · {i.status} · {t.fixed ? 'Fixed' : 'Flexible'}
        {recurring ? ' · Repeats' : ''}
        {t.energy ? ' · ' + t.energy + ' energy' : ''} · {t.priority} priority
      </small>
      {ms > 0 && <b>{spent(ms)} logged</b>}
      {t.notes && <p className="prose">{t.notes}</p>}
      {t.steps.length > 0 && (
        <details open>
          <summary>Small steps</summary>
          <Progress steps={t.steps} />
          {t.steps.map((s) => (
            <div className="row" key={s.id}>
              <label className="row grow">
                <input
                  type="checkbox"
                  checked={s.done}
                  onChange={() =>
                    save({
                      entries: [
                        {
                          id: uid(),
                          at: Date.now(),
                          group: i.group,
                          title: t.title,
                          text: (s.done ? 'Reopened step · ' : 'Completed step · ') + s.title,
                          media: [],
                        },
                        ...d.entries,
                      ],
                      changes: putItem(d, {
                        ...i,
                        status: i.status === 'Planned' ? 'Partial' : i.status,
                        task: {
                          ...t,
                          steps: t.steps.map((x) => (x.id === s.id ? { ...s, done: !s.done } : x)),
                        },
                      }),
                    })
                  }
                />
                {s.title}
                {s.minutes ? ' · ' + s.minutes + ' min' : ''}
              </label>
              {!s.done && !active && openItem(i) && (
                <button
                  className="icon"
                  aria-label={'Time ' + s.title}
                  onClick={() => show(<Quick item={i} step={s.id} minutes={s.minutes ?? 10} />)}
                >
                  <Play />
                </button>
              )}
            </div>
          ))}
        </details>
      )}
      {active ? (
        <button className="primary" onClick={() => go('Focus')}>
          Go to active timer <ArrowRight />
        </button>
      ) : openItem(i) ? (
        <div className="actions">
          <button
            className="primary"
            onClick={() => start(begin(t.title, planned(d, i), Date.now(), i))}
          >
            <Play />
            {i.status === 'Partial' ? 'Continue' : 'Start focus'}
          </button>
          <button className="outline" onClick={() => show(<CheckIn item={i} />)}>
            <Check />
            Update status
          </button>
        </div>
      ) : (
        <button
          className="outline"
          onClick={() => {
            save({ changes: putItem(d, { ...i, status: 'Planned' }) })
            close()
          }}
        >
          <RotateCcw />
          Reopen activity
        </button>
      )}
      <div className="grid2">
        {!active && (
          <button className="outline" onClick={() => show(<Editor item={i} />)}>
            <Pencil />
            Edit task
          </button>
        )}
        {recurring && !active && d.timer?.group !== i.group && (
          <button className="outline" onClick={() => show(<Editor item={i} series={source} />)}>
            <Repeat2 />
            Edit series
          </button>
        )}
        <button className="outline" onClick={() => show(<Note group={i.group} title={t.title} />)}>
          <BookOpen />
          Add note
        </button>
        <button className="outline" onClick={() => history(i.group)}>
          <History />
          View history
        </button>
      </div>
      <button className="link" onClick={() => show(<Editor followUp={i} />)}>
        <Plus />
        Plan another session
      </button>
      {t.time && (
        <>
          <button className="link" onClick={() => calendar(i)}>
            <CalendarPlus />
            Save to calendar (.ics)
          </button>
          <small>
            {t.reminder != null
              ? 'Reminder ' + (t.reminder ? t.reminder + ' min before' : 'at start') + '. '
              : ''}
            {limitation} Check alerts after importing.
          </small>
        </>
      )}
      {!active && (
        <div className="actions">
          <button className="link red" onClick={() => remove(false)}>
            <Trash2 />
            {recurring ? 'Delete occurrence' : 'Delete task'}
          </button>
          {recurring && d.timer?.group !== i.group && (
            <button className="link red" onClick={() => remove(true)}>
              Delete series
            </button>
          )}
        </div>
      )}
    </Sheet>
  )
}

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export function Editor({
  item,
  series,
  day = dayOf(),
  followUp,
  draft,mealSource,
  linkedGroup,
}: {
  item?: Item
  series?: Series
  day?: string
  linkedGroup?: string
  mealSource?:string
  draft?: Task
  followUp?: Item
}) {
  const { d, close, toast } = useApp()
  const [t, set] = useState<Task>(
    draft ??
      series?.task ??
      item?.task ??
      (followUp
        ? {
            ...followUp.task,
            day,
            time: null,
            reminder: null,
            fixed: false,
            sample: false,
            steps: followUp.task.steps.map((s) => ({ ...s, done: false })),
          }
        : blank(day)),
  )
  const [hidden, hide] = useState(false)
  const advice =
    !hidden &&
    d.prefs.coach !== false &&
    item &&
    d.series.some((s) => s.group === item.group && s.days.length)
      ? estimate(d, item.group)
      : null
  const patch = (p: Partial<Task>) => set({ ...t, ...p })
  const [days, setDays] = useState(series?.days ?? []),
    [every, setEvery] = useState(series?.every ?? 1),
    [until, setUntil] = useState(series?.until ?? '')
  const [err, error] = useState('')
  const [custom, setCustom] = useState(t.reminder != null && ![0, 5, 15, 30].includes(t.reminder))
  const recurring = item && d.series.find((s) => s.id === item.source)?.days.length
  const conflicts =
    t.day && t.time ? overlaps(d, t, item?.key).filter((i) => i.source !== series?.id) : []
  const timeValid =
    !t.time || !t.day || localDate(t.day, t.time).getHours() === Number(t.time.slice(0, 2))
  const recovery = useDraft(
    (t.meal?'meal-task-':'task-') + (series?.id ?? item?.key ?? linkedGroup ?? followUp?.key ?? 'new'),
    series ?? item ?? (draft?.meal ? {meal:draft.meal,day:draft.day} : draft) ?? followUp ?? null,
    { t, days, every, until },
    (x) => {
      set(x.t)
      setDays(x.days)
      setEvery(x.every)
      setUntil(x.until)
    },
    draftForms.task,
  )
  function save(patch: Parameters<typeof recovery.commit>[0]) {
    recovery.commit(patch, () => {
      close()
      toast(item ? 'Changes saved.' : 'Added to your plan.')
    })
  }
  if (recovery.blocked) return <Sheet title="Activity draft">{recovery.panel}</Sheet>
  function submit() {
    if (!t.title.trim()) return error('Give this activity a name.')
    if (t.steps.some((s) => !s.title.trim())) return error('Name or remove empty steps.')
    if (!timeValid) return error('This time does not exist on that date. Try another time.')
    if(t.meal&&!series&&!item&&mealDay(d,t.day).some(x=>x.task.title.toLowerCase()===t.title.trim().toLowerCase()&&x.task.time===t.time))return error('Already planned at this time. Open the existing activity instead.')
    const task = { ...t, title: t.title.trim(), sample: false }
    if (item && !series && (!days.length || recurring)) {
      // The original day is part of the key used by earlier sessions. The
      // occurrence override carries the new date, even after another move.
      const plans = d.series.map((s) =>
        s.id === item.source && !s.days.length ? { ...s, task: { ...task, day: s.task.day } } : s,
      )
      save({ series: plans, changes: putItem(d, { ...item, task }) })
    } else {
      const next = {
        ...(series ?? newSeries(task, linkedGroup ?? item?.group ?? followUp?.group)),
        task,
        days,
        every,
        until: days.length && until ? until : null,
      }
      if (
        days.length &&
        until &&
        !Array.from({ length: 7 * (every + 1) }, (_, n) => {
          const dt = localDate(task.day)
          dt.setDate(dt.getDate() + n)
          return dayOf(dt)
        }).some((date) => occurs(next, date))
      )
        return error('No selected weekdays fall in this range.')
      if (series) save({ series: d.series.map((s) => (s.id === series.id ? next : s)) })
      else if (item)
        save({
          series: [...d.series.filter((s) => s.id !== item.source), next],
          changes: d.changes.filter((c) => c.key !== item.key),
        })
      else save({ series: [...d.series, next] })
    }
  }
  return (
    <Sheet
      title={series ? 'Edit series' : item ? (recurring ? 'Edit occurrence' : 'Edit task') : 'Add task'}
      wide
    >
      {recovery.panel}{mealSource&&<aside className="compassCard"><strong>Review your words</strong><p>{mealSource}</p>Confirm the day and start time. If a time is unclear, select it yourself. Choose a reminder below if wanted.</aside>}{t.meal&&<small>Meal plan · {t.meal}. Use a flexible start and duration for a meal window. A task reminder also needs meal or snack alerts enabled in Nourish settings. Titles and steps are Planner information. Keep private reflections in Food Journal.</small>}
      {!item && !series && !draft && !followUp && !t.title && !t.notes && !t.steps.length && (
        <TalkButton />
      )}
      {advice && advice.minutes !== t.minutes && (
        <div className="card stack compact">
          <h3>Time estimation coach</h3>
          <p>
            Typical time is {advice.median} min. Median of {advice.count} completed focus sessions for
            this activity, excluding unusually short or long sessions. Rounded up to five minutes.
          </p>
          <button
            className="primary"
            onClick={() => {
              patch({ minutes: advice.minutes })
              hide(true)
            }}
          >
            Use {advice.minutes} minutes
          </button>
          <button className="link" onClick={() => hide(true)}>
            Dismiss
          </button>
          <small>Changes only when you save this {series ? 'series' : 'activity'}.</small>
        </div>
      )}
      {followUp && (
        <small>
          Linked to the same journal history as {followUp.task.title}. Your earlier session stays in
          place.
        </small>
      )}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {series && (
          <small>
            Updates the repeating plan. Individually changed days, recorded progress and notes stay as
            they are.
          </small>
        )}
        <label data-guide="task">
          Activity name
          <input
            required
            maxLength={160}
            placeholder="What would you like to do?"
            value={t.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </label>
        <Choices
          guide="taskType"
          options={['Flexible', 'Fixed'] as const}
          value={t.fixed ? 'Fixed' : 'Flexible'}
          change={(s) =>
            patch({ fixed: s === 'Fixed', time: s === 'Fixed' ? (t.time ?? '09:00') : t.time })
          }
        />
        <small>
          {t.fixed
            ? 'Reset My Day keeps this time in place.'
            : 'Leave the time blank to put it on your anytime list.'}
        </small>
        <div className="grid3">
          <label>
            {days.length ? 'Start date' : 'Date'}
            <input
              type="date"
              required
              min="1900-01-01"
              max="9999-12-31"
              value={t.day}
              onChange={(e) => patch({ day: e.target.value })}
            />
          </label>
          <label>
            Start time
            <input
              type="time"
              required={t.fixed}
              value={t.time ?? ''}
              onChange={(e) =>
                patch({
                  time: e.target.value || null,
                  ...(!e.target.value ? { reminder: null } : {}),
                })
              }
            />
          </label>
          <label data-guide="minutes">
            Minutes
            <input
              type="number"
              min={1}
              max={1440}
              required
              value={t.minutes || ''}
              onChange={(e) => patch({ minutes: +e.target.value })}
            />
          </label>
        </div>
        {!t.fixed && t.time && (
          <button type="button" className="link" onClick={() => patch({ time: null, reminder: null })}>
            Clear start time
          </button>
        )}
        {conflicts.length > 0 && (
          <small role="status">
            Overlaps {conflicts.map((i) => i.task.title).join(', ')}. Both will stay on your plan.
          </small>
        )}
        <div className="grid3">
          <label>
            Category
            <select value={t.category} onChange={(e) => patch({ category: e.target.value })}>
              {d.categories
                .filter((c) => !c.hidden || c.id === t.category)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
          <label data-guide="priority">
            Priority
            <select
              value={t.priority}
              onChange={(e) => patch({ priority: e.target.value as Task['priority'] })}
            >
              {['High', 'Normal', 'Low'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Energy
            <select
              value={t.energy ?? ''}
              onChange={(e) => patch({ energy: (e.target.value as Task['energy']) || null })}
            >
              <option value="">Any</option>
              {levels.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
        {t.time && (
          <>
            <label>
              Reminder
              <select
                value={custom && t.reminder !== null ? 'custom' : (t.reminder ?? '')}
                onChange={(e) => {
                  const v = e.target.value
                  setCustom(v === 'custom')
                  patch({ reminder: v === 'custom' ? 10 : v === '' ? null : +v })
                }}
              >
                <option value="">No task reminder</option>
                {[0, 5, 15, 30].map((n) => (
                  <option key={n} value={n}>
                    {n ? n + ' min before' : 'At start'}
                  </option>
                ))}
                <option value="custom">Custom</option>
              </select>
            </label>
            {custom && t.reminder !== null && (
              <label>
                Minutes before
                <input
                  type="number"
                  required
                  min={0}
                  max={1440}
                  value={t.reminder ?? ''}
                  onChange={(e) => patch({ reminder: +e.target.value })}
                />
              </label>
            )}
            {(t.reminder != null || t.fixed) && (
              <small>
                {!d.prefs.reminders ? 'Reminders are off in Settings. ' : ''}
                {limitation}
              </small>
            )}
          </>
        )}
        {(!recurring || series) && (
          <>
            <Toggle
              guide="repeat" value={days.length > 0}
              change={(b) => setDays(b ? [localDate(t.day || dayOf()).getDay()] : [])}
            >
              Repeat weekly
            </Toggle>
            {!!days.length && (
              <>
                <div className="chips weekdays">
                  {[1, 2, 3, 4, 5, 6, 0].map((n) => (
                    <button
                      type="button"
                      aria-pressed={days.includes(n)}
                      className={days.includes(n) ? 'primary' : 'outline'}
                      key={n}
                      onClick={() =>
                        setDays(days.includes(n) ? days.filter((x) => x !== n) : [...days, n])
                      }
                    >
                      {weekdays[n]}
                    </button>
                  ))}
                </div>
                <div className="grid2">
                  <label>
                    Every (weeks)
                    <input
                      type="number"
                      min={1}
                      max={52}
                      required
                      value={every || ''}
                      onChange={(e) => setEvery(+e.target.value)}
                    />
                  </label>
                  <label>
                    Until (optional)
                    <input
                      type="date"
                      min={t.day}
                      max="9999-12-31"
                      value={until}
                      onChange={(e) => setUntil(e.target.value)}
                    />
                  </label>
                </div>
              </>
            )}
          </>
        )}
        <label>
          Notes
          <textarea
            value={t.notes}
            maxLength={20000}
            placeholder="Anything to remember?"
            onChange={(e) => patch({ notes: e.target.value })}
          />
        </label>
        {t.steps.map((s, n) => (
          <div key={s.id} className="stepEdit">
            <input
              aria-label={'Step ' + (n + 1)}
              required
              maxLength={160}
              placeholder="Small step"
              value={s.title}
              onChange={(e) =>
                patch({
                  steps: t.steps.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)),
                })
              }
            />
            <input
              aria-label={'Estimate in minutes ' + (n + 1)}
              type="number"
              placeholder="Min"
              min={1}
              max={1440}
              value={s.minutes ?? ''}
              onChange={(e) =>
                patch({
                  steps: t.steps.map((x) =>
                    x.id === s.id ? { ...x, minutes: e.target.value ? +e.target.value : undefined } : x,
                  ),
                })
              }
            />
            <Move list={t.steps} index={n} change={(steps) => patch({ steps })} />
            <button
              className="icon"
              aria-label="Remove step"
              type="button"
              onClick={() => patch({ steps: t.steps.filter((x) => x.id !== s.id) })}
            >
              <Trash2 />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="link"
          data-guide="steps"
          disabled={t.steps.length >= 200}
          onClick={() => patch({ steps: [...t.steps, { title: '', id: uid(), done: false }] })}
        >
          <Plus />
          Break it down · Add a step
        </button>
        {iphone && t.steps.length < 200 && (
          <AppleHelp
            key={t.title}
            text={t.title}
            add={(title) => {
              if (!t.steps.some((x) => x.title === title))
                patch({ steps: [...t.steps, { title, id: uid(), done: false }] })
            }}
          />
        )}
        {err && <p role="alert">{err}</p>}
        <button data-guide="submitTask" disabled={recovery.submitting} className="primary">
          {item ? 'Save changes' : 'Add to plan'}
        </button>
      </form>
    </Sheet>
  )
}
