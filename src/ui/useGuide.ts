import { useApp } from './context'
import { chapters, route, quick, type Step } from './chapters'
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
export function useGuide() {
  const { d, save, go, guide } = useApp()
  const progress =
    d.learn?.path === 'quick' && !d.learn.quickVersion
      ? { ...d.learn, step: oldTopics[d.learn.step] ?? 0 }
      : (d.learn ?? {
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
      path !== 'quick'
        ? undefined
        : progress.path === 'quick'
          ? progress.previousGuide
          : progress.finished
            ? undefined
            : { path: progress.path, step: progress.step }
    save({
      tour6: 'started',
      learn: {
        ...progress,
        previousGuide,
        quickVersion: 2,
        path,
        step,
        hands,
        paused: false,
        finished: false,
        done,
      },
    })
    go(path !== 'quick' && page === 'Insights' && !d.prefs.insights ? 'Settings' : page)
    guide(step)
  }
  function leave(finished: boolean, done = progress.done, skip = false, explore = false) {
    save({
      tour6: finished ? 'finished' : skip ? 'skip' : 'started',
      learn: { ...progress, quickVersion: 2, done, finished, paused: !finished, dismissed: true },
    })
    go(explore || (finished && progress.path !== 'quick') ? 'Show Me Around' : 'Today')
  }
  const sequence = route(progress.path)
  const lesson = sequence[Math.min(progress.step, sequence.length - 1)]
  const step = progress.path === 'quick' ? introduction(d, lesson) : lesson
  const chapter = chapters.find((c) => c.steps.includes(lesson)) ?? {
    id: 'quick',
    name: 'Quick Tour',
    steps: quick,
  }
  function advance() {
    const { path, step: i } = progress
    const done =
      path !== 'quick' &&
      (path === 'complete' || path === chapter.id) &&
      chapter.steps.at(-1) === step
        ? [...new Set([...progress.done, chapter.id])]
        : progress.done
    if (i + 1 >= sequence.length) leave(true, done)
    else start(path, i + 1, progress.hands, done)
  }
  return { progress, sequence, step, chapter, start, advance, leave }
}
