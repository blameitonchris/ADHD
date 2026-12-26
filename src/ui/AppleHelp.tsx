import { useEffect, useState } from 'react'
import { iphone, device } from '../core/device'
import { useApp, Sheet } from './context'
import { onDay, openItem } from '../core/schedule'
import { clock } from '../core/time'

export async function propose(text: string, mode: 'schedule' | 'stuck' | 'break' | 'capture') {
  if (!text.trim() || text.length > 1500) throw Error()
  const api = await device()
  if (!(await api.status()).model) throw Error()
  let timer: number | undefined
  try {
    const result = await Promise.race([
      api.suggest({ text, mode }),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(reject, 30000)
      }),
    ])
    if (typeof result?.text !== 'string' || result.text.length > 4000) throw Error()
    const lines = [
      ...new Set(
        result.text
          .split('\n')
          .map((x) => x.trim())
          .filter((x) => x.length > 0 && x.length <= 160),
      ),
    ].slice(0, 10)
    if (!lines.length) throw Error()
    return lines
  } finally {
    window.clearTimeout(timer)
  }
}

export function useLocalModel() {
  const { returnToTour } = useApp()
  const [available, set] = useState(false)
  useEffect(() => {
    if (!iphone || returnToTour) return
    let alive = true
    const refresh = () =>
      device()
        .then((x) => x.status())
        .then((x) => {
          if (alive) set(!!x.model)
        })
        .catch(() => {
          if (alive) set(false)
        })
    void refresh()
    window.addEventListener('apple-access', refresh)
    return () => {
      alive = false
      window.removeEventListener('apple-access', refresh)
    }
  }, [returnToTour])
  return available
}

export function AppleHelp({ text, add }: { text: string; add?: (line: string) => void }) {
  const ready = useLocalModel()
  const [lines, set] = useState<string[]>([])
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  if (!ready || !text.trim()) return null
  return (
    <div className="stack">
      <button
        type="button"
        className="outline"
        disabled={busy}
        onClick={async () => {
          set([])
          say('')
          wait(true)
          try {
            set(await propose(text, add ? 'break' : 'stuck'))
          } catch {
            say('Suggestions unavailable. Continue with the tools here.')
          } finally {
            wait(false)
          }
        }}
      >
        {busy ? 'Thinking…' : add ? 'Help Me Break This Down' : 'Suggest a way forward'}
      </button>
      <small>
        Apple Intelligence uses only{' '}
        {add ? 'the activity title' : 'your selected reasons and obstacle note'} on this device.
        Suggestions can be wrong.
      </small>
      {message && <small role="status">{message}</small>}
      {lines.map((line) =>
        add ? (
          <button
            key={line}
            className="outline"
            type="button"
            onClick={() => {
              add(line)
              set(lines.filter((x) => x !== line))
            }}
          >
            Add step · {line}
          </button>
        ) : (
          <p key={line}>{line}</p>
        ),
      )}
      {lines.length > 0 && (
        <button type="button" className="link" onClick={() => set([])}>
          Dismiss suggestions
        </button>
      )}
    </div>
  )
}

export function ExplainDay({ day }: { day: string }) {
  const { d } = useApp()
  const available = useLocalModel()
  const rows = onDay(d, day).filter(openItem)
  const entries = rows.map(({ task }, i) => ({
    id: 'T' + (i + 1),
    text:
      (task.time ? clock(task.time) : 'Anytime') +
      ' · ' +
      task.title +
      ' · ' +
      task.minutes +
      ' min' +
      (task.fixed ? ' · Fixed' : ''),
  }))
  const input = entries.map((e) => e.id + ' ' + e.text).join('\n')
  const [selected, set] = useState<string[]>([])
  const [msg, say] = useState('')
  return (
    <Sheet title="Explain my schedule">
      <strong>{day}</strong>
      <p>
        {rows.length} open activities · {rows.filter((x) => x.task.fixed).length} fixed ·{' '}
        {rows.reduce((n, x) => n + x.task.minutes, 0)} planned minutes before overlaps.
      </p>
      {entries.map((e) => (
        <p key={e.id}>
          {selected.includes(e.id) ? '★ ' : ''}
          {e.text}
        </p>
      ))}
      {available && entries.length > 0 && input.length <= 1500 ? (
        <>
          <small>
            Allow the on-device model to highlight activities from this list? Only the lines above are
            used. Stars are suggestions.
          </small>
          <button
            className="outline"
            onClick={async () => {
              say('Reviewing…')
              try {
                const ids = await propose(input, 'schedule')
                if (ids.some((id) => !entries.some((e) => e.id === id))) throw Error()
                set(ids)
                say('Review the starred activities. Nothing was changed.')
              } catch {
                say('Could not confirm the suggestions. Your saved plan is shown above.')
              }
            }}
          >
            Highlight priorities on device
          </button>
        </>
      ) : (
        <small>
          Showing the saved schedule. Model highlights need a supported device and a short, nonempty
          plan.
        </small>
      )}
      <small role="status">{msg}</small>
    </Sheet>
  )
}
