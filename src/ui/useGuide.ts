import { useApp } from './context'
import { chapters, route } from './chapters'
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
    const page = sequence[step].page
    save({
      tour6: 'started',
      learn: { ...progress, path, step, hands, paused: false, finished: false, done },
    })
    go(page === 'Insights' && !d.prefs.insights ? 'Settings' : page)
    guide(step)
  }
  function leave(finished: boolean, done = progress.done, skip = false) {
    save({
      tour6: finished ? 'finished' : skip ? 'skip' : 'started',
      learn: { ...progress, done, finished, paused: !finished, dismissed: true },
    })
    go(finished ? 'Show Me Around' : 'Today')
  }
  const sequence = route(progress.path)
  const step = sequence[Math.min(progress.step, sequence.length - 1)]
  const chapter = chapters.find((c) => c.steps.includes(step))!
  function advance() {
    const { path, step: i } = progress
    const done =
      (path === 'complete' || path === chapter.id) && chapter.steps.at(-1) === step
        ? [...new Set([...progress.done, chapter.id])]
        : progress.done
    if (i + 1 >= sequence.length) leave(true, done)
    else start(path, i + 1, progress.hands, done)
  }
  return { progress, sequence, step, chapter, start, advance, leave }
}
