import { Note } from './Journal'
import { Thoughts } from './Everyday'
import {QuickPreview, QuickPanel} from './QuickPreview'
import {destination10} from './Stage10'
import {visible} from '../core/nourish'
import {search10} from './chapters'
import { iphone } from '../core/device'
import { DestinationEditor } from './IPhone'
import { Talk } from './Talk'
import { search9,search8, appleSearch, talkSearch, glanceSearch } from './chapters'
import { sampleDay, SevenPractice } from './SevenPractice'
import { dinnerData } from './practiceData'
import { Sheet } from './context'
import { StagePanel, StageLink, tools } from './Proactive'
import { BridgeLink } from './Intelligence'
import { useState, useLayoutEffect, useRef } from 'react'
import {
  Smartphone,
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
import { chapters, allSteps, completeSteps, quick, type Step } from './chapters'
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
  ['How does the Complete Guided Tour work?', 'Learn Today, Planner, Focus, Journal, Insights and Settings in order with example data. Choose Back to revisit a lesson or Pause to continue later. For a single topic choose Browse chapters. Real-World Walkthroughs connect several tools in one example.'],
  ['How do I try the Quick Tour?', 'Follow the examples with Next and Back. Preview buttons open practice only. Choose Return to tour to continue. Pause to save your place, then reopen Show Me Around and choose Continue My Tour.'],
 ['How do I log a meal by voice?', 'Choose Nourish → Voice Food Logging. Speak with permission or type what you ate. Review my words shows a proposal. Check the foods, portions and time before Save meal. Reopen Voice Food Logging for interrupted drafts.'],
 ['How do I add a feeling to a meal?', 'Choose Food & Mood or Mindful Eating in Nourish. Select the prompts you want and choose a meal. Optional nutrition has its own meal list and manual fields.'],
 ['How do layouts work?', 'In Make ADHD Yours, choose Suggested layouts. Preview the changes and apply or cancel. You can undo before leaving the panel.'],
  ['How do I hide or restore a tool?', 'Open Settings → Make ADHD Yours. Choose Today Dashboard for Energy Check-in or expand a tool group. Turning a switch off keeps your records.'],
  ['Where do meal records go?', 'Open Journal → Food Journal. Local backups include private notes, optional photos and moods without encryption. Store them privately. Only send selected ingredients to shopping.'],
  ['How do I plan lunch?', 'Choose Planner → Meal Schedule. For a reminder, enable Reminders in Settings, allow meal alerts in Nourish settings and choose a time and reminder on lunch. Keep the web app open.'],
  [
    'Where is my unfinished capture?',
    'Reopen Today → Quick actions → Talk It Out. Drafts are local. If locking the phone or switching apps interrupted Speak, check the last words and tap Speak to append more. Wait for “Draft saved on this device” before leaving. Approved notes go to Brain Dump, tasks to Planner, and groceries to Smart Errand Bundling → Saved outings.',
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
  ['How do I create a project?', 'Choose Planner → Projects → New project. Give it a title and save.'],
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
  const query = q.trim().toLowerCase().replaceAll("’", "'")
  const courseMatches = query ? completeSteps.filter(s =>
    s.title.toLowerCase().replaceAll("’", "'").includes(query) &&
    !allSteps.some(original => original.title === s.title)
  ) : []
  const matches = allSteps.filter(
    (s) =>
      (chapters.some((c) => ['premium', 'siri'].includes(c.id) && c.steps.includes(s)) &&
        appleSearch[s.target]?.includes(query.replaceAll('’', "'"))) ||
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
        search10[s.title],search8[s.target],search9[s.target],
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
    if(s.target.endsWith('10'))return show(destination10(d,s.title,s.target==='yours10'))
    if((s.target==='groceries9'&&!visible(d,'talk'))||!visible(d,s.target)||s.target.endsWith('9')&&!visible(d,'voice'))return go('Settings')
    if (s.target==='check-product01'&&!d.journey.disabled.includes('errands'))return show(<Errands/>)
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
      [...d.companion.disabled, ...d.journey.disabled, ...d.life.disabled].some((k) => k === s.target) ||
      (['shops', 'tripForm', 'list'].includes(s.panel ?? '') && d.journey.disabled.includes('errands'))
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
    else if (s.panel === 'appleStop') show(<Errands />)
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
        <p>Quick Tour covers the essentials in 20 steps. The Complete Guided Tour takes you through Today, Planner, Focus, Journal, Insights and Settings with safe examples.</p>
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
        {progress.previousGuide && (
          <button className="outline" onClick={() => {
            const previous = progress.previousGuide!
            start(previous.path, previous.step, previous.hands ?? hands)
          }}>
            Resume previous guide · Step {progress.previousGuide.step + 1}
          </button>
        )}
        <small>Quick Tour · {quick.length} guided steps. Explore at your own pace.</small>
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
            {progress.path === 'complete' && d.learn ? 'Restart Complete Guided Tour' : 'Complete Guided Tour'}
          </button>
          <button className="outline" onClick={() => show(<Finder />)}>
            <Sparkles />
            What's New
          </button>
        </div>
        <label className="row">
          <input type="checkbox" checked={hands} onChange={(e) => toggle(e.target.checked)} />
          Hands-on practice
        </label>
        <small>
          {hands
            ? 'In detailed guides, tap a highlight to practice. Return to the same step, then choose Next. Practice changes are discarded.'
            : 'Follow the spotlight with Next. Practice is optional.'}
        </small>
      </div>
      <section className="compassCard stack" aria-labelledby="iphone-guide">
        <small className="row"><Smartphone aria-hidden /> iPhone setup</small>
        <h2 id="iphone-guide">Get started on iPhone</h2>
        {!iphone && (
          <>
            <p>
              Open this site in Safari, tap Share, then Add to Home Screen. If you see Open as Web
              App, turn it on. Tap Add and use the new icon to open your planner.
            </p>
            <small>
              This adds a shortcut to the web app. The features below need the separate iPhone app,
              still in testing. It has its own library. Back up your plans in Settings → Export backup
              before switching.
            </small>
          </>
        )}
        <details open={iphone}>
          <summary>Set up the iPhone app</summary>
          <p>
            In the iPhone app, open Settings → iPhone Features &amp; Permissions. Choose only the
            features you want. Availability depends on your iPhone and iOS version.
          </p>
          <details>
            <summary>Home Screen and Lock Screen widgets</summary>
            <p>
              Turn on Share a summary with widgets. Choose Only show times in widgets for more privacy.
              Hold an empty spot on the Home Screen, choose Edit → Add Widget and search for Direction.
              For the Lock Screen, hold it, tap Customize → Lock Screen, then tap the widget area below the clock.
            </p>
          </details>
          <details>
            <summary>Focus timer and Dynamic Island</summary>
            <p>
              Turn on Show focus as a Live Activity. Start a timer in Focus and lock your phone to
              see the countdown. On supported phones it also appears in Dynamic Island. Return to
              Focus to pause or finish.
            </p>
          </details>
          <details>
            <summary>Siri and Shortcuts</summary>
            <p>
              Open Apple’s Shortcuts app and search for All Days Have Direction. Choose Start focus,
              set the minutes and confirm in the planner. To see your plans, try asking Siri to
              “Check my day in All Days Have Direction.”
            </p>
          </details>
          <details>
            <summary>Apple Intelligence</summary>
            <p>
              On a compatible iPhone with iOS 26 or later, enable Apple Intelligence in iPhone
              Settings → Apple Intelligence &amp; Siri. When the model is ready, open Today → Quick
              actions → Talk It Out, type a note and choose Suggest steps on device. Review before saving.
              If unavailable, use Organize My Thoughts.
            </p>
          </details>
          <details>
            <summary>Face ID and privacy</summary>
            <p>
              Under Private Access, tap Enable planner lock and authenticate with Face ID, Touch ID
              or your passcode. This locks the whole planner. Keep names off widgets and alerts
              separately if others can see your screen.
            </p>
          </details>
          <details>
            <summary>Reminders and shopping alerts</summary>
            <p>
              Tap Enable iPhone Reminders and allow notifications. For a shopping trip, turn on Allow
              arrival reminders for confirmed stops. At the store, open the stop in Smart Errand
              Bundling, tap Use My Location, allow precise location and check the coordinates
              before saving Remind Me When I Arrive.
            </p>
          </details>
        </details>
        {iphone && (
          <>
            <button className="primary" onClick={() => start('iphone', 0, hands)}>Practice iPhone setup</button>
            <button className="outline" onClick={() => start('premium', 0, hands)}>Explore iPhone features</button>
            <button className="outline" onClick={() => start('siri', 0, hands)}>Practice starting focus with Siri</button>
          </>
        )}
      </section>
      <section className="compassCard stack">
        <h2>Real-World Walkthroughs</h2>
        <p>Optional practice across several tools. Choose a goal to follow a separate example.</p>
        <div className="actions">
          {chapters.filter(c => ['kitchen','own','ownDay','siri'].includes(c.id)).map(c =>
            <button key={c.id} className="outline" onClick={() => start(c.id,0,true)}>Practice · {c.name}</button>)}
          <button className="outline" onClick={() => start('thought',0,true)}>From Thought to Action</button>
        </div>
        <h3>
          {progress.finished && progress.path === 'connected'
            ? 'One obstacle. Five tools. A clear path forward.'
            : 'From Obstacle to Progress'}
        </h3>
        <p>
          You’re making spaghetti for dinner. You have the pasta, but you’re out of sauce. Here’s how to
          get what you need and pick up where you left off.
        </p>
        {progress.finished && progress.path === 'connected' && (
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
          Tap the gold outline to practice. Each step starts fresh. Nothing is added to your own lists.
        </small>
        <details>
          <summary>More ways to connect tools</summary>
          <p>
            Overwhelmed? Choose Help Me Get Unstuck, break the task into steps, then start small in
            Momentum Mode.
          </p>
          <p>
            Running late? Check Time budget, compare openings in What-If Machine and use Reset my day to
            rearrange more activities.
          </p>
          <p>
            Appointment coming up? Choose a timed task in Mission Ready. Add the appointment steps and
            turn on a preparation reminder.
          </p>
          <p>
            Returning to a goal? Read Memory Bridge, check Adventure Map and record progress in Little
            Wins Vault.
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
            {query ? matches.length + courseMatches.length + ' matches · Clear search' : 'Explore all features'}
          </summary>
          {!matches.length && !courseMatches.length && <p>Try a shorter word or browse by chapter below.</p>}
          {courseMatches.map(s => (
            <div className="learnResult" key={s.id}>
              <strong>{s.title}</strong>
              <button className="outline" onClick={() => start('complete', completeSteps.indexOf(s), hands)}>
                Complete Guided Tour · {s.page}
              </button>
            </div>
          ))}
          {matches.map((s) => {
            const c = chapters.find((c) => c.steps.includes(s))!
            return (
              <div className="learnResult" key={s.page + s.title}>
                <strong>{s.title}</strong>
                <div className="actions">
                  <button className="link" onClick={() => open(s)}>
                    {s.target==='nourish10'&&!visible(d,'nourish')?'Restore Nourish':s.target.endsWith('10')?'Open '+s.title:'Open '+s.page}
                  </button>
                  <button className="outline" onClick={() => start(c.id, c.steps.indexOf(s), hands)}>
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
          Plan a call and pick up apples. See where your next task appears without changing your day.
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
              {progress.done.includes(c.id) ? <CheckCircle2 aria-label="Completed" /> : <ChevronRight />}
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
      {panel === 'note' ? <Note /> : panel === 'inbox' ? <Thoughts /> : panel === 'appleStop' ? (
        <DestinationEditor practice stop={stores[0]} outing={example.id} />
      ) : panel?.endsWith('7') ? (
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
              <StageLink tool={step.target} subject={step.target === 'whatif' ? 'example' : 'dinner'} />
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
function QuickCompletion({course}: {course:boolean}) {
  const { leave, progress } = useGuide()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('h2')!.focus()
    return () => el.close()
  }, [])
  return (
    <dialog ref={dialog} className="quickComplete" aria-labelledby="completeTitle"
      aria-describedby="completeMessage" onCancel={e=>{e.preventDefault();leave(true)}}>
      <div className="learnHero">
        <span className="learnTag"><CheckCircle2 aria-hidden/> {course ? 'Complete Guided Tour complete · 6 of 6 sections' : 'Quick Tour complete · 20 of 20'}</span>
        <h2 id="completeTitle" tabIndex={-1}>You’re Ready to Find Your Direction</h2>
        <p id="completeMessage">{course ? 'You’ve explored all six areas, from Today to Settings. Try adding your own task, or return to Show Me Around for a Real-World Walkthrough.' : 'You’ve explored the essentials. Start with what matters today, take things one step at a time, and make ADHD work for you.'}</p>
        <p className="quickMotto">Your day. Your path. Your pace.</p>
        <div className="actions">
          <button className="gold" onClick={()=>leave(true)}><Sun/>Go to Today</button>
          <button className="outline" onClick={()=>leave(true, progress.done, false, true)}><Compass/>Explore More Features</button>
        </div>
      </div>
    </dialog>
  )
}
export function Tour() {
  const [complete, finish] = useState(false)
  const [trying, setTrying] = useState(false)
  const { step, progress } = useGuide()
  const preview = progress.path === 'quick'
  const course = progress.path === 'complete'
  const { d } = useApp()
  if (complete) return <QuickCompletion course={course} />
  const hidden = (step.target==='groceries9'&&!visible(d,'talk'))||!visible(d,step.target)||step.target.endsWith("9")&&!visible(d,"voice")||
    (step.page === 'Insights' && !d.prefs.insights) ||
    (['shops', 'tripForm', 'list'].includes(step.panel ?? '') && d.journey.disabled.includes('errands'))
  return (
    <>
      {trying ? (
        <PracticeSession step={preview ? {...step, example:true} : step} exit={() => setTrying(false)} />
      ) : (
        <>
          {course ? (
            <QuickPreview target={step.target} course>
              {step.target === 'results' ? <QuickPanel target="results" /> : <Practice step={step} />}
            </QuickPreview>
          ) : preview ? (
            <QuickPreview target={step.target}><QuickPanel target={step.target}/></QuickPreview>
          ) : !hidden && <Practice step={step} />}
          <Spotlight finish={()=>finish(true)} hidden={!course && !preview && hidden} practice={() => setTrying(true)} />
        </>
      )}
    </>
  )
}
