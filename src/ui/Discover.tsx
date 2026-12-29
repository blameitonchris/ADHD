import {stage10,destination10} from './Stage10'
import {visible} from '../core/nourish'
import {search10} from './chapters'
import {voiceTools,VoicePanel} from './Voice'
import {search9} from './chapters'
import { iphone } from '../core/device'
import { Talk } from './Talk'
import {Panel8} from './Polished'
import {Errands} from './Journey'
import {search8} from './chapters'
import {Star,Leaf,MessageSquare,CalendarDays,CloudOff,ShoppingBag} from 'lucide-react'
import { Mic, Eye, Sparkles } from 'lucide-react'
import { appleSearch, chapters, quick, talkSearch, glanceSearch } from './chapters'
import { tools, StagePanel } from './Proactive'
import { useState } from 'react'
import {
  Waypoints,
  Bookmark,
  BookOpen,
  Feather,
  Hourglass,
  SunMoon,
  Compass,
  Search,
} from 'lucide-react'
import { Sheet, useApp, type Page } from './context'
import { Decide, Book, Bridge, Simplify } from './Intelligence'
import { menu as life } from './Life'
import { menu as journey } from './Journey'
import { ProjectForm } from './Projects'
import { useGuide } from './useGuide'
import { chapterFor } from './chapters'

const features = [
  [
    'decide',
    'Help Me Decide',
    Waypoints,
    'Focus',
    'I don’t know what to do next',
    'Compare a few activities that fit the time before your next appointment.',
    'Today',
    'Decision Helper',
  ],
  [
    'bridge',
    'Pick Up Where You Left Off',
    Bookmark,
    'Planning',
    'I forgot what I was working on',
    'Choose a project to see its last notes and unfinished steps, like the next room to paint.',
    'Planner → Projects → Open project',
    'Memory Bridge',
  ],
  [
    'playbook',
    'My Personal Playbook',
    BookOpen,
    'Personal growth',
    'I want to remember what works',
    'Save a strategy like starting with two quiet minutes and reflect on how it went.',
    'Journal',
    'Personal Playbook',
  ],
  [
    'simplify',
    'Simplify My Day',
    Feather,
    'Planning',
    'I need a simpler schedule today',
    'Review a lighter plan with room to rest before approving any changes.',
    'Today → Quick actions',
    'Emergency Day',
  ],
  [
    'waiting',
    'I Have a Few Minutes',
    Hourglass,
    'Daily life',
    'I have time before an appointment',
    'Enter ten minutes to find a short activity that fits.',
    'Today → Quick actions',
    'Waiting Mode',
  ],
] as const
const details = [
  [
    'Personal growth',
    'I want more balance',
    'Choose a life area like health and set an intention for the week.',
  ],
  ['Memories', 'I want to write to my future self', 'Seal a message for your next birthday.'],
  ['Personal growth', 'I want to try a new habit', 'Test an evening walk and record how you feel.'],
  [
    'Planning',
    'I want to organize my morning',
    'Build a sequence like breakfast, medication and packing your bag.',
  ],
  ['Relationships', 'I want to stay in touch', 'Choose a friend and plan your next check-in.'],
  [
    'Personal growth',
    'I need to see my progress',
    'Choose or create a project and turn its milestones into a trail.',
  ],
  [
    'Daily life',
    'I need to go shopping',
    'Create a shopping trip, add stores and check off groceries on separate lists.',
  ],
  [
    'Memories',
    'I want to remember an accomplishment',
    'Save a small win, like making a difficult call, with an optional photo.',
  ],
  [
    'Personal growth',
    'I want to explain what helps me',
    'Write a section about the kind of support you prefer on busy days.',
  ],
  [
    'Memories',
    'I want to group journal entries and little wins into chapters I can revisit.',
    'Group selected memories into a chapter about a move or a new job.',
  ],
] as const
function ChooseProject() {
  const { d, show } = useApp()
  return (
    <Sheet title="Memory Bridge">
      <p>Choose a project to review its progress and next step, or create one first.</p>
      {d.projects.map((p) => (
        <button key={p.id} className="outline" onClick={() => show(<Bridge project={p} />)}>
          {p.title}
        </button>
      ))}
      <button className="primary" onClick={() => show(<ProjectForm />)}>
        New project
      </button>
    </Sheet>
  )
}
function appearance(go: (p: Page) => void) {
  go('Settings')
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('.settings .choices button:last-child')
    el?.focus()
    el?.scrollIntoView({ block: 'center' })
  })
}
const normalize = (v: string) =>
  v
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const stages: [number, string][] = [
  [3, 'The Intelligent Companion'],
  [4, 'The Life Companion'],
  [5, 'The Personal Journey'],
  [6, 'The Proactive Companion'],
  [7, 'The Everyday Companion'],
  [8, 'The Polished Companion'],[9,'Voice Everywhere'],
]
stages.push([10,"Nourish & Make ADHD Yours"])
stages.sort(([a], [b]) => b - a)
const latestStage = stages[0][0]

export function Finder() {
  const { start } = useGuide()
  const { d, show, go, returnToTour } = useApp()
  const [q, search] = useState(''),
    [stage, set] = useState(''),
    [category, filter] = useState('')
  const catalog = [
    ...stage10.map(([name,Icon,purpose,example,path],i)=>{
      const personal=i>=6,group=personal?'Personalization':'Nourish'
      return {key:'ten'+i,name,Icon,purpose,example,group,stage:10,where:'Settings → '+(personal?'Make ADHD Yours':'Nourish')+(path?' → '+path:''),alias:search10[name]+(i===0?' '+search10['Optional nutrition']:'')+(i===1?' '+search10['Shopping ingredients']:''),hidden:!personal&&!visible(d,'nourish'),open:()=>show(destination10(d,name,personal))}
    }),
    ...voiceTools.map(([key,name,Icon,purpose,example])=>({key,name,Icon,purpose,example,group:'Voice',stage:9,where:'Settings → Voice Assistants & Connections → '+(key==='voice9'?'Voice command guide':key==='groceries9'?'Open Talk It Out':name),alias:search9[key],hidden:!visible(d,"voice")||key==="groceries9"&&!visible(d,"talk"),open:()=>show(<VoicePanel tool={key}/>)})),
    ...([
      ['pins8','My Favorites',Star,'Personalization','Keep up to three tools within reach on Today.','Remove a pin, choose a tool, then reorder it with the arrows.'],
      ['return8','Gentle Comeback',Leaf,'Planning','Review what matters after time away.','Choose a return interval or switch it off. Try a lighter plan without moving appointments.'],
      ['feedback8','Report a Problem',MessageSquare,'Support','Preview and share feedback on your terms.','Include technical details only if you want. Nothing sends automatically.'],
      ['calendar8','Apple Calendar',CalendarDays,'Planning',iphone?'Read selected calendars with permission. Device testing pending.':'Native iPhone preview only. Calendar reading is unavailable on the web.','Choose calendars after granting access. Appointments stay read-only.'],
      ['sync8','Sync & Devices',CloudOff,'Support','Review local storage and transfer options. Cloud sync is unavailable.','Back up both devices. Importing a file replaces the destination library.'],
      ['check-product01','Smarter Shopping Checklists',ShoppingBag,'Shopping','Check off groceries and see how many are left.','Open a saved outing and tap an item to check or undo it.'],
    ] as const).map(([key,name,Icon,group,purpose,example])=>({
       key,name,Icon,group,purpose,example,alias:search8[key],stage:8,
       where:key==='check-product01'?'Planner → Smart Errand Bundling → Saved outings':'Settings → Help & Support',
       hidden:key==='check-product01'&&d.journey.disabled.includes('errands'),
       open:()=>show(key==='check-product01'?<Errands/>:<Panel8 tool={key}/>)
    })),

    ...tools.map(([key, name, Icon, purpose, alias, example]) => ({
      key,
      name,
      Icon,
      purpose,
      alias,
      example,
      group: 'Proactive Companion',
      where:
        key === 'safety'
          ? 'Settings → Privacy & backups'
          : key === 'stuck'
            ? 'Today → Quick actions → Help Me Get Unstuck'
            : 'Planner',
      stage: 6,
      hidden: !!d.proactive?.hidden.includes(key),
      open: () => show(<StagePanel tool={key} />),
    })),
    ...features.map(([key, name, Icon, group, purpose, example, where, alias], i) => ({
      key,
      name,
      Icon,
      group,
      purpose,
      example,
      where,
      alias,
      stage: 3,
      hidden: d.companion.disabled.includes(key),
      open: () =>
        show([<Decide />, <ChooseProject />, <Book />, <Simplify />, <Decide waiting />][i]),
    })),
    ...[...life, ...journey].map(([key, name, , Icon, Panel], i) => {
      const [group, purpose, example] = details[i]
      return {
        key,
        name,
        Icon,
        group,
        purpose,
        example,
        alias: '',
        where:
          i < 5
            ? 'Today → Quick actions → My Life'
            : key === 'errands'
              ? 'Planner'
              : 'Journal → My Journey',
        stage: i < 5 ? 4 : 5,
        hidden: [...d.life.disabled, ...d.journey.disabled].some((x) => x === key),
        open: () => show(<Panel />),
      }
    }),
    {
      key: 'auto',
      name: 'Automatic Light/Dark Mode',
      Icon: SunMoon,
      group: 'Appearance',
      purpose: 'I want my theme to change automatically',
      example: 'Choose Auto and set the times for a bright morning and darker evening.',
      alias: '',
      where: 'Settings → Appearance',
      stage: 5,
      hidden: false,
      open: () => appearance(go),
    },
    {
      key: 'talk',
      name: 'Talk It Out',
      Icon: Mic,
      group: 'Everyday Companion',
      purpose:
        "Speak or type what's on your mind and turn it into an organized plan you can review before saving.",
      example:
        'Try “Tomorrow call Sam and buy apples at the market.” Review each item, then confirm.',
      alias: talkSearch,
      where: 'Today → Quick actions',
      stage: 7,
      hidden: !visible(d,"talk"),
      open: () => show(<Talk />),
    },
    {
      key: 'glance',
      name: 'Always in View',
      Icon: Eye,
      group: 'Everyday Companion',
      purpose:
        "See what you're doing, what's next, and your most useful quick actions at a glance.",
      example:
        'Pause your reading timer and check your next appointment. Customize under Settings → Always in View.',
      alias: glanceSearch,
      where: 'Today → Quick actions',
      stage: 7,
      hidden: false,
      open: () => go('At a Glance'),
    },
  ]
  const appleLessons =
    iphone && !stage && !category && !returnToTour
      ? (chapters
          .find((c) => c.id === 'premium')
          ?.steps.map((lesson, i) => ({ lesson, i }))
          .filter(({ lesson }) =>
            normalize(q)
              .split(' ')
              .every((w) =>
                normalize(
                  [lesson.title, lesson.copy, appleSearch[lesson.target]].join(' '),
                ).includes(w),
              ),
          ) ?? [])
      : []
  const rows = catalog.filter(
    (x) =>
      (!stage || stage === String(x.stage)) &&
      (!category || category === x.group) &&
      normalize(q)
        .split(' ')
        .every((word) =>
          normalize([x.name, x.alias, x.key==='safety'?search8.safety:'', x.purpose, x.example, x.group, x.where].join(' ')).includes(
            word,
          ),
        ),
  )
  return (
    <Sheet title="What's New" wide>
      <p className="script">Find your next step</p>
      <div className="stack compact">
        <label>
          Find a feature
          <input
            type="search"
            placeholder="Try shopping or rest"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="grid2 discoveryFilters">
          <label>
            Stage
            <select value={stage} onChange={(e) => set(e.target.value)}>
              <option value="">All</option>
              {stages.map(([number]) => (
                <option key={number} value={number}>
                  Stage {number}
                </option>
              ))}
            </select>
          </label>
          <label>
            Category
            <select value={category} onChange={(e) => filter(e.target.value)}>
              <option value="">All</option>
              {Array.from(new Set(catalog.map((x) => x.group)))
                .sort()
                .map((x) => (
                  <option key={x}>{x}</option>
                ))}
            </select>
          </label>
        </div>
        <div className="directoryStatus">
          <small role="status">
            {rows.length
              ? rows.length + ' of ' + catalog.length + ' features'
              : appleLessons.length
                ? 'Matching iPhone lessons below.'
                : 'No matches. Try fewer words or change the filters.'}
          </small>
          {q || category || stage ? (
            <button
              className="link"
              onClick={() => {
                search('')
                filter('')
                set('')
              }}
            >
              Clear filters
            </button>
          ) : (
            <button className="link" onClick={() => set(String(latestStage))}>
              <Sparkles aria-hidden />
              See Stage {latestStage}
            </button>
          )}
        </div>
      </div>
      {appleLessons.length > 0 && (
        <section className="card stack">
          <h3>iPhone preview · Device testing pending</h3>
          <small>
            Check your device in Settings. Some capabilities require newer hardware or a signed
            build.
          </small>
          {!q && (
            <>
              <button className="outline" onClick={() => go('Settings')}>
                Review iPhone permissions
              </button>
              <button className="primary" onClick={() => start('iphone', 0, true)}>
                Using ADHD on Your iPhone
              </button>
              <button className="outline" onClick={() => start('premium', 0, true)}>
                Make the Most of Your iPhone
              </button>
              <button className="outline" onClick={() => start('siri', 0, true)}>
                From Siri to Your Lock Screen
              </button>
            </>
          )}
          {appleLessons.map(({ lesson, i }) => (
            <details key={i}>
              <summary>{lesson.title}</summary>
              <p>{lesson.copy}</p>
              <button className="link" onClick={() => start('premium', i, true)}>
                Try this lesson
              </button>
            </details>
          ))}
        </section>
      )}
      {stages.map(([number, title]) => {
        const matches = rows.filter((row) => row.stage === number)
        if (!matches.length) return null
        return (
          <section key={number} className="stack stageGroup" aria-labelledby={'stage-' + number}>
            <h3 id={'stage-' + number}>
              <span>Stage {number}</span> {title}
            </h3>
            {number === 6 && !returnToTour && (
              <details>
                <summary>See how your tools work together</summary>
                <p>
                  Making spaghetti but out of pasta sauce? See how to add it to your grocery list,
                  find time to shop and get back to cooking.
                </p>
                <button className="outline" onClick={() => start('connected', 0, true)}>
                  Start Walkthrough
                </button>
              </details>
            )}
            <div className="grid2 directory">
              {matches.map(
                ({
                  key,
                  Icon,
                  name,
                  alias,
                  stage,
                  group,
                  purpose,
                  where,
                  example,
                  hidden,
                  open,
                }) => (
                  <article key={key} className="compassCard stack discovery">
                    <small className="row">
                      <Icon aria-hidden /> Stage {stage} · {group}
                    </small>
                    <h3>{name}</h3>

                    <p>{purpose}</p>
                    <details>
                      <summary>How it works</summary>
                      {stage < 6 && alias && <small>{alias}</small>}
                      <p>{example}</p>
                      {stage===8 && key!=='calendar8'&&<small>Web and iPhone · Local tools</small>}
                      <small>
                        {(stage>=9||key==='talk')&&hidden?'Hidden · Settings → Make ADHD Yours':stage>=8?(hidden?'Hidden · Settings → My Journey':where):hidden
                          ? 'Hidden · Settings → ' +
                            ['Companion tools', 'My Life', 'My Journey', 'Proactive Companion'][
                              stage - 3
                            ]
                          : where +
                            ' → ' +
                            (key === 'glance' ? 'At a Glance' : key === 'auto' ? 'Auto' : name)}
                      </small>
                      {!returnToTour && (
                        <button
                          className="link"
                          onClick={() =>
                            stage===10?start('nourish',chapters.find(c=>c.id==='nourish')!.steps.findIndex(s=>s.title===name),true):stage===9?start('voice',chapters.find(c=>c.id==='voice')!.steps.findIndex(s=>s.target===key),true):stage === 8 ? start('polished',chapters.find(c=>c.id==='polished')!.steps.findIndex(s=>s.target===key),true) : stage === 7
                              ? start(key, 0, true)
                              : stage === 6
                                ? start(
                                    'proactive',
                                    tools.findIndex((t) => t[0] === key),
                                    true,
                                  )
                                : start(chapterFor[key])
                          }
                        >
                          {stage >= 6 ? 'Start Tutorial' : 'Explore this chapter'}
                        </button>
                      )}
                    </details>
                    <button className="outline" onClick={hidden&&stage!==10 ? () => go('Settings') : open}>
                      {hidden ? 'Open Settings' : key==='calendar8'&&!iphone?'View requirements':'Try it'}
                    </button>
                  </article>
                ),
              )}
            </div>
          </section>
        )
      })}
    </Sheet>
  )
}
export function Discovery({ intro = false }: { intro?: boolean }) {
  const { d, show, save, go } = useApp()
  const { start } = useGuide()
  if (!intro)
    return (
      <>
        <button data-guide="news" className="outline" onClick={() => show(<Finder />)}>
          <Search />
          What's New
        </button>
        <button className="outline" onClick={() => start('quick')}>
          <Compass />
          Replay Tour
        </button>
      </>
    )
  if (d.tour6) return null
  return (
    <section className="card stack invitation">
      <h2>Welcome! Would you like a tour?</h2>
      <p>Try {quick.length} quick stops or explore the complete guide at your own pace.</p>
      <div className="actions">
        <button className="primary" onClick={() => start('quick')}>
          Start Quick Tour
        </button>
        <button
          className="outline"
          onClick={() => {
            save({ tour6: 'later' })
            go('Show Me Around')
          }}
        >
          Explore Everything
        </button>
        <button data-guide="news" className="outline" onClick={() => show(<Finder />)}>
          What's New
        </button>
        <button className="outline" onClick={() => save({ tour6: 'later' })}>
          Maybe Later
        </button>
        <button className="outline" onClick={() => save({ tour6: 'skip' })}>
          Skip
        </button>
      </div>
    </section>
  )
}

Finder.flow = true
