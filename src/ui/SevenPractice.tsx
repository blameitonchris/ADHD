import { Sheet } from './context'
import { Glance, GlanceSettings } from './Glance'
import { Talk } from './Talk'
import type { Step } from './chapters'
import { initial } from '../core/schedule'
import { begin, pause } from '../core/timer'
import { blank, newSeries } from '../core/model'
import { dayOf, shift } from '../core/time'
export function sampleDay() {
  const d = initial(false),
    now = Date.now()
  d.prefs.glance = {
    names: true,
    appointments: false,
    countdown: true,
    compact: false,
    actions: true,
    notes: false,
    next: true,
    startup: false,
  }
  d.series = [
    newSeries({ ...blank(shift(dayOf(), 1)), time: '14:00', title: 'Call Sam', minutes: 10 }),
    newSeries({ ...blank(shift(dayOf(), 1)), time: '16:00', title: 'Checkup', fixed: true }),
  ]
  d.timer = pause(begin('Read a book', 25 * 60000, now - 300000), now)
  return d
}
export function SevenPractice({ step: s }: { step: Step }) {
  if (s.panel === 'privacy7') return <GlanceSettings />
  if (s.panel === 'view7' || s.target === 'glance')
    return (
      <Sheet title="At a Glance">
        <Glance />
      </Sheet>
    )
  return <Talk demo review={s.panel === 'review7'} />
}
