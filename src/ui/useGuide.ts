import { useApp } from './context'
import { chapters, route, quick, type Step } from './chapters'
import { visible } from '../core/nourish'
import type { Data } from '../core/model'

function introduction(d: Data, lesson: Step): Step {
  const restore = (copy: string): Step => ({
    ...lesson,
    page: 'Settings',
    target: 'yours10',
    copy,
  })
  switch (lesson.target) {
    case 'timeline':
      return {
        ...lesson,
        target: visible(d, 'timeline') ? 'timeline' : 'todayDate',
        copy: visible(d, 'quick')
          ? lesson.copy
          : 'Today shows your day and current activity. For At a Glance, restore Quick actions under Settings → Make ADHD Yours → Today Dashboard.',
      }
    case 'talk':
      if (!visible(d, 'talk'))
        return restore(
          'Capture dinner ideas by voice or text and review them before saving. Restore Talk It Out under Voice & Connections' +
            (visible(d, 'dump')
              ? ' or use Brain Dump in Journal.'
              : ' and Brain Dump under Journaling & Reflection.'),
        )
      return {
        ...lesson,
        copy: visible(d, 'dump')
          ? lesson.copy
          : 'Speak or type dinner ideas in Talk It Out. Review tasks, groceries, meals or notes before saving. Restore Brain Dump in Settings → Make ADHD Yours → Journaling & Reflection.',
        more: visible(d, 'dump')
          ? 'In Journal → Brain Dump, choose Review text in Talk It Out to organize a draft.'
          : undefined,
      }
    case 'errands':
      if (!visible(d, 'errands'))
        return restore(
          'Group groceries by store and check them off on one trip. Restore Smart Errand Bundling under Shopping & Errands.',
        )
      break
    case 'nourish10':
      if (!visible(d, 'nourish'))
        return {
          ...lesson,
          copy: 'Nourish is optional for planning meals and keeping a Food Journal. Choose Restore Nourish and turn it on under Wellness & Nourish.',
        }
      break
    case 'add':
      if (lesson.page === 'Journal' && !visible(d, 'insights'))
        return {
          ...lesson,
          copy: 'Note what made dinner easier in Journal. To see activity summaries, restore Insights in Settings → Make ADHD Yours → Journaling & Reflection.',
        }
      break
  }
  return lesson
}
export function useGuide() {
  const { d, save, go, guide } = useApp()
  const progress = d.learn ?? {
    path: 'quick',
    step: 0,
    done: [],
    finished: false,
    paused: false,
    hands: false,
    dismissed: !!d.tour6,
  }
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
        path,
        step,
        hands,
        paused: false,
        finished: false,
        done,
      },
    })
    go(page === 'Insights' && !d.prefs.insights ? 'Settings' : page)
    guide(step)
  }
  function leave(finished: boolean, done = progress.done, skip = false) {
    save({
      tour6: finished ? 'finished' : skip ? 'skip' : 'started',
      learn: { ...progress, done, finished, paused: !finished, dismissed: true },
    })
    go(finished && progress.path !== 'quick' ? 'Show Me Around' : 'Today')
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
