import { mealLead, mealAlarm } from './nourish'
import { iphone } from './device'
import { lead } from './proactive'
import { anniversary, ready } from './life'
import { type Data, type Notice, type Prefs, type Item } from './model'
import { onDay, openItem, starts } from './schedule'
import { clock, dayOf, shift, nowMinute, wall } from './time'
import { elapsed, remaining } from './timer'
import { download } from './storage'
import { quiet } from './quiet'
export { quiet }
// Reconcile wall-clock events on launch and wake, even if the page was suspended.
export function due(d: Data, now: number) {
  const out: Notice[] = []
  if (!d.prefs.reminders) return out
  const known = new Set(d.notices.map((n) => n.id))
  const add = (id: string, text: string, at = now) => {
    if (known.has(id)) return
    known.add(id)
    out.push({ id, text, at, read: false })
  }
  const day = dayOf(new Date(now))
  for (const l of d.proactive?.lists ?? []) {
    if (!l.notify) continue
    const i = onDay(d, l.ref.slice(-10)).find((i) => i.key === l.ref)
    if (i?.task.time && openItem(i)) {
      const at = starts(i) - lead(l) * 60000
      if (now >= at && now < starts(i))
        add('prep-' + i.key + '-' + at, 'Start preparing for ' + i.task.title, at)
    }
  }
  if (!d.life.disabled.includes('letters'))
    for (const l of d.life.letters) {
      if (!l.archived && l.opened === null && l.notify && ready(d, l, day))
        add('letter-' + l.id + '-' + (l.day ?? l.milestone), 'A Future Me message is ready.')
    }
  if (!d.life.disabled.includes('people'))
    for (const p of d.life.people) {
      if (wall(nowMinute(new Date(now))) < p.time) continue
      if (
        p.weekday === new Date(now).getDay() ||
        (p.notify && p.dates.some((x) => anniversary(x.day, day) === day))
      )
        add('connection-' + p.id + day, 'A private reminder in Connection Keeper.')
    }
  for (const delta of [-1, 0, 1]) {
    for (const i of onDay(d, shift(day, delta))) {
      if (!openItem(i) || !i.task.time || d.timer?.key === i.key) continue
      const lead = mealLead(d, i.task)
      if (lead == null) continue
      const at = starts(i) - lead * 60000
      if (i.task.meal) {
        const snooze = mealAlarm(d, i.key, at)
        const when = snooze ?? at
        if (when <= now && now - when < 12 * 3600000)
          add(
            i.key + '@' + at + (snooze ? '~' + snooze : ''),
            'Planned ' +
              i.task.meal.toLowerCase() +
              ' · ' +
              i.task.day +
              ' at ' +
              clock(i.task.time) +
              '. Open Nourish when you’re ready.',
            when,
          )
        continue
      }
      if (at <= now && now - at < 12 * 3600000) {
        const label = i.task.day
        add(i.key + '@' + at, i.task.title + ' · ' + label + ' at ' + clock(i.task.time), at)
      }
    }
  }
  const t = d.timer
  if (t && t.running !== null) {
    const left = remaining(t, now)
    const interval = d.prefs.interval
    if (!left)
      add(
        t.id + '-end-' + t.plan,
        'Your planned time is up. How did it go?',
        now - Math.max(0, elapsed(t, now) - t.plan),
      )
    else if (d.prefs.warning && left <= 300000 && t.plan > 300000 && left > 240000)
      add(
        t.id + '-five-' + t.plan,
        'Five minutes or less left for ' + t.title + '.',
        now - (300000 - left),
      )
    if (interval && left > 0) {
      const minutes = Math.floor(elapsed(t, now) / (60000 * interval)) * interval
      if (
        minutes &&
        elapsed(t, now) - minutes * 60000 < 60000 &&
        !(d.prefs.warning && t.plan > 300000 && Math.abs(left - 300000) < 30000)
      )
        add(
          t.id + '-interval-' + minutes,
          'You’ve spent ' + minutes + ' minutes on ' + t.title + '. Ready to move on?',
          now - (elapsed(t, now) - minutes * 60000),
        )
    }
  }
  return out
}
let audio: AudioContext | undefined
export async function enableAudio() {
  if (!audio) audio = new AudioContext()
  await audio.resume()
}
export async function deliver(p: Prefs, notice: Notice) {
  if (
    !p.reminders ||
    quiet(p, new Date(notice.at)) ||
    quiet(p, new Date()) ||
    Date.now() - notice.at > 60000
  )
    return
  if (p.sound && audio?.state === 'running') {
    const tone = audio.createOscillator(),
      gain = audio.createGain()
    tone.frequency.value = 523
    gain.gain.setValueAtTime(0.045, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.7)
    tone.connect(gain).connect(audio.destination)
    tone.start()
    tone.stop(audio.currentTime + 0.75)
  }
  if (
    !iphone &&
    p.push &&
    typeof Notification !== 'undefined' &&
    Notification.permission === 'granted'
  ) {
    const opts = {
      body: 'A reminder is ready. Open the app to review it.',
      tag: notice.id,
      silent: true,
    }
    const sw = await navigator.serviceWorker?.getRegistration()
    if (sw?.active) await sw.showNotification('All Days Have Direction', opts)
    else new Notification('All Days Have Direction', opts)
  }
}
export function calendar(i: Item) {
  const t = i.task
  if (!t.time) return
  const compact = (s: string) => s.replace(/[-:]/g, '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ADHD//Direction//EN',
    'BEGIN:VEVENT',
    'UID:' + i.key + '@direction.local',
    'DTSTAMP:' + compact(new Date().toISOString().split('.')[0]) + 'Z',
    'DTSTART:' + compact(t.day + 'T' + t.time) + '00',
    'DURATION:PT' + t.minutes + 'M',
    'SUMMARY:' + t.title.replace(/[\\;,]/g, '\\$&').replace(/[\r\n]/g, ' '),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Activity reminder',
    'TRIGGER:-PT' + (t.reminder ?? 15) + 'M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
  download(lines.join('\r\n'), 'text/calendar', 'activity.ics')
}
