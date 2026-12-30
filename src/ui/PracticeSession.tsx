import { Favorites } from './Favorites'
import { FoodJournal, MealSummary, ScheduleMeal } from './Nourish'
import {libraryTrip} from './QuickPreview'
import {destination10} from './Stage10'
import {meal,food,settings} from '../core/nourish'
import {VoicePanel,voiceTools} from './Voice'
import {Panel8} from './Polished'
import { PermissionCenter, DestinationEditor } from './IPhone'
import { sampleDay, SevenPractice } from './SevenPractice'
import { dinnerData } from './practiceData'
import { StagePanel } from './Proactive'
import { Bridge } from './Intelligence'
import { useLayoutEffect, useState } from 'react'
import { C, Sheet, useApp, PanelStack, usePanelTrail, type Page } from './context'
import type { Step } from './chapters'
import { example, stores } from './practiceData'
import { agenda, initial } from '../core/schedule'
import { newSeries, blank, type Data } from '../core/model'
import { dayOf } from '../core/time'
import { Actions, Budget, Rescue, Momentum, Thoughts, Reflection } from './Everyday'
import { Decide, Simplify, Book } from './Intelligence'
import { Today, Timeline, Shortcuts } from './Today'
import { Planner } from './Planner'
import { Editor } from './Tasks'
import { Reset } from './Reset'
import { Hub, menu as life } from './Life'
import { Errands, Journey, Trip, TripForm, menu as journey } from './Journey'
import { Glance } from './Glance'
import { Quick, Focus } from './Focus'
import { BodyDouble, Rooms } from './Companion'
import { Projects, ProjectForm } from './Projects'
import { Note } from './Journal'
import { Insights } from './Insights'
import { Garden } from './Garden'
import { Categories, CategoryEditor, Profile } from './Settings'
import { Finder } from './Discover'

// Only this subtree receives the disposable library. Never forward an app mutation.
function practiceData() {
  const data = initial()
  data.prefs.setup = true
  data.journey.errands = stores.map((s) => ({ ...s }))
  data.journey.outings = [
    { ...example, stops: [...example.stops], items: example.items?.map((i) => ({ ...i })) },
  ]
  return data
}
function Destination({ step }: { step: Step }) {
  const { d, now, show } = useApp()
  if (step.target === 'add' && step.page !== 'Journal' && step.example)
    return <Editor draft={libraryTrip()} />
  if (step.target === 'focus' && step.example) return <Quick minutes={20} />
  const { rows, today } = agenda(d, now)
  const tool = [...life, ...journey].find(([key]) => key === step.target)
  if (
    [
      'permissions',
      'nativeAlerts',
      'arrivalSwitch',
      'openSettings',
      'homeWidget',
      'liveFocus',
      'shortcuts',
      'onDevice',
      'appLock',
    ].includes(step.target)
  )
    return (
      <Sheet title="iPhone permissions">
        <PermissionCenter practice />
      </Sheet>
    )
  if (step.panel === 'appleStop' || step.target === 'location-demo0')
    return <DestinationEditor practice stop={stores[0]} outing={example.id} />
  if(step.target==='nourish10'||step.target==='yours10')return destination10(d,step.title,step.target==='yours10')
  if(voiceTools.some(([key])=>key===step.target))return <VoicePanel tool={step.target}/>
  if (tool) {
    const Panel = tool[4]
    return <Panel />
  }
  if (step.panel?.endsWith('7') || ['talk', 'glance'].includes(step.target))
    return <SevenPractice step={step} />
  if(['pins8','return8','feedback8','calendar8','sync8'].includes(step.target))return <Panel8 tool={step.target}/>
  switch (step.target) {
    case 'supply':
      return <StagePanel tool="stuck" subject="dinner" supplyExample />
    case 'checkReady':
      return <StagePanel tool="ready" subject="dinner" />
    case 'resumeDinner':
      return <Bridge project={d.projects[0]} />
    case 'stuck':
    case 'whatif':
    case 'ready':
    case 'safety':
      return (
        <StagePanel
          tool={step.target}
          subject={step.panel === 'dinner' ? (step.target === 'whatif' ? 'example' : 'dinner') : ''}
        />
      )
    case 'mealPlan': return <ScheduleMeal day={today} />
    case 'foodJournal': return <FoodJournal />
    case 'mealSummary': return <MealSummary />
    case 'favorites': return <Favorites />
    case 'noteText': return <Note />
    case 'quick':
      return <Actions />
    case 'timeline':
      return (
        <Sheet title="Today’s activities">
          <Timeline rows={rows} day={today} home />
        </Sheet>
      )
    case 'decide':
      return <Decide />
    case 'Week':
      return (
        <Sheet wide title="Weekly planner">
          <Planner />
        </Sheet>
      )
    case 'add':
      return step.page === 'Journal' ? <Note /> : <Editor />
    case 'repeat':
    case 'task':
    case 'minutes':
    case 'priority':
    case 'steps':
    case 'Fixed':
    case 'submitTask':
      return <Editor draft={{ ...blank(today), title: 'Return books' }} />
    case 'budget':
      return <Budget day={today} />
    case 'reset':
      return <Reset />
    case 'simplify':
      return <Simplify />
    case 'newTrip':
      return <TripForm />
    case 'store':
      return <TripForm />
    case 'Outing name':
    case 'line0':
    case 'line1':
    case 'editLists':
    case 'saveTrip':
      return <TripForm outing={d.journey.outings[0]} />
    case 'savedTrips':
      return <Errands />
    case 'reopen':
      return <Trip id={example.id} />
    case 'beginFocus':
    case 'fast':
    case 'focus':
    case 'focusTime':
      return <Quick />
    case 'rooms':
      return <Rooms />
    case 'body':
      return <BodyDouble />
    case 'rescue':
      return <Rescue />
    case 'momentum':
      return <Momentum />
    case 'waiting':
      return <Decide waiting />
    case 'projects':
    case 'archive':
      return (
        <Sheet title="Projects">
          <Projects archived={step.target === 'archive'} />
        </Sheet>
      )
    case 'project':
    case 'milestones':
    case 'projectName':
      return <ProjectForm />
    case 'dump':
      return <Thoughts />
    case 'reflect':
      return <Reflection end={dayOf()} />
    case 'journey':
      return <Journey />
    case 'life':
      return <Hub />
    case 'energy':
      return (
        <Sheet title="Check your energy">
          <Shortcuts />
        </Sheet>
      )
    case 'garden':
      return <Garden />
    case 'playbook':
      return <Book />
    case 'range':
    case 'category':
    case 'logged':
      return (
        <Sheet wide title="Explore Insights">
          <Insights />
        </Sheet>
      )
    case 'Auto':
      return (
        <Sheet title="Appearance">
          <Profile />
        </Sheet>
      )
    case 'categories':
      return (
        <Sheet title="Practice categories">
          <Categories />
          <button className="primary" onClick={() => show(<CategoryEditor />)}>
            Add category
          </button>
        </Sheet>
      )
    case 'news':
      return <Finder />
    default:
      return <Sheet title="Practice unavailable">Return to the guide to continue.</Sheet>
  }
}
function openTarget(key: string) {
  const root = document.querySelector<HTMLElement>('dialog[data-practice]')
  if (!root) return
  const el = root.querySelector<HTMLElement>('[data-guide="' + key + '"]')
  if (['steps', 'store', 'line0', 'line1', 'Fixed', 'Auto', 'saveTrip', 'submitTask'].includes(key))
    el?.click()
  const newField: Record<string, string> = {
    steps: '.stepEdit input',
    store: '[data-guide="Destination"] input',
    line0: '[data-guide="Shopping item"] input',
    line1: '[data-guide="Shopping item"] input',
  }
  function focus() {
    if (!root?.isConnected) return
    const field = newField[key]
      ? Array.from(root.querySelectorAll<HTMLInputElement>(newField[key])).find((x) => !x.value)
      : (el?.querySelector<HTMLElement>('input,select') ?? el)
    if (field) {
      field.scrollIntoView({ block: 'center', behavior: 'instant' })
      field.focus({ preventScroll: true })
    }
  }
  const frame = requestAnimationFrame(focus)
  return () => cancelAnimationFrame(frame)
}

export function PracticeSession({ step, exit }: { step: Step; exit: () => void }) {
  const app = useApp()
  const [data, setData] = useState(() =>
    step.example ? (() => {
      const sample = initial(false)
      sample.prefs.setup = true
      sample.series.push(newSeries({...blank(dayOf()),title:'Pack the library book',minutes:5}))
      return sample
    })() :
    step.panel?.endsWith('7') || ['talk', 'glance'].includes(step.target)
      ? sampleDay()
      : step.panel === 'dinner'
        ? dinnerData(step.target === 'checkReady', step.target === 'whatif')
        : (()=>{const data=practiceData()
        if(step.target.endsWith('10')){
          data.nourish={version:1,meals:[{...meal('Breakfast'),foods:[food('Oats'),food('Blueberries')]}]}
          data.yours={...settings(data),hidden:step.title.startsWith('2 ·')?['meals','energy']:step.title.includes(' · ')&&!step.title.startsWith('1 ·')?['energy']:[],options:{ingredients:true,mood:true}}
        }
        if(step.target==='return8'){
          const yesterday=new Date(); yesterday.setDate(yesterday.getDate()-1)
          data.series.push(newSeries({...blank(dayOf(yesterday)),title:'Return library books'}), newSeries({...blank(dayOf()),title:'Plan dinner'}),newSeries({...blank(dayOf()),title:'Call a friend'}))
        }
        return data})(),
  )
  const flow = usePanelTrail(exit)
  const show = flow.push
  const [status, tell] = useState('Try it here. Nothing goes into your library.')
  const [prompt, confirm] = useState<Parameters<typeof app.confirm>[0] | null>(null)
  const message = (text: string) =>
    show(
      <Sheet title="Practice only">
        <p>{text}</p>
        <button className="primary" onClick={exit}>
          Done practicing
        </button>
      </Sheet>,
    )
  const save = (patch: Partial<Data>, after?: () => void) => {
    if (Object.keys(patch).every((k) => k === 'drafts')) return
    setData((old) => ({ ...old, ...patch, drafts: [] }))
    tell('Updated this example only. Your library is unchanged.')
    after?.()
  }
  useLayoutEffect(() => openTarget(step.target), [step.target])
  const navigate = () => message('This opens another page in the app. Your practice stays here.')
  return (
    <C.Provider
      value={{
        d: data,
        now: step.panel === 'dinner' ? new Date(app.now).setHours(15, 0, 0, 0) : app.now,
        page: step.page,
        tour: app.tour,
        modal: true,
        returnToTour: exit,
        status,
        draftError: '',
        filter: '',
        setFilter: navigate,
        save,
        show,
        confirm,
        go: (page: Page) => {
          if (page === 'At a Glance') return show(<Sheet title="At a Glance"><Glance /></Sheet>)
          if (page === 'Today') return show(<Sheet title="Your sample day" wide><Today /></Sheet>)
          if (page === 'Focus') return show(<Sheet title="Focus" wide><Focus /></Sheet>)
          navigate()
        },
        guide: navigate,
        history: navigate,
        prefs: (patch) => save({ prefs: { ...data.prefs, ...patch } }),
        toast: (text) => tell('Practice · ' + text),
        start: (timer) =>
          message(
            'You chose ' +
              timer.title +
              '. In your own plan this would start a timer. No timer was started.',
          ),
        close: () => message('Practice complete. Your own information hasn’t changed.'),
      }}
    >
      <PanelStack root={<Destination step={step} />} flow={flow} />
      {prompt && (
        <Sheet title={prompt.title} practiceBack={() => confirm(null)}>
          <p>{prompt.message}</p>
          <button className="outline" onClick={() => confirm(null)}>
            Cancel
          </button>
          <button
            className="primary"
            onClick={() => {
              confirm(null)
              prompt.action()
            }}
          >
            {prompt.accept}
          </button>
        </Sheet>
      )}
    </C.Provider>
  )
}
