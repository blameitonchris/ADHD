import { FirstUse } from './FirstUse'
import { localLibraries } from '../core/calendar'
import { reconcile, iphone } from '../core/device'
import { themeAt, nextSwitch } from '../core/appearance'
import {
  isValidElement,
  createContext,
  useContext,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { uid } from '../core/model'
import type { Data, Item, Prefs, Timer } from '../core/model'
import { backup, Conflict, load, persist, matchingRevision } from '../core/storage'
import { deliver, due, quiet } from '../core/reminders'
import { onDay } from '../core/schedule'
import { X, AlertCircle } from 'lucide-react'
export type Page =
  | 'At a Glance'
  | 'Show Me Around'
  | 'Today'
  | 'Planner'
  | 'Focus'
  | 'Journal'
  | 'Insights'
  | 'Settings'
type Prompt = {
  title: string
  message: string
  accept: string
  action: () => void
  danger?: boolean
}
type Context = {
  returnToTour?: () => void
  frame?: Frame
  replacePanel?: (element: ReactNode) => void
  d: Data
  tour: number
  guide: (n: number) => void
  draftError: string
  status: string
  confirmed?: number
  storageError?: string
  now: number
  save: (patch: Partial<Data>, afterCommit?: () => void) => void
  prefs: (p: Partial<Prefs>) => void
  show: (element: ReactNode) => void
  close: () => void
  confirm: (p: Prompt) => void
  toast: (s: string) => void
  page: Page
  go: (p: Page) => void
  modal: boolean
  history: (id: string) => void
  filter: string
  setFilter: (s: string) => void
  start: (timer: Timer) => void
}
export const C = createContext<Context | null>(null)
export const useApp = () => useContext(C)!
export function activeItem(d: Data): Item | undefined {
  const key = d.timer?.key
  if (!key) return
  return d.changes.find((c) => c.key === key) ?? onDay(d, key.slice(-10)).find((c) => c.key === key)
}

// Keep the originating component mounted, but remove its native dialog while
// covered. Only the top sheet participates in focus, keyboard and touch events.
type Place = { scroll: number; focus: number; expanded: boolean[] }
type Frame = {
  parent?: ReactNode
  covered: boolean
  place: { current: Place | null }
  back?: () => void
}
function navigable(node: ReactNode) {
  return isValidElement(node) && typeof node.type === 'function' && 'flow' in node.type
}
const controls = 'button,input,textarea,select,summary,a[href]'
function PanelFlow({ root }: { root: ReactNode }) {
  const { close } = useApp()
  const flow = usePanelTrail(close, true)
  return <PanelStack root={root} flow={flow} />
}

// Practice keeps its own trail in memory. Regular panels also follow browser Back.
export function usePanelTrail(exit: () => void, browserHistory = false) {
  const [trail, set] = useState<ReactNode[]>([])
  const places = useRef<{ current: Place | null }[]>([])
  const [id] = useState(uid)
  const depth = trail.length
  const leaving = useRef(false)
  const activated = useRef<Element | null>(null)
  useLayoutEffect(() => {
    const track = (ev: MouseEvent) => {
      activated.current = ev.target instanceof Element ? ev.target.closest(controls) : null
    }
    document.addEventListener('click', track, true)
    return () => document.removeEventListener('click', track, true)
  }, [])
  useLayoutEffect(() => {
    if (!browserHistory) return
    function popped(event: PopStateEvent) {
      leaving.current = false
      const n = event.state?.panelId === id ? event.state.depth : 0
      set((old) => old.slice(0, n))
    }
    window.addEventListener('popstate', popped)
    return () => {
      window.removeEventListener('popstate', popped)
      if (history.state?.panelId === id) history.go(-history.state.depth)
    }
  }, [id, browserHistory])
  function back() {
    if (leaving.current) return
    if (browserHistory && history.state?.panelId === id) {
      leaving.current = true
      history.back()
    } else set((old) => old.slice(0, -1))
  }
  function push(node: ReactNode) {
    if (!node) return depth ? back() : exit()
    const el = document.querySelector<HTMLDialogElement>('dialog[open]')
    if (el)
      places.current[depth].current = {
        scroll: el.scrollTop,
        focus: Array.from(el.querySelectorAll(controls)).indexOf(
          activated.current && el.contains(activated.current)
            ? activated.current
            : document.activeElement!,
        ),
        expanded: Array.from(el.querySelectorAll('details'), (d) => d.open),
      }
    places.current.length = depth + 1
    if (browserHistory) history.pushState({ panelId: id, depth: depth + 1 }, '')
    set((old) => [...old, node])
  }
  return { trail, places, push, back, set }
}
export function PanelStack({root, flow}: { root: ReactNode; flow: ReturnType<typeof usePanelTrail> }) {
  const app = useApp()
  const { trail, places, push, back, set } = flow
  const depth = trail.length
  return (
    <>
      {[root, ...trail].map((node, i) => {
        const place = (places.current[i] ??= { current: null })
        return (
          <C.Provider
            key={i}
            value={{
              ...app,
              frame: {
                parent: i === 1 ? root : trail[i - 2],
                covered: i < depth,
                place,
                back: i ? back : undefined,
              },
              show: push,
              close: i ? back : app.close,
              replacePanel: i
                ? (next) => set((old) => old.map((v, k) => (k === i - 1 ? next : v)))
                : app.show,
            }}
          >
            {node}
          </C.Provider>
        )
      })}
    </>
  )
}

export function Sheet({
  title,
  children,
  back,
  practiceBack,
  wide = false,
}: {
  title: string
  children: ReactNode
  back?: () => void
  practiceBack?: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { close, status, draftError, d, returnToTour, frame, tour } = useApp()
  useLayoutEffect(() => {
    if (frame?.covered) return
    const el = ref.current!
    el.showModal()
    const pos = frame?.place.current
    if (pos) {
      el.querySelectorAll('details').forEach((x, i) => (x.open = !!pos.expanded[i]))
      el.querySelectorAll<HTMLElement>(controls)[pos.focus]?.focus({ preventScroll: true })
      el.scrollTop = pos.scroll
      frame!.place.current = null
    }
    return () => el.close()
  }, [frame?.covered])
  if (frame?.covered) return null
  const dismiss = returnToTour
    ? practiceBack ?? frame?.back ?? returnToTour
    : frame?.back ?? back ?? close
  return (
    <dialog
      ref={ref}
      aria-label={title}
      data-practice={returnToTour ? 'active' : undefined}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
    >
      <div className="sheet">
        {returnToTour && (
          <div className="practiceBar">
            <strong>Practice</strong>
            <button type="button" className="practiceBack" onClick={dismiss}>
              Back
            </button>
            <button className="outline" onClick={returnToTour}>
              Return to tour
            </button>
          </div>
        )}
        <div className="between">
          <h2>{title}</h2>
          {!returnToTour && frame?.back && (
            <button className="link flowBack" onClick={dismiss}>
              Back
            </button>
          )}
          <button type="button" className="icon" aria-label="Close" onClick={dismiss}>
            <X />
          </button>
        </div>
        {tour < 0 && !returnToTour && <FirstUse name={title} />}
        <small role="status" className="saveLine">
          {status}
        </small>
        {draftError && (
          <div className="stack">
            <small role="alert">{draftError}</small>
            <button type="button" className="outline" onClick={() => backup(d)}>
              Export unfinished copy
            </button>
          </div>
        )}
        {children}
      </div>
    </dialog>
  )
}
export function Provider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>()
  const latest = useRef<Data | undefined>(undefined),
    revision = useRef(''),
    queue = useRef(Promise.resolve()),
    blocked = useRef(false)
  const [saving, setSaving] = useState(false)
  const [confirmed, setConfirmed] = useState<number>()
  useEffect(() => {
    if (!saving) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saving])
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now)
  const [dialog, show] = useState<ReactNode>(null)
  const [prompt, confirm] = useState<Prompt | null>(null)
  const [message, toast] = useState('')
  const [page, setPage] = useState<Page>('Today'),
    [filter, setFilter] = useState('')
  const [update, setUpdate] = useState(false)
  useEffect(() => {
    const ready = () => setUpdate(true)
    window.addEventListener('direction-update', ready)
    if (document.documentElement.dataset.update) ready()
    return () => window.removeEventListener('direction-update', ready)
  }, [])
  const [offline, setOffline] = useState(!navigator.onLine)
  useEffect(() => {
    load()
      .then((s) => {
        localLibraries.add(s.data)
        latest.current = s.data
        revision.current = s.revision
        reconcile(s.data, true)
        setData(s.data)
        if (location.hash === '#glance' || s.data.prefs.glance?.startup) setPage('At a Glance')
      })
      .catch(() =>
        setError(
          'Could not open local data. Check browser storage permissions. No data was replaced.',
        ),
      )
    const shortcut = () => {
      if (location.hash === '#glance') {
        show(null)
        guide(-1)
        setPage('At a Glance')
      }
    }
    window.addEventListener('hashchange', shortcut)
    const tick = () => {
      if (iphone && !document.hidden && !writing.current) reconcile(undefined, true)
      setNow(Date.now())
      setOffline(!navigator.onLine)
    }
    window.addEventListener('online', tick)
    window.addEventListener('offline', tick)
    window.addEventListener('pageshow', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.removeEventListener('online', tick)
      window.removeEventListener('hashchange', shortcut)
      window.removeEventListener('offline', tick)
      window.removeEventListener('pageshow', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  useEffect(() => {
    // Keep the countdown smooth only while visible. Recompute from the clock on wake.
    let id: number
    function schedule() {
      clearTimeout(id)
      const delay =
        (data?.timer?.running != null || page === 'At a Glance') && !document.hidden ? 1000 : 15000
      id = window.setTimeout(
        () => {
          setNow(Date.now())
          schedule()
        },
        delay - (Date.now() % delay) + 15,
      )
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      clearTimeout(id)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [data?.timer?.running, page])
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => toast(''), 5500)
      return () => clearTimeout(id)
    }
  }, [message])
  const [tour, guide] = useState(-1)
  const [draftError, warnDraft] = useState('')
  const [saved, mark] = useState(false)
  const [retry, setRetry] = useState(false)
  const finalAction = useRef<(() => void) | undefined>(undefined)
  const pendingMessage = useRef('')
  const writing = useRef(false)
  useEffect(() => {
    if (saved) {
      const t = setTimeout(() => mark(false), 2200)
      return () => clearTimeout(t)
    }
  }, [saved])
  function save(patch: Partial<Data>, afterCommit?: () => void, deliverAfterSave?: () => void) {
    if (blocked.current) return
    const next = { ...latest.current!, ...patch }
    localLibraries.add(next)
    latest.current = next
    if (patch.timer !== undefined) setNow(Date.now())
    writing.current = true
    setSaving(true)
    mark(false)
    const quietSave = Object.keys(patch).every((k) => ['drafts', 'tour6', 'learn'].includes(k))
    if (afterCommit) finalAction.current = afterCommit
    if (!afterCommit) setData(next)
    queue.current = queue.current.then(async () => {
      if (blocked.current) return
      try {
        let alreadyDelivered = false
        revision.current = await persist(next, revision.current).catch(async (err) => {
          if (!(err instanceof Conflict) || !deliverAfterSave || latest.current !== next) throw err
          const match = await matchingRevision(next)
          if (!match || latest.current !== next) throw err
          alreadyDelivered = true
          return match
        })
        if (!quietSave) reconcile(next)
        setConfirmed(Date.now())
        if (alreadyDelivered) deliverAfterSave = undefined
      } catch (err) {
        if (quietSave && 'drafts' in patch && !afterCommit) {
          // Keep the editor usable and the draft in memory. A subsequent explicit
          // save rechecks the same revision and cannot overwrite another tab.
          warnDraft(
            err instanceof Conflict
              ? 'Another tab changed your data. This draft is only in memory. Export it before reloading.'
              : 'Unable to save draft. Keep this page open and export a copy or try saving again.',
          )
          if (latest.current === next) {
            writing.current = false
            setSaving(false)
          }
          return
        }
        blocked.current = true
        writing.current = false
        setSaving(false)
        setRetry(!(err instanceof Conflict))
        setError(
          err instanceof Conflict
            ? 'Another tab changed your data. This tab’s last changes were not saved. Export a copy before reloading.'
            : 'Storage failed. Unable to save. Your changes are still here. Check available space, retry or export this copy before reloading.',
        )
        return
      }
      warnDraft('')
      if (latest.current === next) {
        writing.current = false
        setSaving(false)
        if (!quietSave && !('notices' in patch)) mark(true)
        if (pendingMessage.current) {
          toast(pendingMessage.current)
          pendingMessage.current = ''
        }
        if (afterCommit) setData(next)
      }
      if (finalAction.current === afterCommit) finalAction.current = undefined
      afterCommit?.()
      deliverAfterSave?.()
    })
  }
  useEffect(() => {
    if (!data || blocked.current) return
    if (data !== latest.current) return
    const notices = due(data, Date.now())
    if (!notices.length) return
    // Keep every recent ID until the catch-up window closes, even for large imports.
    save(
      {
        notices: [...notices, ...data.notices].filter(
          (n, index) => index < 500 || now - n.at < 43200000,
        ),
      },
      undefined,
      () => {
        const n = notices.reduce((last, n) => (n.at >= last.at ? n : last))
        const current = latest.current
        if (
          !current ||
          current.prefs !== data.prefs ||
          current.series !== data.series ||
          current.changes !== data.changes ||
          current.timer !== data.timer
        )
          return
        if (
          Date.now() - n.at < 60000 &&
          !quiet(data.prefs, new Date(n.at)) &&
          !quiet(data.prefs, new Date())
        ) {
          if (!n.id.includes('-interval-') && !n.id.includes('-end-')) toast(n.text)
          deliver(data.prefs, n).catch(() =>
            toast('System notification unavailable. Check your in-app reminders.'),
          )
        }
      },
    )
  }, [now, data])
  // Reuse the existing foreground clock to catch zone and DST changes.
  const [, setOffset] = useState(() => new Date().getTimezoneOffset())
  const localOffset = new Date(now).getTimezoneOffset()
  const activeTheme = data && themeAt(data.prefs, new Date(now))
  useLayoutEffect(() => {
    if (!data || data.prefs.theme !== 'Auto') return
    let timeout: number
    const sync = () => {
      clearTimeout(timeout)
      setOffset(new Date().getTimezoneOffset())
      setNow(Date.now())
      timeout = window.setTimeout(sync, Math.max(50, nextSwitch(data.prefs) + 10))
    }
    sync()
    window.addEventListener('focus', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(timeout)
      window.removeEventListener('focus', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [data?.prefs.theme, data?.prefs.lightAt, data?.prefs.darkAt, localOffset])
  useLayoutEffect(() => {
    if (!data) return
    const root = document.documentElement
    root.dataset.theme = activeTheme
    root.dataset.sound = data.prefs.sound ? 'on' : 'off'
    root.classList.toggle('large', data.prefs.large)
    root.classList.toggle('reduce', data.prefs.reduce)
  }, [data?.prefs, activeTheme])
  if (error && !data)
    return (
      <main className="wrap card stack" role="alert">
        <AlertCircle />
        <h2>{error}</h2>
        <button className="outline" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    )
  if (!data)
    return (
      <div role="status" className="loading">
        Finding your direction…
      </div>
    )
  const close = () => show(null)
  function go(p: Page) {
    if (location.hash === '#glance' && p !== 'At a Glance')
      history.replaceState(null, '', location.pathname + location.search)
    close()
    mark(false)
    guide(-1)
    setPage(p)
    window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
  }
  function start(timer: Timer) {
    const old = data!.timer
    if (old) {
      confirm({
        title: 'Switch focus?',
        message:
          'Finish or stop “' + old.title + '” first. Your progress will stay in your history.',
        accept: 'Go to active timer',
        action: () => go('Focus'),
      })
      return
    }
    save({ timer })
    go('Focus')
  }
  return (
    <C.Provider
      value={{
        d: data,
        tour,
        guide,
        draftError: error ? '' : draftError,
        confirmed,
        storageError: error || draftError,
        status: saving ? 'Saving…' : saved ? 'Saved successfully' : '',
        save,
        prefs: (p) => save({ prefs: { ...latest.current!.prefs, ...p } }),
        now,
        show,
        close,
        confirm,
        toast: (message) => {
          if (writing.current) pendingMessage.current = message
          else toast(message)
        },
        page,
        go,
        modal: !!dialog || !!prompt,
        history: (id) => {
          setFilter(id)
          go('Journal')
        },
        filter,
        setFilter,
        start,
      }}
    >
      {offline && (
        <div role="status" className="offline">
          Offline · Changes stay on this device
        </div>
      )}
      {update && !offline && (
        <div role="status" className="offline">
          Update ready. Save your work, close all app windows and reopen.
        </div>
      )}
      {draftError && !dialog && !error && (
        <div className="wrap card" role="alert">
          {draftError}{' '}
          <button className="outline" onClick={() => backup(latest.current!)}>
            Export unfinished copy
          </button>
        </div>
      )}
      {children}
      {!dialog && (saving || saved) && (
        <div role="status" className="saving">
          {saving ? 'Saving…' : 'Saved successfully'}
        </div>
      )}
      {navigable(dialog) ? <PanelFlow root={dialog} /> : dialog}
      {prompt && (
        <Sheet title={prompt.title} back={() => confirm(null)}>
          <p>{prompt.message}</p>
          <div className="actions">
            <button className="outline" onClick={() => confirm(null)}>
              Go back
            </button>
            <button
              className={prompt.danger ? 'danger' : 'primary'}
              onClick={() => {
                confirm(null)
                prompt.action()
              }}
            >
              {prompt.accept}
            </button>
          </div>
        </Sheet>
      )}
      {error && (
        <Sheet title="Unable to save" back={() => {}}>
          <p role="alert">{error}</p>
          <div className="actions">
            {retry && (
              <button
                className="primary"
                onClick={() => {
                  blocked.current = false
                  setError('')
                  save(latest.current!, finalAction.current)
                }}
              >
                Retry
              </button>
            )}
            <button className="outline" onClick={() => backup(latest.current!)}>
              Export this copy
            </button>
            <button
              className="outline"
              onClick={() => {
                if (
                  window.confirm(
                    'Reloading will lose unsaved changes. Have you exported your copy?',
                  )
                )
                  location.reload()
              }}
            >
              Reload
            </button>
          </div>
        </Sheet>
      )}
      {message && page !== 'At a Glance' && (
        <button aria-live="polite" className="toast" onClick={() => toast('')}>
          {message}
          <X size={16} />
        </button>
      )}
    </C.Provider>
  )
}
