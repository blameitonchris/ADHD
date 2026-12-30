import { useState, type ReactNode } from 'react'
import { settings } from '../core/nourish'
import { dinnerData } from './practiceData'
import { pause } from '../core/timer'
import { initial } from '../core/schedule'
import { blank, newSeries } from '../core/model'
import { dayOf, shift } from '../core/time'
import { begin } from '../core/timer'
import { C, useApp } from './context'
import { CheckIn } from './Focus'
import { Editor } from './Tasks'

export function libraryTrip() {
  return { ...blank(shift(dayOf(), 1)), title: 'Return a library book', minutes: 20 }
}
export function exampleTimer(now: number) {
  return begin('Return a library book', 20 * 60000, now - 8 * 60000)
}

const ignore = () => {}
// The spotlight has the live guide context. The page behind it only gets
// example records and a frozen clock, even if a real session is in progress.
export function QuickPreview({ children, target, course = false }: { children: ReactNode; target: string; course?: boolean }) {
  const { page, tour, d: real } = useApp()
  const [now] = useState(Date.now)
  const [d] = useState(() => {
    const data = initial(course)
    data.prefs = {
      ...data.prefs,
      setup: true,
      theme: real.prefs.theme,
      large: real.prefs.large,
      reduce: real.prefs.reduce,
    }
    data.tour6 = 'started'
    if (course) {
      data.yours = {...settings(data),options:{summary:true}}
      if (['pauseFocus','extendFocus','finishFocus','resumeFocus'].includes(target)) {
        const t = exampleTimer(now)
        data.timer = target === 'resumeFocus' ? pause(t, now) : t
      }
      if (page === 'Insights') {
        data.projects = dinnerData().projects
        const ms = 20 * 60000
        data.sessions = [{id:'sample-session', title:'Make spaghetti', category:'general',
          start:now-ms, end:now, ms, plan:ms, group:'dinner', key:null, step:null, outcome:'Completed'}]
      }
    }
    if (page === 'Planner') data.series.push(newSeries(libraryTrip()))
    if (target === 'sessionControls' || target === 'results') data.timer = exampleTimer(now)
    if (page === 'Journal')
      data.entries.push({
        id: 'example',
        at: now,
        group: null,
        title: null,
        text: 'Example · Put the library book by the door.',
        media: [],
      })
    return data
  })
  return (
    <C.Provider
      value={{
        d,
        page,
        now,
        tour,
        modal: false,
        returnToTour: course || target === 'results' || target === 'taskType' ? undefined : ignore,
        filter: '',
        status: 'Example only',
        draftError: '',
        guide: ignore,
        save: ignore,
        prefs: ignore,
        show: ignore,
        close: ignore,
        confirm: ignore,
        toast: ignore,
        go: ignore,
        history: ignore,
        setFilter: ignore,
        start: ignore,
      }}
    >
      {children}
    </C.Provider>
  )
}

export function QuickPanel({ target }: { target: string }) {
  const [timer] = useState(() => exampleTimer(Date.now()))
  if (target === 'taskType') return <Editor draft={libraryTrip()} />
  if (target === 'results') return <CheckIn timer={timer} initial="Partial" />
  return null
}
