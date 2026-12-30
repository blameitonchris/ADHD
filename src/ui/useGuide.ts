import { useApp } from './context'
import { legacyLesson } from './course'
import { iphone } from '../core/device'
import { chapters, completeSteps, route, quick, type Step } from './chapters'
import { visible } from '../core/nourish'
import type { Data } from '../core/model'

// Keep a paused introduction at the corresponding topic after the nine-stop release.
const oldTopics = [0, 13, 6, 9, 8, 8, 14, 18, 19]

function introduction(d: Data, lesson: Step): Step {
  const hidden: string[] = []
  const check = (key: string, label: string) => {
    if (!visible(d, key)) hidden.push(label)
  }
  switch (lesson.target) {
    case 'overview':
      check('timeline', 'Today Dashboard → Upcoming activities')
      break
    case 'quick':
      check('quick', 'Today Dashboard → Quick actions')
      break
    case 'decide':
      check('decide', 'Companion Tools → Help Me Decide')
      check('suggestions', 'Today Dashboard → Helpful suggestions')
      break
    case 'planningTools':
      check('projects', 'Projects')
      check('budget', 'Time budget')
      check('errands', 'Smart Errand Bundling')
      check('nourish', 'Nourish for Meal Schedule')
      break
    case 'dump':
      check('dump', 'Journaling & Reflection → Brain Dump')
      check('talk', 'Voice & Connections → Talk It Out')
      check('nourish', 'Wellness & Nourish → Nourish')
      break
    case 'historyFilters':
      check('reflect', 'Journaling & Reflection → Weekly reflection')
      if (!d.prefs.insights) hidden.push('Insights for Weekly reflection')
      break
    case 'summaryCards':
    case 'insightRange':
      if (!d.prefs.insights)
        return {
          ...lesson,
          more: 'Insights is hidden. Restore it in Settings → Personalize → Show Insights.',
        }
  }
  return hidden.length
    ? {
        ...lesson,
        more:
          'Hidden in your setup. Restore in Settings → Make ADHD Yours → ' +
          hidden.join(', ') +
          '.',
      }
    : lesson
}
export function migrateGuide(saved: Data['learn'], native = iphone) {
  if (!saved) return
  function resolve<T extends { path: string; step: number; lessonId?: string }>(place: T) {
    if (place.path !== 'complete') return place
    const id = place.lessonId ?? legacyLesson(place.step, native)
    const step = Math.max(
      0,
      completeSteps.findIndex((s) => s.id === id),
    )
    return { ...place, step, lessonId: completeSteps[step].id }
  }
  const active = resolve(saved)
  return { ...active, previousGuide: saved.previousGuide && resolve(saved.previousGuide) }
}
export function useGuide() {
  const { d, save, go, guide } = useApp()
  const progress: NonNullable<Data['learn']> =
    d.learn?.path === 'quick' && !d.learn.quickVersion
      ? { ...migrateGuide(d.learn)!, step: oldTopics[d.learn.step] ?? 0 }
      : (migrateGuide(d.learn) ?? {
          path: 'quick',
          step: 0,
          done: [],
          finished: false,
          paused: false,
          hands: false,
          dismissed: !!d.tour6,
        })
  function start(path: string, index = 0, hands = progress.hands, done = progress.done) {
    const sequence = route(path)
    const step = Math.min(index, sequence.length - 1)
    const page = path === 'quick' ? introduction(d, sequence[step]).page : sequence[step].page
    const previousGuide =
      path === progress.path
        ? progress.previousGuide
        : d.learn && !progress.finished
          ? {
              path: progress.path,
              step: progress.step,
              lessonId: progress.lessonId,
              hands: progress.hands,
            }
          : progress.previousGuide?.path !== path
            ? progress.previousGuide
            : undefined
    save({
      tour6: 'started',
      learn: {
        ...progress,
        previousGuide,
        lessonId: sequence[step].id,
        quickVersion: 2,
        path,
        step,
        hands,
        paused: false,
        finished: false,
        done,
      },
    })
    go(
      path !== 'quick' && path !== 'complete' && page === 'Insights' && !d.prefs.insights
        ? 'Settings'
        : page,
    )
    guide(step)
  }
  function leave(finished: boolean, done = progress.done, skip = false, explore = false) {
    save({
      tour6: finished ? 'finished' : skip ? 'skip' : 'started',
      learn: { ...progress, quickVersion: 2, done, finished, paused: !finished, dismissed: true },
    })
    const chapterEnd = finished && progress.path !== 'quick' && progress.path !== 'complete'
    go(explore || chapterEnd ? 'Show Me Around' : 'Today')
  }
  const sequence = route(progress.path)
  const lesson = sequence[Math.min(progress.step, sequence.length - 1)]
  const step = progress.path === 'quick' ? introduction(d, lesson) : lesson
  const chapter: { id: string; name: string; steps: Step[] } = chapters.find((c) =>
    c.steps.some((s) => s === lesson),
  ) ?? {
    id: 'quick',
    name: 'Quick Tour',
    steps: quick,
  }
  function advance() {
    const { path, step: i } = progress
    const done =
      path !== 'quick' && path === chapter.id && chapter.steps.at(-1) === step
        ? [...new Set([...progress.done, chapter.id])]
        : progress.done
    if (i + 1 >= sequence.length) leave(true, done)
    else start(path, i + 1, progress.hands, done)
  }
  return { progress, sequence, step, chapter, start, advance, leave }
}
