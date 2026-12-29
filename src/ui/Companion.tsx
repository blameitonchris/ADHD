import { useState, useEffect, useRef } from 'react'
import { LampDesk, Volume2, Share2 } from 'lucide-react'
import { type Prefs, type Timer, blank } from '../core/model'
import { begin, elapsed } from '../core/timer'
import { agenda } from '../core/schedule'
import { dayOf, wall, nowMinute, spent } from '../core/time'
import { message } from '../core/companion'
import { Sheet, useApp } from './context'
import { windowRain } from '../core/rain'
import { Editor } from './Tasks'

type Room = NonNullable<Prefs['room']>
const rooms: Record<Room, [string, string, number]> = {
  library: ['Deep Focus', 'Low rumble', 230],
  cafe: ['Cozy Café', 'Window rain', 3700],
  woods: ['Nature Retreat', 'Rustling leaves', 1200],
  calm: ['Minimal Calm', 'Soft hush', 550],
  valley: ['Valley', 'Breeze', 820],
}
export function BodyDouble() {
  const { d, now, start } = useApp()
  const tasks = agenda(d, now).open
  const [key, select] = useState('')
  const [minutes, set] = useState(25)
  const [mode, choose] = useState<'Quiet' | 'Guided'>('Quiet')
  return (
    <Sheet title="Body Double">
      <p>A virtual desk lamp keeps you company. This private session has no live participants.</p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const i = tasks.find((i) => i.key === key),
            p = d.projects.find((p) => p.id === key)
          start({
            ...begin(i?.task.title ?? p?.title ?? 'Body Double', minutes * 60000, Date.now(), i),
            ...(p ? { group: p.id, category: p.category } : {}),
            companion: mode,
          })
        }}
      >
        <label>
          Focus on
          <select value={key} onChange={(e) => select(e.target.value)}>
            <option value="">Open session</option>
            <optgroup label="Today">
              {tasks.map((i) => (
                <option key={i.key} value={i.key}>
                  {i.task.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Projects">
              {d.projects
                .filter((p) => p.status !== 'Archived')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </optgroup>
          </select>
        </label>
        <label>
          Session minutes
          <input
            required
            type="number"
            min="1"
            max="1440"
            value={minutes || ''}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <label>
          Companion style
          <select
            value={mode}
            onChange={(e) => choose(e.target.value === 'Quiet' ? 'Quiet' : 'Guided')}
          >
            <option>Quiet</option>
            <option>Guided</option>
          </select>
        </label>
        <small>
          {mode === 'Quiet' ? 'Just the lamp.' : 'Gentle on-screen prompts at each quarter.'} Your
          usual timer reminders still apply.
        </small>
        <button className="primary">Start together</button>
      </form>
    </Sheet>
  )
}
export function Presence({ timer }: { timer: Timer }) {
  const { now } = useApp()
  const prompts = [
    'Choose one small starting point.',
    'A quarter in. Is this pace comfortable?',
    'Halfway. Relax your shoulders.',
    'What would feel like a good stopping point?',
    'Take a moment to notice your progress.',
  ]
  return (
    <div className="presence" role="status">
      <LampDesk aria-hidden />{' '}
      <span>
        Virtual companion · {timer.companion}
        {timer.companion === 'Guided' && timer.running !== null && (
          <>
            <br />
            {prompts[Math.min(4, Math.floor((elapsed(timer, now) * 4) / timer.plan))]}
          </>
        )}
      </span>
    </div>
  )
}
function Update() {
  const { d, now, show } = useApp()
  const [phrase, set] = useState("I'm starting a focus session. I'll check in when I'm finished.")
  const [title, include] = useState(false),
    [time, track] = useState(false),
    [extra, write] = useState(''),
    [status, say] = useState('')
  const t = d.timer ?? d.sessions[0]
  const [stamp] = useState(now)
  const output = message(
    phrase,
    title && t ? t.title : '',
    time && t ? spent('bank' in t ? elapsed(t, stamp) : t.ms) : '',
    extra,
  )
  async function send(native: boolean) {
    try {
      if (native) {
        await navigator.share({ text: output })
        say('Share sheet closed.')
      } else {
        await navigator.clipboard.writeText(output)
        say('Copied. Paste it into a message when ready.')
      }
    } catch {
      say('No delivery confirmed. You can select and copy the preview yourself.')
    }
  }
  const when = new Date(now + 30 * 60000)
  return (
    <Sheet title="Partner check-in">
      <p>
        Only the preview below goes to your clipboard or share sheet. Choose a recipient yourself.
      </p>
      <label>
        Update
        <select value={phrase} onChange={(e) => set(e.target.value)}>
          <option>I'm starting a focus session. I'll check in when I'm finished.</option>
          <option>I'm making progress. Could we check in later?</option>
          <option>I've finished my session.</option>
          <option value="">My own words</option>
        </select>
      </label>
      {t && (
        <>
          <small>
            {d.timer ? 'Current session' : 'Last saved session'} · {t.title}
          </small>
          <label className="row">
            <input type="checkbox" checked={title} onChange={(e) => include(e.target.checked)} />
            Include activity name
          </label>
          <label className="row">
            <input type="checkbox" checked={time} onChange={(e) => track(e.target.checked)} />
            Include recorded time
          </label>
        </>
      )}
      <label>
        Personal message
        <textarea maxLength={500} value={extra} onChange={(e) => write(e.target.value)} />
      </label>
      <label>
        Message preview
        <textarea rows={4} readOnly value={output} onFocus={(e) => e.target.select()} />
      </label>
      <button className="primary" disabled={!output} onClick={() => send(false)}>
        Copy message
      </button>
      {typeof navigator.share === 'function' && (
        <button className="outline" disabled={!output} onClick={() => send(true)}>
          Share with device
        </button>
      )}
      <small aria-live="polite">{status}</small>
      <button
        className="outline"
        onClick={() =>
          show(
            <Editor
              draft={{
                ...blank(dayOf(when)),
                title: 'Check in with my partner',
                time: wall(nowMinute(when)),
                minutes: 5,
                reminder: 0,
              }}
            />,
          )
        }
      >
        Plan a check-in reminder
      </button>
      <small>
        Opens Planner and closes this draft. This reminds only you while the app is open, subject to
        your reminder settings.
      </small>
    </Sheet>
  )
}
export function Rooms() {
  const { d, prefs, close } = useApp()
  return (
    <Sheet wide title="Focus environments">
      <div className="grid2">
        {(Object.keys(rooms) as Room[]).map((key) => (
          <button
            key={key}
            className={'roomTile roomArt ' + key}
            aria-pressed={(d.prefs.room ?? 'valley') === key}
            onClick={() => {
              prefs({ room: key })
              close()
            }}
          >
            <strong>{rooms[key][0]}</strong>
            <span>{rooms[key][1]}</span>
          </button>
        ))}
      </div>
      <small>
        Choosing a scene keeps the timer running. Press Play sound separately to listen.
      </small>
    </Sheet>
  )
}
export function Studio() {
  const { d, prefs, show } = useApp()
  const room = d.prefs.room ?? 'valley',
    volume = d.prefs.volume ?? 0.3
  const sound = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null)
  const [playing, set] = useState(false),
    [error, warn] = useState(false)
  function release() {
    const a = sound.current
    sound.current = null
    if (a) void a.ctx.close()
  }
  function stop() {
    release()
    set(false)
  }
  useEffect(() => {
    stop()
    return release
  }, [room])
  useEffect(() => {
    const a = sound.current
    if (a) a.gain.gain.setTargetAtTime(volume, a.ctx.currentTime, 0.035)
  }, [volume, playing])
  async function play() {
    try {
      warn(false)
      const ctx = new AudioContext(),
        gain = ctx.createGain(),
        src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter()
      sound.current = { ctx, gain }
      if (room === 'cafe') {
        src.buffer = windowRain(ctx)
      } else {
        const buf = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate),
          samples = buf.getChannelData(0)
        for (let j = 0; j < samples.length; j++)
          samples[j] =
            (Math.random() * 2 - 1) * (0.36 + 0.08 * Math.sin((j * 2 * Math.PI) / samples.length))
        src.buffer = buf
      }
      filter.type = 'lowpass'
      filter.frequency.value = rooms[room][2]
      src.loop = true
      gain.gain.value = 0
      src.connect(filter).connect(gain).connect(ctx.destination)
      src.start()
      set(true)
      await ctx.resume()
    } catch {
      stop()
      warn(true)
    }
  }
  return (
    <div className="studio">
      <button data-guide="rooms" className="outline" onClick={() => show(<Rooms />)}>
        {rooms[room][0]} · Scenes
      </button>
      {!d.timer && (
        <button data-guide="body" className="outline" onClick={() => show(<BodyDouble />)}>
          <LampDesk />
          Body Double
        </button>
      )}
      <button className="outline" onClick={() => show(<Update />)}>
        <Share2 />
        Partner check-in
      </button>
      <div className="soundBar">
        <button onClick={playing ? stop : play}>
          {playing ? (
            'Stop sound'
          ) : (
            <>
              <Volume2 />
              Play sound
            </>
          )}
        </button>
        <input
          aria-label="Ambient volume"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => prefs({ volume: +e.target.value })}
        />
        <small>{error ? 'Audio unavailable' : rooms[room][1]}</small>
      </div>
    </div>
  )
}
