import { FirstUse } from './ui/FirstUse'
import {callback} from './core/connection'
import {VoicePanel} from './ui/Voice'
import { useCalendarRefresh } from './ui/Calendar'
import { iphone } from './core/device'
import { AppleEvents } from './ui/IPhone'
import { Glance } from './ui/Glance'
import { useEffect, useRef, useState } from 'react'
import { QuickPreview } from './ui/QuickPreview'
import { useGuide } from './ui/useGuide'
import { lazy, Suspense, startTransition } from 'react'
import { useReturn, WelcomeBack } from './ui/Comeback'
const Learn = lazy(() => import('./ui/Learn').then((m) => ({ default: m.Learn })))
const Tour = lazy(() => import('./ui/Learn').then((m) => ({ default: m.Tour })))
import { Compass } from 'lucide-react'
import { createRoot } from 'react-dom/client'
import {
  Sun,
  CalendarDays,
  Timer,
  BookOpen,
  ChartNoAxesColumn,
  Settings as Cog,
  Bell,
  UserRound,
} from 'lucide-react'
import { Provider, useApp } from './ui/context'
import { Today } from './ui/Today'
import { Planner } from './ui/Planner'
import { Focus, TimerPrompt, ActiveBar } from './ui/Focus'
import { Journal } from './ui/Journal'
const Insights = lazy(() => import('./ui/Insights').then((m) => ({ default: m.Insights })))
import { Settings, Inbox, Welcome } from './ui/Settings'
import { enableAudio } from './core/reminders'
import './style.css'

const pages = { Today, Planner, Focus, Journal, Insights, 'Show Me Around': Learn, Settings }
const icons = {
  'Show Me Around': Compass,
  Today: Sun,
  Planner: CalendarDays,
  Focus: Timer,
  Journal: BookOpen,
  Insights: ChartNoAxesColumn,
  Settings: Cog,
}
function App() {
  useCalendarRefresh()
  const { page, go, d, show, tour } = useApp()
  useEffect(()=>{void callback().then(ok=>{if(ok)show(<VoicePanel tool="connected9"/>)}).catch(()=>show(<VoicePanel tool="connected9"/>))},[])
  const { step, progress } = useGuide()
  const quick = tour >= 0 && progress.path === 'quick'
  const course = tour >= 0 && progress.path === 'complete'
  const wasPreview = useRef(false)
  useEffect(() => {
    if (wasPreview.current && !quick && !course) document.getElementById('main')?.focus({ preventScroll: true })
    wasPreview.current = quick || course
  }, [quick, course])
  const comeback = useReturn()
  const [invite, setInvite] = useState(() => {
    if (d.prefs.setup || d.tour6 || d.learn) return false
    try {
      return !localStorage.getItem('adhd.tourInvitationSeen')
    } catch {
      return true
    }
  })
  useEffect(() => {
    if (!invite) return
    if (page !== 'Today' || d.tour6 || d.prefs.setup) setInvite(false)
    try {
      localStorage.setItem('adhd.tourInvitationSeen', '1')
    } catch {
      // The invitation still works for this session when storage is unavailable.
    }
  }, [invite, page, d.tour6, d.prefs.setup])
  const Screen = page === 'At a Glance' ? Glance : pages[page]
  const name = d.prefs.name.trim()
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header data-touring={tour >= 0 ? '' : undefined}>
        <div className="wrap header">
          <button className="brand" onClick={() => go('Today')}>
            <img src="./compass.svg" alt="" />
            <span>
              ADHD <small>All Days Have Direction</small>
            </span>
          </button>
          <nav aria-label="Main">
            {(Object.keys(pages) as (keyof typeof pages)[])
              .filter((p) => p !== 'Insights' || d.prefs.insights)
              .map((p) => {
                const Icon = icons[p]
                return (
                  <button
                    key={p}
                    data-waypoint={tour >= 0 && step.page === p ? '' : undefined}
                    aria-current={page === p ? 'page' : undefined}
                    data-guide={'nav-' + p}
                    data-invite={p === 'Show Me Around' && invite ? '' : undefined}
                    className={
                      p === 'Show Me Around' ? 'learnNav' : p === 'Settings' ? 'mobileSettings' : ''
                    }
                    onClick={() =>
                      p === 'Show Me Around' || p === 'Insights'
                        ? startTransition(() => go(p))
                        : go(p)
                    }
                  >
                    <Icon />
                    {p}
                  </button>
                )
              })}
          </nav>
          <div className="headerTools">
            <button className="icon" aria-label="Reminders" onClick={() => show(<Inbox />)}>
              <Bell />
              {d.notices.some((n) => !n.read) && <i />}
            </button>
            <button
              className="icon desktopSettings"
              data-waypoint={tour >= 0 && step.page === 'Settings' ? '' : undefined}
              aria-label="Settings"
              onClick={() => go('Settings')}
            >
              <Cog />
            </button>
            <button
              className="avatar"
              aria-label="Personalize your day"
              onClick={() => show(<Welcome />)}
            >
              {name ? name[0].toUpperCase() : <UserRound />}
            </button>
          </div>
        </div>
      </header>
      {iphone && <AppleEvents />}
      {!quick && !course && <ActiveBar />}
      {/* Mount each spotlight together with its target after lazy imports resolve. */}
      <Suspense
        fallback={
          <p className="routeLoading" role="status">
            Opening {page}…
          </p>
        }
      >
        <main inert={tour >= 0} className={quick || course ? 'wrap quickPage' : 'wrap'} id="main" tabIndex={-1}>
          {tour < 0 && <FirstUse name={page} />}
          {page === 'Today' && tour < 0 && comeback.offer && (
            <WelcomeBack dismiss={comeback.dismiss} />
          )}
          {course ? (
            <QuickPreview key={tour} target={step.target} course>
              {step.panel === 'projects' ? <Planner previewProjects /> : <Screen />}
            </QuickPreview>
          ) : quick ? (
            <QuickPreview key={tour} target={step.target}><Screen /></QuickPreview>
          ) : page === 'Planner' && tour >= 0 && step.panel === 'projects' ? (
            <Planner previewProjects />
          ) : (
            <Screen key={page} />
          )}
        </main>
        <footer>
          <span />
          Your day. Your path. Your pace.
          <span />
          <small className="creator">Created by: C. Miller</small>
        </footer>
        {page !== 'At a Glance' && <TimerPrompt />}
        {tour >= 0 && <Tour key={tour} />}
      </Suspense>
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <Provider>
    <App />
  </Provider>,
)
if (!iphone && 'serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      const check = () => {
        if (reg.waiting && navigator.serviceWorker.controller) {
          document.documentElement.dataset.update = 'ready'
          window.dispatchEvent(new Event('direction-update'))
        }
      }
      const watch = () => reg.installing?.addEventListener('statechange', check)
      check()
      watch()
      reg.addEventListener('updatefound', watch)
    })
    .catch(() => console.warn('Offline installation unavailable'))
}
document.addEventListener('pointerdown', () => {
  if (document.documentElement.dataset.sound === 'on') enableAudio().catch(() => {})
})
