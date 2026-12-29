import { isValidElement, useState } from 'react'
import {
  Leaf,
  CalendarDays,
  NotebookPen,
  Sun,
  Heart,
  Soup,
  Settings,
  ChartNoAxesColumn,
  Plus,
} from 'lucide-react'
import {
  blank,
  mealKinds,
  mealForm,
  measures,
  type Meal,
  type Food,
  type Item,
  type Flag,
  type Task,
} from '../core/model'
import {
  meal,
  food,
  duplicate,
  saveMeal,
  totals,
  ingredients,
  option,
  visible,
  settings,
  visibility,
  optionNames,
} from '../core/nourish'
import { dayOf, clock, shift, dateLabel } from '../core/time'
import { onDay, openItem } from '../core/schedule'
import { Sheet, useApp } from './context'
import { useDraft } from './Draft'
import { Toggle } from './common'
import { Editor, Details } from './Tasks'
import { TalkButton, FoodCapture } from './Talk'
import { Trip } from './Journey'
import { LifeLink } from './Life'
import { StageLink } from './Proactive'
import { Note } from './Journal'
import { Tools } from './Intelligence'

export function Preferences({ focus = '' }: { focus?: string }) {
  const { d, save } = useApp()
  const s = settings(d)
  const keys = Object.keys(optionNames) as Flag[]
  return (
    <div className="stack">
      <small>
        Only turn on what helps. Turning an option off keeps previous entries. Food records stay
        local and are included in unencrypted backups.
      </small>
      <Toggle value={visible(d, 'meals')} change={(v) => save(visibility(d, 'meals', v))}>
        Show Nourish on Today
      </Toggle>
      {keys
        .sort((a, b) => Number(b === focus) - Number(a === focus))
        .map((k) => (
          <Toggle
            key={k}
            value={option(d, k)}
            change={(v) => save({ yours: { ...s, options: { ...s.options, [k]: v } } })}
          >
            {optionNames[k]}
          </Toggle>
        ))}
      <small>
        Reminders also require a time and reminder on the Planner activity and Reminders in
        Settings. Hiding Nourish pauses meal alerts. Hiding just its Today card leaves them alone.
      </small>
    </div>
  )
}
export function MealOptions({ focus }: { focus?: string }) {
  return (
    <Sheet title="Nourish settings">
      <Preferences focus={focus} />
    </Sheet>
  )
}
function Field({
  title,
  value,
  change,
  max = 160,
  number = false,
}: {
  title: string
  value: string
  change: (s: string) => void
  max?: number
  number?: boolean
}) {
  return (
    <label>
      {title}
      <input
        value={value}
        maxLength={max}
        inputMode={number ? 'decimal' : 'text'}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
type View = 'Mindful Eating' | 'Food & Mood' | 'Optional nutrition'
const topics: Record<View, Flag[]> = {
  'Mindful Eating': ['hunger', 'intent', 'mood', 'fullness'],
  'Food & Mood': ['mood', 'fullness', 'patterns'],
  'Optional nutrition': ['calories', 'macros', 'totals'],
}
function FieldOptions({ keys }: { keys: Flag[] }) {
  const { d, save } = useApp()
  const s = settings(d)
  return (
    <div className="stack">
      {keys.map((k) => (
        <Toggle
          key={k}
          value={option(d, k)}
          change={(on) => save({ yours: { ...s, options: { ...s.options, [k]: on } } })}
        >
          {optionNames[k]}
        </Toggle>
      ))}
    </div>
  )
}
export function FoodView({ view }: { view: View }) {
  const { d, show } = useApp()
  const [date, pick] = useState(dayOf())
  const [period, choose] = useState('Weekly')
  const nutrition = view === 'Optional nutrition',
    mindful = view === 'Mindful Eating'
  const flags = topics[view]
  const enabled = flags.some((k) => k !== 'patterns' && k !== 'totals' && option(d, k))
  const [startOpen] = useState(!enabled)
  const all = [...(d.nourish?.meals ?? [])].sort((a, b) =>
    (b.day + b.time).localeCompare(a.day + a.time),
  )
  const rows = all.filter(
    (m) =>
      period === 'All dates' ||
      (m.day <= date && m.day >= shift(date, period === 'Daily' ? 0 : -6)),
  )
  function lines(m: Meal) {
    if (nutrition) return enabled ? [...totals(d, [m]), m.nutrition].filter(Boolean) : []
    return [
      mindful && option(d, 'hunger') && m.why,
      mindful && option(d, 'hunger') && m.hunger,
      mindful && option(d, 'intent') && m.intention && 'Intentional · ' + m.intention,
      option(d, 'mood') && m.mood && 'Before · ' + m.mood,
      option(d, 'fullness') && m.after && 'After · ' + m.after,
    ].filter(Boolean)
  }
  const observations = rows.filter((m) => lines(m).length)
  const summary = nutrition && period !== 'All dates' ? totals(d, rows, true) : []
  const feelings = new Map<string, number>()
  if (!nutrition && option(d, 'patterns') && option(d, 'mood'))
    for (const m of rows) {
      const word = m.mood.trim().toLocaleLowerCase()
      if (word) feelings.set(word, (feelings.get(word) ?? 0) + 1)
    }
  const action = nutrition ? 'Enter nutrition' : mindful ? 'Add check-in' : 'Add observation'
  return (
    <Sheet title={view} wide>
      <section className="compassCard stack">
        <h3>
          {nutrition
            ? 'Your portions, your numbers'
            : mindful
              ? 'A moment to notice'
              : 'How did you feel?'}
        </h3>
        <p>
          {nutrition
            ? 'Enter values for the portion you ate. Leave anything you don’t know blank.'
            : mindful
              ? 'Choose a meal to check in before or after eating. Answer only what feels helpful.'
              : 'Choose a meal and describe how you felt before or afterward. Add notes in your own words.'}
        </p>
        {!enabled && (
          <small>
            These fields are off. Choose the fields you want below. You can still save a meal
            without them.
          </small>
        )}
        <details open={startOpen} className="stack">
          <summary>{nutrition ? 'Choose nutrition fields' : 'Choose check-in questions'}</summary>
          <FieldOptions keys={flags} />
        </details>
        <button
          className="primary"
          onClick={() => show(<LogMeal view={view} seed={{ ...meal(), day: date }} />)}
        >
          Add a new meal
        </button>
        <button className="link" onClick={() => show(<MealOptions focus={flags[0]} />)}>
          {view} preferences
        </button>
      </section>
      <div className="actions">
        {['Daily', 'Weekly', 'All dates'].map((p) => (
          <button key={p} className="outline" aria-pressed={period === p} onClick={() => choose(p)}>
            {p}
          </button>
        ))}
      </div>
      {period !== 'All dates' && (
        <label>
          {period === 'Daily' ? 'Date' : 'Week ending'}
          <input
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) pick(e.target.value)
            }}
          />
        </label>
      )}
      {summary.length > 0 && (
        <p className="compassCard">
          {period} totals · {summary.join(' · ')}
          <br />
          <small>Only values you entered are included.</small>
        </p>
      )}
      {feelings.size > 0 && (
        <p>Before eating · {[...feelings].map(([name, n]) => name + ' × ' + n).join(', ')}</p>
      )}
      {!observations.length && (
        <p>
          No {nutrition ? 'nutrition values' : mindful ? 'check-ins' : 'observations'} to show here
          yet.{' '}
          {rows.length ? 'Choose an existing meal below.' : 'Add a meal or choose another date.'}
        </p>
      )}
      {rows.map((m) => (
        <article key={m.id} className="compassCard stack">
          <strong>
            {mealTitle(m)} · {m.day} · {clock(m.time)}
          </strong>
          <small>{names(m)}</small>
          {lines(m).length > 0 && <p>{lines(m).join(' · ')}</p>}
          {!nutrition && m.notes && <p>{m.notes}</p>}
          <button className="outline" onClick={() => show(<LogMeal view={view} entry={m} />)}>
            {lines(m).length
              ? nutrition
                ? 'Edit nutrition'
                : mindful
                  ? 'Edit check-in'
                  : 'Edit observation'
              : action}
          </button>
        </article>
      ))}
    </Sheet>
  )
}

export function LogMeal({
  entry,
  seed,
  source,
  view,
  voiceDone,
}: {
  entry?: Meal
  seed?: Meal
  source?: string
  view?: View
  voiceDone?: () => void
}) {
  const { d, show, toast, returnToTour, close, replacePanel, frame } = useApp()
  const [m, set] = useState(() => entry ?? seed ?? meal())
  const [error, warn] = useState(''),
    [reading, busy] = useState(false)
  const recovery = useDraft(
    voiceDone ? 'food-voice' : 'food-' + (entry?.id ?? 'new'),
    entry?.updated ?? (voiceDone ? source : null),
    m,
    set,
    mealForm,
  )
  const patch = (p: Partial<Meal>) => {
    warn('')
    set({ ...m, ...p })
  }
  function photo(file: File) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 5000000)
      return warn('Choose a JPEG, PNG, GIF or WebP up to 5 MB.')
    const reader = new FileReader()
    busy(true)
    reader.onload = () =>
      set((x) => ({ ...x, photo: { kind: 'photo', data: String(reader.result) } }))
    reader.onerror = () => warn('Unable to open the photo.')
    reader.onloadend = () => busy(false)
    reader.readAsDataURL(file)
  }
  function check(key: 'why' | 'after' | 'hunger' | 'intention', title: string, values: string[]) {
    return (
      <label>
        {title}
        <select value={m[key]} onChange={(e) => patch({ [key]: e.target.value })}>
          <option value="">Skip</option>
          {values.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    )
  }
  const questions = (
    <>
      {' '}
      {view !== 'Food & Mood' && option(d, 'hunger') && (
        <>
          {check('why', 'What’s influencing your decision to eat right now?', [
            'Physical hunger',
            'Planned routine',
            'Comfort',
            'Stress',
            'Boredom',
            'Social time',
            'Not sure',
            'Prefer not to answer',
          ])}
          {check('hunger', 'How hungry do you feel?', [
            '1 · Not hungry',
            '2 · Slightly hungry',
            '3 · Moderately hungry',
            '4 · Very hungry',
            '5 · Extremely hungry',
          ])}
        </>
      )}
      {option(d, 'mood') && (
        <Field
          title="Mood before eating (your words)"
          value={m.mood}
          change={(mood) => patch({ mood })}
        />
      )}
      {option(d, 'fullness') &&
        check('after', 'How are you feeling now?', [
          'Satisfied',
          'Still hungry',
          'Comfortable',
          'Uncomfortable',
          'Relaxed',
          'Energized',
          'Tired',
          'Not sure',
        ])}
      {view !== 'Food & Mood' &&
        option(d, 'intent') &&
        check('intention', 'Did this feel intentional to you?', [
          'Yes',
          'Somewhat',
          'No',
          'Not sure',
          'Prefer to skip',
        ])}
    </>
  )
  const shortCheck = entry && view && view !== 'Optional nutrition'
  const saved = (d.nourish?.meals ?? []).filter((m) => m.favorite).flatMap((m) => m.foods)
  const choices = measures.filter((k) => option(d, k === 'Calories' ? 'calories' : 'macros'))
  return (
    <Sheet title={entry ? 'Edit meal' : 'Quick Add Food'} wide>
      {recovery.panel}
      {!recovery.blocked && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            try {
              const nourish = saveMeal(d, m, !!entry)
              recovery.commit(
                { nourish },
                () => {
                  toast('Meal saved on this device.')
                  voiceDone?.()
                  if (view || (isValidElement(frame?.parent) && frame.parent.type === FoodJournal))
                    close()
                  else (replacePanel ?? show)(<FoodJournal date={m.day} />)
                },
                voiceDone ? 'voice-food' : undefined,
              )
            } catch (err) {
              warn((err as Error).message)
            }
          }}
        >
          {source && (
            <aside className="compassCard">
              <strong>Review your words</strong>
              <p>{source}</p>Check the date, time and each food. Fill in any missing time. Your Talk
              It Out text is available until you finish.
            </aside>
          )}
          {(voiceDone || view) && (
            <details className="stack">
              <summary>Optional fields</summary>
              <FieldOptions
                keys={view ? topics[view] : ['calories', 'macros', 'mood', 'fullness']}
              />
            </details>
          )}
          {shortCheck ? (
            <>
              <strong>
                {mealTitle(m)} · {m.day} · {clock(m.time)}
              </strong>
              <small>{names(m)}</small>
              {questions}
            </>
          ) : (
            <>
              <div className="sevenFields">
                <label>
                  Meal category
                  <select
                    value={m.kind}
                    onChange={(e) => patch({ kind: e.target.value as Meal['kind'] })}
                  >
                    {mealKinds.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <Field
                  title="Custom label (optional)"
                  value={m.label}
                  change={(label) => patch({ label })}
                />
                <label>
                  Date
                  <input
                    type="date"
                    required
                    value={m.day}
                    onChange={(e) => patch({ day: e.target.value })}
                  />
                </label>
                <label>
                  Time
                  <input
                    type="time"
                    required
                    value={m.time}
                    onChange={(e) => patch({ time: e.target.value })}
                  />
                </label>
              </div>
              {saved.length > 0 && m.foods.length < 80 && (
                <label>
                  Use a favorite food
                  <select
                    value=""
                    onChange={(e) => {
                      const f = saved.find((x) => x.id === e.target.value)
                      if (!f) return
                      const copy = { ...f, id: food().id }
                      const first = m.foods[0]
                      patch({
                        foods:
                          m.foods.length === 1 &&
                          Object.entries(first).every(([k, v]) => k === 'id' || !v)
                            ? [copy]
                            : [...m.foods, copy],
                      })
                    }}
                  >
                    <option value="">Choose a saved portion</option>
                    {saved.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} · {f.quantity} {f.portion}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {view && view !== 'Optional nutrition' && questions}
              {m.foods.map((f, i) => {
                const edit = (p: Partial<Food>) =>
                  patch({ foods: m.foods.map((x) => (x.id === f.id ? { ...f, ...p } : x)) })
                return (
                  <fieldset className="compassCard stack" key={f.id}>
                    <legend>Food {i + 1}</legend>
                    <Field title="Food name" value={f.name} change={(name) => edit({ name })} />
                    <div className="sevenFields">
                      <Field
                        title="Quantity"
                        value={f.quantity}
                        change={(quantity) => edit({ quantity })}
                        max={40}
                      />
                      <Field
                        title="Portion description"
                        value={f.portion}
                        change={(portion) => edit({ portion })}
                      />
                      <Field
                        title="Serving size"
                        value={f.serving}
                        change={(serving) => edit({ serving })}
                      />
                      {choices.map((k) => (
                        <Field
                          key={k}
                          title={k + (k === 'Calories' ? '' : ' (g)')}
                          value={f[k]}
                          number
                          max={12}
                          change={(v) => edit({ [k]: v })}
                        />
                      ))}
                    </div>
                    {m.foods.length > 1 && (
                      <button
                        type="button"
                        className="link"
                        onClick={() => patch({ foods: m.foods.filter((x) => x !== f) })}
                      >
                        Remove food {i + 1}
                      </button>
                    )}
                  </fieldset>
                )
              })}
              <button
                className="outline"
                type="button"
                disabled={m.foods.length >= 80}
                onClick={() => patch({ foods: [...m.foods, food()] })}
              >
                Add another food
              </button>
              {choices.length > 0 && (
                <>
                  <small>
                    Enter totals for each portion. Only entered values are included.{' '}
                    {totals(d, [m]).join(' · ')}
                  </small>
                  <Field
                    title="Nutrition notes"
                    max={20000}
                    value={m.nutrition}
                    change={(nutrition) => patch({ nutrition })}
                  />
                </>
              )}
              {!view && questions}
            </>
          )}
          <label>
            Personal notes
            <textarea
              maxLength={20000}
              value={m.notes}
              onChange={(e) => patch({ notes: e.target.value })}
            />
          </label>
          {!shortCheck && (
            <>
              {!returnToTour && !m.photo && (
                <label>
                  Optional photo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) photo(f)
                    }}
                  />
                </label>
              )}
              {m.photo && (
                <>
                  <img className="mealPhoto" src={m.photo.data} alt="Meal attachment" />
                  <button
                    type="button"
                    className="link"
                    onClick={() => patch({ photo: undefined })}
                  >
                    Remove photo
                  </button>
                </>
              )}
              <Toggle value={m.favorite} change={(favorite) => patch({ favorite })}>
                Save as a favorite meal
              </Toggle>
            </>
          )}
          {error && <strong role="alert">{error}</strong>}
          <button className="primary" disabled={reading || recovery.submitting}>
            Save meal
          </button>
          <button
            type="button"
            className="outline"
            disabled={recovery.submitting}
            onClick={returnToTour ?? close}
          >
            Cancel
          </button>
          <small>Unfinished changes can be recovered as a draft.</small>
        </form>
      )}
    </Sheet>
  )
}
export function IngredientReview({ entry, task }: { entry?: Meal; task?: Task }) {
  const { d, show, save, toast, replacePanel } = useApp()
  const [rows, set] = useState(() =>
    (
      entry?.foods.map((f) => ({ name: f.name, quantity: f.quantity })) ??
      task?.steps.map((s) => ({ name: s.title, quantity: '' })) ??
      []
    ).map((f) => ({ ...f, store: '', selected: false })),
  )
  const [trip, pick] = useState(''),
    [error, warn] = useState(''),
    [busy, lock] = useState(false)
  const selected = rows.filter((r) => r.selected)
  return (
    <Sheet title="Review ingredients">
      <p>
        Choose what’s missing. Only selected names, quantities and stores go to shopping. Check for
        duplicates before saving.
      </p>
      <label>
        Shopping trip
        <select value={trip} onChange={(e) => pick(e.target.value)}>
          <option value="">New shopping trip</option>
          {d.journey.outings
            .filter((t) => t.status === 'Saved')
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
        </select>
      </label>
      {rows.map((r, i) => {
        const update = (p: Partial<typeof r>) =>
          set(rows.map((x) => (x === r ? { ...x, ...p } : x)))
        const duplicate = d.journey.outings.some(
          (t) =>
            t.status !== 'Finished' &&
            t.items?.some((a) => !a.done && a.name.toLowerCase() === r.name.trim().toLowerCase()),
        )
        return (
          <div className="compassCard stack" key={i}>
            <Toggle value={r.selected} change={(selected) => update({ selected })}>
              {r.name || 'Include ingredient'}
            </Toggle>
            {duplicate && (
              <small>Already listed in an open outing. Check whether you need more.</small>
            )}
            {r.selected && (
              <>
                <Field title="Ingredient" value={r.name} change={(name) => update({ name })} />
                <Field
                  title="Quantity"
                  value={r.quantity}
                  max={40}
                  change={(quantity) => update({ quantity })}
                />
                <Field title="Store" value={r.store} change={(store) => update({ store })} />
              </>
            )}
          </div>
        )
      })}
      <button
        className="outline"
        onClick={() => set([...rows, { name: '', store: '', quantity: '', selected: true }])}
      >
        Add ingredient
      </button>
      {error && <strong role="alert">{error}</strong>}
      <button
        className="primary"
        disabled={!selected.length || busy}
        onClick={() => {
          try {
            const patch = ingredients(
              d,
              selected.map((r) => ({ ...r, trip })),
              entry?.id,
            )
            const id = trip || patch.journey!.outings.at(-1)!.id
            lock(true)
            save(patch, () => {
              toast('Shopping list saved.')
              ;(replacePanel ?? show)(<Trip id={id} />)
            })
          } catch (e) {
            warn((e as Error).message)
          }
        }}
      >
        Confirm shopping items ({selected.length})
      </button>
    </Sheet>
  )
}
function mealTitle(m: Meal) {
  return m.label || m.kind
}
function names(m: Meal) {
  return m.foods
    .map((f) => [f.quantity, f.name, f.portion, f.serving].filter(Boolean).join(' '))
    .join(', ')
}
export function FoodJournal({ date = '' }: { date?: string }) {
  const { d, show, save, confirm, toast } = useApp()
  const [day, set] = useState(date),
    [star, filter] = useState(false)
  const meals = (d.nourish?.meals ?? [])
    .filter((m) => (!day || day === m.day) && (!star || m.favorite))
    .sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time))
  return (
    <Sheet title="Food Journal">
      <button className="primary" onClick={() => show(<LogMeal />)}>
        Quick Add Food
      </button>
      <label>
        Filter by date
        <input type="date" value={day} onChange={(e) => set(e.target.value)} />
      </label>
      <button
        className="link"
        onClick={() => {
          set('')
          filter(false)
        }}
      >
        All dates
      </button>
      <Toggle
        value={star}
        change={(v) => {
          filter(v)
          set('')
        }}
      >
        Favorite meals only
      </Toggle>
      {!meals.length && <p>No entries here yet. Add a meal or try another date.</p>}
      {meals.map((m) => (
        <article key={m.id} className="stack compassCard">
          <strong>
            {mealTitle(m)} · {clock(m.time)}
          </strong>
          <small>
            {m.day}
            {m.favorite ? ' · Favorite' : ''}
          </small>
          <p>{names(m)}</p>
          {m.photo && <img alt="Meal attachment" className="mealPhoto" src={m.photo.data} />}
          <small>
            {[
              ...totals(d, [m]),
              (option(d, 'calories') || option(d, 'macros')) && m.nutrition,
              option(d, 'hunger') && m.why,
              option(d, 'hunger') && m.hunger,
              option(d, 'mood') && m.mood,
              option(d, 'fullness') && m.after,
              option(d, 'intent') && m.intention,
            ]
              .filter(Boolean)
              .join(' · ')}
          </small>
          {m.notes && <p>{m.notes}</p>}
          <div className="sevenFields">
            <button className="outline" onClick={() => show(<LogMeal entry={m} />)}>
              Edit meal
            </button>
            <button className="outline" onClick={() => show(<LogMeal seed={duplicate(m)} />)}>
              Duplicate meal
            </button>
          </div>
          {option(d, 'ingredients') && visible(d, 'errands') && (
            <button className="outline" onClick={() => show(<IngredientReview entry={m} />)}>
              Review ingredients for shopping
            </button>
          )}
          {m.trip && visible(d, 'errands') && d.journey.outings.some((t) => t.id === m.trip) && (
            <button className="link" onClick={() => show(<Trip id={m.trip!} />)}>
              View linked outing
            </button>
          )}
          <button
            className="link red"
            onClick={() =>
              confirm({
                title: 'Delete this meal?',
                message:
                  mealTitle(m) +
                  ' · ' +
                  m.day +
                  ' · ' +
                  clock(m.time) +
                  '. The shopping list and Planner stay unchanged.',
                danger: true,
                accept: 'Delete meal',
                action: () =>
                  save(
                    {
                      nourish: { version: 1, meals: d.nourish!.meals.filter((x) => x.id !== m.id) },
                    },
                    () => toast('Meal removed.'),
                  ),
              })
            }
          >
            Delete entry
          </button>
        </article>
      ))}
    </Sheet>
  )
}
export function MealActions({ item }: { item: Item }) {
  const { d, show } = useApp()
  const recorded = d.nourish?.meals.find((m) => m.plan === item.key)
  return (
    <>
      <button
        className="primary"
        onClick={() =>
          show(
            recorded ? (
              <LogMeal entry={recorded} />
            ) : (
              <LogMeal seed={{ ...meal(item.task.meal), plan: item.key, day: item.task.day }} />
            ),
          )
        }
      >
        {recorded ? 'Review recorded meal' : 'Log this meal'}
      </button>
      {option(d, 'ingredients') && visible(d, 'errands') && (
        <button className="outline" onClick={() => show(<IngredientReview task={item.task} />)}>
          Review ingredients for shopping
        </button>
      )}
    </>
  )
}
export function MealNotice({ item, id }: { item: Item; id: string }) {
  const { show, d, save, toast } = useApp()
  const mark = () => d.notices.map((n) => (n.id === id ? { ...n, read: true } : n))
  return (
    <div className="stack">
      <NourishLink />
      <MealActions item={item} />
      <div className="sevenFields">
        <button
          className="outline"
          onClick={() => {
            const mealSnooze = Date.now() + 600000
            save({ notices: mark().map((n) => (n.id === id ? { ...n, mealSnooze } : n)) }, () =>
              toast('Reminder snoozed for 10 minutes. Your plan is unchanged.'),
            )
          }}
        >
          Snooze 10 min
        </button>
        <button className="outline" onClick={() => save({ notices: mark() })}>
          Skip reminder
        </button>
        <button className="outline" onClick={() => show(<Editor item={item} />)}>
          Reschedule
        </button>
        <button
          className="outline"
          onClick={() =>
            show(<MealOptions focus={item.task.meal === 'Snack' ? 'snackAlerts' : 'mealAlerts'} />)
          }
        >
          Reminder options
        </button>
      </div>
    </div>
  )
}
export function ScheduleMeal({ day = dayOf() }: { day?: string }) {
  const { show, d } = useApp()
  const [kind, set] = useState<Meal['kind']>('Lunch')
  return (
    <Sheet title="Meal Schedule">
      <label>
        Occasion
        <select value={kind} onChange={(e) => set(e.target.value as Meal['kind'])}>
          {mealKinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <p>
        Choose a start and duration for a flexible window or use Anytime. Select Repeat weekly to
        choose weekdays. Add one ingredient per step for shopping review.
      </p>
      <button
        className="primary"
        onClick={() => show(<Editor draft={{ ...blank(day), title: kind, meal: kind }} />)}
      >
        Plan in Planner
      </button>
      <small>
        {d.prefs.reminders && option(d, kind === 'Snack' ? 'snackAlerts' : 'mealAlerts')
          ? 'Select a task reminder when scheduling.'
          : 'Meal alerts are paused. Check Nourish settings and Settings → Reminders.'}{' '}
        Web reminders depend on the app being open. Quiet hours apply.
      </small>
      <button className="outline" onClick={() => show(<MealOptions focus="mealAlerts" />)}>
        Reminder options
      </button>
      <Planned day={day} count={14} />
    </Sheet>
  )
}
function Planned({ day, count }: { day: string; count: number }) {
  const { d, show } = useApp()
  const items = Array.from({ length: count }, (_, i) => shift(day, i)).flatMap((x) =>
    onDay(d, x)
      .filter((i) => i.task.meal && openItem(i))
      .sort((a, b) => (a.task.time ?? 'z').localeCompare(b.task.time ?? 'z')),
  )
  return (
    <>
      <h3>Planned · next {count} days</h3>
      {!items.length && <small>No meals planned in this window.</small>}
      {items.map((i) => (
        <button className="lifeDoor" key={i.key} onClick={() => show(<Details item={i} />)}>
          <CalendarDays />
          <span>
            <strong>{i.task.title}</strong>
            <small>
              {i.task.day} · {i.task.time ? clock(i.task.time) : 'Anytime'} · {i.task.minutes} min
            </small>
          </span>
        </button>
      ))}
    </>
  )
}
export function MealSummary({ weekly = true }: { weekly?: boolean }) {
  const { d, show } = useApp()
  const [end, select] = useState(dayOf()),
    [week, set] = useState(weekly)
  const days = Array.from({ length: week ? 7 : 1 }, (_, i) => shift(end, i - (week ? 6 : 0)))
  const rows = (d.nourish?.meals ?? []).filter((m) => days.includes(m.day))
  const plans = days.flatMap((day) =>
    onDay(d, day).filter((i) => i.task.meal && i.status !== 'Skipped'),
  )
  const frequency = (items: string[]) => {
    const counts = new Map<string, number>()
    for (const name of items) if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
    return [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, n]) => name + ' × ' + n)
      .join(', ')
  }
  return (
    <Sheet title="Nourish Insights">
      <div className="sevenFields">
        {['Daily', 'Weekly'].map((x, i) => (
          <button className="outline" aria-pressed={week === !!i} key={x} onClick={() => set(!!i)}>
            {x}
          </button>
        ))}
      </div>
      <label>
        {week ? 'Week ending' : 'Date'}
        <input
          type="date"
          value={end}
          onChange={(e) => {
            if (e.target.value) select(e.target.value)
          }}
        />
      </label>
      <article className="compassCard stack">
        <h3>
          {rows.length} recorded · {plans.length} planned
        </h3>
        <p>
          {rows.filter((m) => m.kind === 'Snack').length} snacks ·{' '}
          {new Set(rows.map((m) => m.day)).size} days with entries
        </p>
        {option(d, 'patterns') && (
          <>
            <p>
              Recorded hours ·{' '}
              {frequency(rows.map((m) => clock(m.time.slice(0, 2) + ':00'))) || 'No entries'}
            </p>
            <p>
              Planned times ·{' '}
              {frequency(plans.map((i) => (i.task.time ? clock(i.task.time) : 'Anytime'))) ||
                'None planned'}
            </p>
            <p>
              Foods · {frequency(rows.flatMap((m) => m.foods.map((f) => f.name))) || 'No entries'}
            </p>
          </>
        )}
        {option(d, 'mood') && option(d, 'patterns') && (
          <p>Feelings you recorded · {frequency(rows.map((m) => m.mood)) || 'None entered'}</p>
        )}
        {totals(d, rows, true).length > 0 && (
          <p>Entered values only · {totals(d, rows, true).join(' · ')}</p>
        )}
        <small>{rows.filter((m) => m.favorite).length} favorite meals in this period</small>
      </article>
      {rows.map((m) => (
        <button className="outline" key={m.id} onClick={() => show(<FoodJournal date={m.day} />)}>
          {m.day} · {mealTitle(m)} {option(d, 'mood') && m.mood} {m.notes}
        </button>
      ))}
      <button className="link" onClick={() => show(<MealOptions />)}>
        Choose what to show
      </button>
    </Sheet>
  )
}
export function NourishLink({ today = false }: { today?: boolean }) {
  const { d, show } = useApp()
  if (!visible(d, 'nourish')) return null
  const rows = d.nourish?.meals.filter((m) => m.day === dayOf()) ?? []
  return (
    <button className={today ? 'card lifeDoor' : 'outline'} onClick={() => show(<Nourish />)}>
      <Leaf />
      <span>
        Nourish
        {today && (
          <small>
            {rows.length} recorded today {option(d, 'todayFood') && rows.map(names).join(' · ')}
          </small>
        )}
      </span>
    </button>
  )
}
export function Nourish() {
  const { show, d } = useApp()
  const today = dayOf(),
    rows = d.nourish?.meals.filter((m) => m.day === today) ?? []
  return (
    <Sheet title="Nourish" wide>
      <div className="mealHead stack">
        <Leaf />
        <h3>Meals, Routines &amp; Mindful Eating</h3>
        <small>
          {dateLabel(today)} · {rows.length} recorded
        </small>
        <button className="gold" onClick={() => show(<LogMeal />)}>
          <Plus />
          Quick Add Food
        </button>
      </div>
      <div className="sevenFields">
        <button className="outline" onClick={() => show(<ScheduleMeal />)}>
          <CalendarDays />
          Meal Schedule
        </button>
        <button className="outline" onClick={() => show(<FoodJournal />)}>
          <NotebookPen />
          Food Journal
        </button>
        <button className="outline" onClick={() => show(<LogMeal seed={meal('Snack')} />)}>
          <Soup />
          Log a snack
        </button>
        <button className="outline" onClick={() => show(<MealSummary />)}>
          <ChartNoAxesColumn />
          Weekly Overview
        </button>
      </div>
      <button className="outline" onClick={() => show(<FoodCapture />)}>
        Voice Food Logging
      </button>
      <h3>Recorded today</h3>
      {!rows.length && (
        <small>Nothing recorded yet. Start with a meal or a snack whenever you like.</small>
      )}
      {rows
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((m) => (
          <button className="lifeDoor" key={m.id} onClick={() => show(<LogMeal entry={m} />)}>
            <Sun />
            <span>
              <strong>
                {mealTitle(m)} · {clock(m.time)}
              </strong>
              <small>{names(m)}</small>
            </span>
          </button>
        ))}
      <Planned day={today} count={7} />
      <div className="sevenFields">
        <button className="outline" onClick={() => show(<FoodView view="Mindful Eating" />)}>
          <Heart />
          Mindful Eating
        </button>
        <button className="outline" onClick={() => show(<FoodView view="Food & Mood" />)}>
          Food &amp; Mood
        </button>
        <button className="outline" onClick={() => show(<FoodView view="Optional nutrition" />)}>
          Optional nutrition
        </button>
        <button className="outline" onClick={() => show(<MealOptions />)}>
          <Settings />
          Nourish settings
        </button>
      </div>
      <details className="stack">
        <summary>Connect your tools</summary>
        <div className="stack">
          <small>
            Plan a meal first. Use What-If Machine to check your time and Mission Ready for
            preparation. Try a lunch routine or record an experiment.
          </small>
          <TalkButton />
          {visible(d, 'dump') && (
            <button className="outline" onClick={() => show(<Note capture />)}>
              Brain Dump
            </button>
          )}
          <LifeLink tool="routines" />
          <LifeLink tool="lab" />
          <StageLink tool="ready" />
          <StageLink tool="stuck" />
          <StageLink tool="whatif" />
          <Tools only="playbook" />
        </div>
      </details>
    </Sheet>
  )
}

Nourish.flow = true

FoodJournal.flow = true

MealSummary.flow = true

ScheduleMeal.flow = true

LogMeal.flow = true

FoodView.flow = true
