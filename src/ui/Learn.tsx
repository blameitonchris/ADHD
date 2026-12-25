import {DestinationEditor} from './IPhone'
import { Talk } from './Talk'
import { talkSearch, glanceSearch } from './chapters'
import { sampleDay, SevenPractice } from './SevenPractice'
import { dinnerData } from './practiceData'
import { Sheet } from './context'
import { StagePanel, StageLink, tools } from './Proactive'
import { BridgeLink } from './Intelligence'
import { useState } from 'react'
import {
  Compass,
  BookOpen,
  Route,
  ChevronRight,
  CheckCircle2,
  Search,
  Sparkles,
  Play,
  Sun,
  CalendarDays,
  ShoppingBag,
  Timer,
  Flag,
  Feather,
  Leaf,
  Heart,
  ChartNoAxesColumn,
  Settings,
} from 'lucide-react'
import { C, useApp } from './context'
import { Finder } from './Discover'
import { chapters, allSteps, type Step } from './chapters'
import { useGuide } from './useGuide'
import { PracticeSession } from './PracticeSession'
import { Spotlight } from './Spotlight'
import { Errands, Journey, Trip, TripForm } from './Journey'
import { Hub } from './Life'
import { Editor } from './Tasks'
import { Actions } from './Everyday'
import { ProjectForm } from './Projects'
import { Quick } from './Focus'
import { stores, example } from './practiceData'
const icons = [
  Sun,
  CalendarDays,
  ShoppingBag,
  Timer,
  Flag,
  Feather,
  Leaf,
  Heart,
  ChartNoAxesColumn,
  Settings,
]
const questions = [
  [
    'Where is my unfinished capture?',
    'Reopen Today → Quick actions → Talk It Out. Drafts are local. Approved notes go to Brain Dump, tasks to Planner, and groceries to Smart Errand Bundling → Saved outings.',
  ],
  [
    'Can I speak privately?',
    'Type for offline processing. Speak on device requires a local language pack. Otherwise review the external processing notice or choose Keep typing. A voice note stores audio only.',
  ],
  [
    'Can I put this on my home screen?',
    'See Settings → On your phone. Use Settings → Always in View for startup and privacy. Shortcuts vary by device. This web app has no native Lock Screen widget.',
  ],
  [
    'How do I create a task?',
    'Open Planner → Add task, enter a name and minutes, then choose Add to plan. Wait for confirmation.',
  ],
  [
    'Where did my saved shopping trip go?',
    'Planner → Smart Errand Bundling → Saved outings. Look for Resume shopping trip if unfinished. Check the browser or Home Screen icon you used originally.',
  ],
  [
    'How do I change my schedule?',
    'Open an activity in Planner to edit it. For a larger change, try Reset my day on Today and review before accepting.',
  ],
  ['How do I start a timer?', 'Open Focus → Quick focus, choose minutes and tap Start focus.'],
  [
    'How do I create a project?',
    'Choose Planner → Projects → New project. Give it a title and save.',
  ],
  [
    'How do I back up my information?',
    'Open Settings → Export backup. Keep the downloaded file private. Export before replacing or moving your library.',
  ],
  [
    'Does the app work offline?',
    'Load it online first, then try reopening in the same browser offline. Your library stays on this device.',
  ],
  [
    'Why did I miss a reminder?',
    'Check permissions, quiet times and the bell. Phones may delay reminders while locked, asleep or when the app is closed.',
  ],
]
const extras = [
  ['Reminders', 'bell alerts notifications', 'reminders'],
  ['Backups', 'export restore privacy', 'export'],
  ['Schedule', 'calendar day week', 'Week'],
  ['Rest and breaks', 'timer', 'focus'],
  ['Projects', 'goals milestones', 'projects'],
  ['Journal', 'writing diary', 'dump'],
  ['Relationships', 'friends contact', 'people'],
  ['Shopping', 'outings grocery', 'errands'],
  ['Focus Rescue', 'distraction', 'rescue'],
  ['Life Balance Garden', 'growth', 'garden'],
]
export function Learn() {
  const { show, go, d } = useApp()
  const { progress, start, chapter } = useGuide()
  const [browse, setBrowse] = useState(false),
    [q, search] = useState(''),
    [hands, toggle] = useState(progress.hands)
  const query = q.trim().toLowerCase()
  const matches = allSteps.filter(
    (s) =>
      (s.target === 'talk' && talkSearch.includes(query)) ||
      (s.target === 'glance' && glanceSearch.includes(query)) ||
      (s.panel === 'dinner' &&
        [
          'connected',
          'from obstacle to progress',
          'dinner',
          'spaghetti',
          'pasta sauce',
          'grocery trip',
          'how your tools work together',
        ].some((x) => x.includes(query))) ||
      [
        ...(tools.find((t) => t[0] === s.target)?.slice(3) ?? []),
        s.title,
        s.copy,
        s.page,
        s.more,
        ...extras.filter((x) => x[2] === s.target).flat(),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
  )
  function open(s: Step) {
    if (s.target === 'talk' || s.panel === 'talk7' || s.panel === 'review7') return show(<Talk />)
    if (s.panel === 'privacy7') return go('Settings')
    if (s.target === 'glance' || s.panel === 'view7') return go('At a Glance')
    const tool = tools.find((t) => t[0] === s.target)
    if (tool) {
      if (d.proactive?.hidden.includes(tool[0])) go('Settings')
      else show(<StagePanel tool={tool[0]} />)
      return
    }
    if (s.panel === 'dinner') {
      go('Planner')
      if (s.target === 'supply') show(<Errands />)
      else if (s.target === 'checkReady') show(<StagePanel tool="ready" />)
      else
        requestAnimationFrame(() =>
          document.querySelector<HTMLButtonElement>('[data-guide="projects"]')?.click(),
        )
      return
    }

    if (
      [...d.companion.disabled, ...d.journey.disabled, ...d.life.disabled].some(
        (k) => k === s.target,
      ) ||
      (['shops', 'tripForm', 'list'].includes(s.panel ?? '') &&
        d.journey.disabled.includes('errands'))
    ) {
      go('Settings')
      return
    }
    if (s.page === 'Insights' && !d.prefs.insights) {
      go('Settings')
      return
    }
    go(s.page)
    if (s.target === 'errands') {
      if (d.journey.disabled.includes('errands')) go('Settings')
      else show(<Errands />)
      return
    }
    if (s.panel === 'life') show(<Hub />)
    else if (s.panel === 'journey') show(<Journey />)
    else if (s.panel === 'actions') show(<Actions />)
    else if(s.panel==='appleStop')show(<Errands/>)
    else if (s.panel === 'shops' || s.panel === 'list' || s.panel === 'tripForm') show(<Errands />)
    else if (s.panel === 'timer') show(<Quick />)
    else if (s.panel === 'editor') show(<Editor />)
    else if (s.panel === 'projects' || s.target === 'projects') {
      requestAnimationFrame(() =>
        document.querySelector<HTMLButtonElement>('[data-guide="projects"]')?.click(),
      )
    } else if (s.panel === 'projectForm') show(<ProjectForm />)
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>('[data-guide="' + s.target + '"]')
      el?.scrollIntoView({ block: 'center' })
      el?.focus({ preventScroll: true })
    })
  }
  const jump = (id: string) => {
    if (id === 'featureList') setBrowse(true)
    const el = document.getElementById(id)
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'start' })
  }
  return (
    <div className="learn stack">
      <div className="learnHero">
        <div className="learnTag">
          <Compass /> Show Me Around
        </div>
        <h1>Find your direction</h1>
        <p>
          <strong>All Days Have Direction</strong> is a daily planner, focus timer, and journal for
          people who want a little help starting tasks, finding their place after interruptions, and
          adjusting plans as the day changes.
        </p>
        {progress.finished && (
          <div className="row">
            <CheckCircle2 />{' '}
            {progress.path === 'quick'
              ? 'Quick Tour'
              : progress.path === 'complete'
                ? 'Complete Guided Tour'
                : progress.path === 'thought'
                  ? 'From Thought to Action'
                  : progress.path === 'talk'
                    ? 'Talk It Out'
                    : progress.path === 'glance'
                      ? 'Always in View'
                      : chapter.name}{' '}
            complete
          </div>
        )}
        {d.learn && !progress.finished && (
          <button className="gold" onClick={() => start(progress.path, progress.step, hands)}>
            <Play />
            Continue My Tour · Step {progress.step + 1}
          </button>
        )}
        <div className="actions">
          <button
            className={d.learn && !progress.finished ? 'outline' : 'gold'}
            onClick={() => start('quick', 0, hands)}
          >
            <Compass />
            Quick Tour
          </button>
          <button className="outline" onClick={() => start('complete', 0, hands)}>
            <Route />
            Complete Guided Tour
          </button>
        </div>
        <label className="row">
          <input type="checkbox" checked={hands} onChange={(e) => toggle(e.target.checked)} />
          Hands-on practice
        </label>
        <small>
          {hands
            ? 'Tap a highlight to try it. Return to the same step, then choose Next. Practice changes are discarded.'
            : 'Follow the spotlight with Next. Practice is optional.'}
        </small>
      </div>
      <section className="compassCard stack">
        <h2>
          {progress.finished && ['connected', 'complete'].includes(progress.path)
            ? 'One obstacle. Five tools. A clear path forward.'
            : 'From Obstacle to Progress'}
        </h2>
        <p>
          You’re making spaghetti for dinner. You have the pasta, but you’re out of sauce. Here’s
          how to get what you need and pick up where you left off.
        </p>
        {progress.finished && ['connected', 'complete'].includes(progress.path) && (
          <p>You’ve got the sauce. Now you know exactly where to start cooking.</p>
        )}
        <ol className="pathSteps">
          {[
            'Friction Detective — Spot what’s missing',
            'Smart Errand Bundling — Put sauce on your grocery list',
            'What-If Machine — Find time to shop before dinner',
            'Mission Ready — Check that you have everything',
            'Memory Bridge — See what to cook next',
          ].map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
        <button className="primary" onClick={() => start('connected', 0, true)}>
          <Route />
          Try the connected walkthrough
        </button>
        <small>
          Tap the gold outline to practice. Each step starts fresh. Nothing is added to your own
          lists.
        </small>
        <details>
          <summary>More ways to connect tools</summary>
          <p>
            Overwhelmed? Choose Help Me Get Unstuck, break the task into steps, then start small in
            Momentum Mode.
          </p>
          <p>
            Running late? Check Time budget, compare openings in What-If Machine and use Reset my
            day to rearrange more activities.
          </p>
          <p>
            Appointment coming up? Choose a timed task in Mission Ready. Add the appointment steps
            and turn on a preparation reminder.
          </p>
          <p>
            Returning to a goal? Read Memory Bridge, check Adventure Map and record progress in
            Little Wins Vault.
          </p>
        </details>
      </section>
      <div className="learnLinks">
        <button className="outline" onClick={() => jump('chapterList')}>
          <BookOpen />
          Browse chapters
        </button>
        <button className="outline" onClick={() => show(<Finder />)}>
          <Sparkles />
          What's New
        </button>
        <button className="outline" onClick={() => jump('helpSearch')}>
          <Search />
          Search for help
        </button>
        <button
          className="outline"
          onClick={() => {
            search('')
            jump('featureList')
          }}
        >
          <Compass />
          Explore all features
        </button>
      </div>
      <section className="card stack">
        <h2>Find a feature</h2>
        <input
          id="helpSearch"
          type="search"
          aria-label="Search for help"
          placeholder="Try shopping, backups or rest"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <details
          id="featureList"
          open={browse || !!query}
          tabIndex={-1}
          onClick={(e) => {
            if (e.target === e.currentTarget.querySelector('summary')) {
              e.preventDefault()
              setBrowse(!query && !browse)
              search('')
            }
          }}
        >
          <summary>
            {query ? matches.length + ' matches · Clear search' : 'Explore all features'}
          </summary>
          {!matches.length && <p>Try a shorter word or browse by chapter below.</p>}
          {matches.map((s) => {
            const c = chapters.find((c) => c.steps.includes(s))!
            return (
              <div className="learnResult" key={s.page + s.title}>
                <strong>{s.title}</strong>
                <div className="actions">
                  <button className="link" onClick={() => open(s)}>
                    Open {s.page}
                  </button>
                  <button
                    className="outline"
                    onClick={() => start(c.id, c.steps.indexOf(s), hands)}
                  >
                    Guide me
                  </button>
                </div>
              </div>
            )
          })}
        </details>
      </section>
      <section className="card stack">
        <h2>From Thought to Action</h2>
        <p>
          Plan a call and pick up apples. See where your next task appears without changing your
          day.
        </p>
        <button className="primary" onClick={() => start('thought', 0, true)}>
          Try From Thought to Action
        </button>
        <div className="actions">
          <button className="outline" onClick={() => start('talk', 0, true)}>
            Learn Talk It Out
          </button>
          <button className="outline" onClick={() => start('glance', 0, true)}>
            Learn Always in View
          </button>
        </div>
      </section>
      <h2 id="chapterList" tabIndex={-1}>
        Tutorial chapters
      </h2>
      <div className="learnChapters">
        {chapters.map((c, i) => {
          const Icon = icons[i] ?? (i === 10 ? Sparkles : Route)
          return (
            <button className="lifeDoor" key={c.id} onClick={() => start(c.id, 0, hands)}>
              <Icon />
              <span>
                <small>
                  Chapter {i + 1} · {c.steps.length} steps
                </small>
                <strong>{c.name}</strong>
              </span>
              {progress.done.includes(c.id) ? (
                <CheckCircle2 aria-label="Completed" />
              ) : (
                <ChevronRight />
              )}
            </button>
          )
        })}
      </div>
      <section className="card stack">
        <h2>Common questions</h2>
        {questions.map(([title, answer]) => (
          <details key={title}>
            <summary>{title}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
    </div>
  )
}

function Practice({ step }: { step: Step }) {
  const app = useApp()
  const { d } = app
  const panel = step.panel
  const [outing, change] = useState(example)
  const simulated = panel?.endsWith('7')
    ? sampleDay()
    : panel === 'dinner'
      ? dinnerData(step.target === 'checkReady', step.target === 'whatif')
      : {
          ...d,
          drafts: [],
          journey: { ...d.journey, errands: stores, outings: [outing] },
        }
  const noop = () => {}
  return (
    <C.Provider
      value={{
        ...app,
        d: simulated,
        save: (patch) => {
          const trip = patch.journey?.outings[0]
          if (trip?.id === example.id) change(trip)
        },
        start: noop,
        show: noop,
        confirm: noop,
        prefs: noop,
        status: 'Practice · No changes to your library',
        draftError: '',
      }}
    >
      {panel==='appleStop'?<DestinationEditor practice stop={stores[0]} outing={example.id}/>:panel?.endsWith('7') ? (
        <SevenPractice key={step.target} step={step} />
      ) : panel === 'dinner' ? (
        step.target === 'supply' ? (
          <StagePanel tool="stuck" subject="dinner" supplyExample />
        ) : step.target === 'checkReady' ? (
          <StagePanel tool="ready" subject="dinner" />
        ) : (
          <Sheet
            title={step.target === 'whatif' ? 'Example · Grocery trip' : 'Example · Make spaghetti'}
          >
            {step.target === 'resumeDinner' ? (
              <BridgeLink project={simulated.projects[0]} />
            ) : (
              <StageLink
                tool={step.target}
                subject={step.target === 'whatif' ? 'example' : 'dinner'}
              />
            )}
          </Sheet>
        )
      ) : panel === 'shops' ? (
        <Errands />
      ) : panel === 'tripForm' ? (
        <TripForm outing={example} />
      ) : panel === 'list' ? (
        <Trip id={example.id} />
      ) : panel === 'editor' ? (
        <Editor />
      ) : panel === 'projectForm' ? (
        <ProjectForm />
      ) : panel === 'life' ? (
        <Hub />
      ) : panel === 'journey' ? (
        <Journey />
      ) : panel === 'actions' ? (
        <Actions />
      ) : panel === 'timer' ? (
        <Quick />
      ) : null}
    </C.Provider>
  )
}
export function Tour() {
  const [trying, setTrying] = useState(false)
  const { step } = useGuide()
  const { d } = useApp()
  const hidden =
    (step.page === 'Insights' && !d.prefs.insights) ||
    (['shops', 'tripForm', 'list'].includes(step.panel ?? '') &&
      d.journey.disabled.includes('errands'))
  return (
    <>
      {trying ? (
        <PracticeSession step={step} exit={() => setTrying(false)} />
      ) : (
        <>
          {!hidden && <Practice step={step} />}
          <Spotlight hidden={hidden} practice={() => setTrying(true)} />
        </>
      )}
    </>
  )
}
