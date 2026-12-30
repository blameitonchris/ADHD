import {visible} from '../core/nourish'
import {FoodJournal} from './Nourish'
import {Talk} from './Talk'
import { TalkButton } from './Talk'
import { useDraft } from './Draft'
import { draftForms } from '../core/model'
import { JourneyLink } from './Journey'
import { Tools } from './Intelligence'
import { Thoughts, Reflection } from './Everyday'
import { useMemo, useEffect, useState, useRef } from 'react'
import { ImagePlus, Mic, Trash2, Pencil, Square, NotebookPen, ChevronRight } from 'lucide-react'
import { type Entry, uid } from '../core/model'
import { Sheet, useApp } from './context'
import { Add, Heading, Badge } from './common'
import { dayOf, spent } from '../core/time'
import { Details } from './Tasks'
type Media = Entry['media'][number]
export function MediaList({ list, remove }: { list: Media[]; remove?: (n: number) => void }) {
  return (
    <>
      {list.map((m, n) => (
        <div key={n} className="row media">
          {m.kind === 'photo' ? (
            <img
              loading="lazy"
              decoding="async"
              src={m.data}
              alt={'Journal attachment ' + (n + 1)}
            />
          ) : (
            <audio controls preload="none" aria-label={'Voice recording ' + (n + 1)} src={m.data} />
          )}
          {remove && (
            <button
              type="button"
              className="icon"
              aria-label="Remove attachment"
              onClick={() => remove(n)}
            >
              <Trash2 />
            </button>
          )}
        </div>
      ))}
    </>
  )
}
export function Note({
  entry,
  group,
  title,
  capture = false,
  seed = '',
  attachments,
  custom,
}: {
  custom?: {
    fields: React.ReactNode
    label: string
    button: string
    optional?: boolean
    commit: (text: string, media: Media[]) => void
    back: () => void
  }
  attachments?: Entry['media']
  capture?: boolean
  seed?: string
  entry?: Entry
  group?: string
  title?: string
}) {
  const { d, show, close, toast, returnToTour } = useApp()
  const [text, setText] = useState(entry?.text ?? seed)
  const [link, setLink] = useState(entry?.group ?? group ?? '')
  const [media, setMedia] = useState<Media[]>(entry?.media ?? attachments ?? [])
  const {
    panel,
    blocked,
    commit: save,
  } = useDraft(
    custom ? '' : (capture ? 'thought-' : 'journal-') + (entry?.id ?? group ?? 'new'),
    entry ?? [seed, group, title],
    { text, link, media },
    (x) => {
      setText(x.text)
      setLink(x.link)
      setMedia(x.media)
    },
    draftForms.note,
  )
  const [err, error] = useState(''),
    [busy, setBusy] = useState(false)
  const [recording, record] = useState(false)
  const mic = useRef<MediaRecorder | null>(null),
    mounted = useRef(true)
  const options = new Map(d.series.map((s) => [s.group, s.task.title]))
  for (const p of d.projects) options.set(p.id, p.title)
  if (entry?.group && entry.title) options.set(entry.group, entry.title)
  if (group && title) options.set(group, title)
  useEffect(
    () => () => {
      mounted.current = false
      mic.current?.stream.getTracks().forEach((t) => t.stop())
    },
    [],
  )
  function attach(blob: Blob, kind: Media['kind']) {
    error('')
    setBusy(false)
    const type = blob.type.split(';')[0]
    if (
      (kind === 'photo' ? !type.startsWith('image/') : !type.startsWith('audio/')) ||
      !blob.size ||
      blob.size > 5000000 ||
      !/^(image\/(jpeg|webp|png|gif)|audio\/(ogg|webm|mp4|mpeg|wav))$/.test(type)
    )
      return error('Choose a supported file up to 5 MB.')
    const reader = new FileReader()
    setBusy(true)
    reader.onload = () => {
      setMedia((prev) => [...prev, { kind, data: String(reader.result) }].slice(0, 4))
      setBusy(false)
    }
    reader.onerror = () => {
      setBusy(false)
      error('Could not read the attachment.')
    }
    reader.readAsDataURL(blob.slice(0, blob.size, type))
  }
  const supported = !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
  async function start() {
    error('')
    setBusy(true)
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const r = new MediaRecorder(stream)
      mic.current = r
      const chunks: Blob[] = []
      const limit = setTimeout(() => {
        if (r.state === 'recording') r.stop()
      }, 120000)
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        clearTimeout(limit)
        r.stream.getTracks().forEach((t) => t.stop())
        if (mounted.current) {
          record(false)
          attach(new Blob(chunks, { type: r.mimeType || chunks[0]?.type }), 'audio')
        }
      }
      r.start()
      record(true)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      setBusy(false)
      error('Microphone unavailable. Check browser permissions or use a written note.')
    }
  }
  return (
    <Sheet
      back={custom?.back}
      title={capture ? 'Brain Dump' : entry ? 'Edit note' : (title ?? 'New journal entry')}
    >
      {panel}
      {visible(d,'talk')&&capture&&text.trim()&&!busy&&!returnToTour&&!d.drafts?.some(r=>r.id==='talk')&&<button className="outline" onClick={()=>show(<Talk seed={text}/>)}>Review text in Talk It Out</button>}
      {capture && !entry && !text && !media.length && !busy && <TalkButton />}
      {!blocked && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (!custom?.optional && !text.trim() && !media.length)
              return error('Add a thought or attachment first.')
            if (custom) {
              if (!busy) custom.commit(text, media)
              return
            }
            const note: Entry = {
              id: entry?.id ?? uid(),
              at: entry?.at ?? Date.now(),
              group: link || null,
              title: options.get(link) ?? (entry && !entry.group ? entry.title : (title ?? null)),
              text,
              media,
            }
            if (busy) return
            setBusy(true)
            if (capture) {
              const thoughts = entry
                ? d.thoughts.map((n) => (n.id === entry.id ? { ...n, text, media } : n))
                : [{ ...note, state: 'Inbox' as const }, ...d.thoughts]
              save({ thoughts }, () => {
                if (mounted.current) close()
                toast('Saved to Brain Dump.')
              })
              return
            }
            save(
              {
                entries: entry
                  ? d.entries.map((n) => (n.id === entry.id ? note : n))
                  : [note, ...d.entries],
              },
              () => {
                if (mounted.current) close()
                toast('Saved in Journal.')
              },
            )
          }}
        >
          {custom?.fields}
          {!custom && !capture && (
            <label>
              Link to an activity
              <select value={link} onChange={(e) => setLink(e.target.value)}>
                <option value="">General note</option>
                {[...options].map(([id, t]) => (
                  <option key={id} value={id}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label data-guide="noteText">
            {custom?.label ?? 'Your thoughts'}
            <textarea
              rows={6}
              value={text}
              maxLength={20000}
              onChange={(e) => setText(e.target.value)}
              placeholder="What would you like to remember?"
            />
          </label>
          <MediaList list={media} remove={(n) => setMedia(media.filter((_, i) => n !== i))} />
          {!returnToTour && media.length < 4 && (
            <>
              <div data-guide="noteMedia" className="row">
                <label className="outline file">
                  <ImagePlus />
                  Photo
                  <input
                    type="file"
                    disabled={busy}
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) attach(file, 'photo')
                      e.target.value = ''
                    }}
                  />
                </label>
                {supported && (
                  <button
                    type="button"
                    className="outline"
                    disabled={busy && !recording}
                    onClick={() => (recording ? mic.current?.stop() : start())}
                  >
                    {recording ? (
                      <>
                        <Square />
                        Stop recording
                      </>
                    ) : (
                      <>
                        <Mic />
                        Voice memo
                      </>
                    )}
                  </button>
                )}
              </div>
              <small>
                Up to four attachments, 5 MB each.{' '}
                {supported
                  ? 'Voice memos stop after two minutes.'
                  : 'Voice recording needs a supported browser on HTTPS.'}{' '}
                Only stored on this device.
              </small>
            </>
          )}
          {err && <p role="alert">{err}</p>}
          <button className="primary" disabled={busy}>
            {custom?.button ?? (capture ? 'Save thought' : 'Save note')}
          </button>
        </form>
      )}
    </Sheet>
  )
}
const stamp = (at: number) =>
  new Date(at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
export function Journal() {
  const { d, save, filter, setFilter, show, confirm } = useApp()
  const groups = new Map(d.series.map((s) => [s.group, s.task.title]))
  for (const s of [...d.sessions, ...d.entries])
    if (s.group && s.title && !groups.has(s.group)) groups.set(s.group, s.title)
  const [kind, select] = useState('All')
  const [limit, more] = useState(40)
  const rows = useMemo(() => {
    const notes = d.entries.filter((n) => kind !== 'Sessions' && (!filter || n.group === filter))
    const sessions = d.sessions.filter((s) => kind !== 'Notes' && (!filter || s.group === filter))
    return [...notes, ...sessions].sort(
      (a, b) => ('at' in b ? b.at : b.end) - ('at' in a ? a.at : a.end),
    )
  }, [d.entries, d.sessions, filter, kind])
  const active = d.changes.filter(
    (i) => i.status === 'Partial' && !i.deleted && (!filter || i.group === filter),
  )
  return (
    <div className="journal">
      <Heading title="Journal" subtitle="Your notes, reflections and time together.">
        {visible(d, 'nourish') && (
          <button data-guide="foodJournal" className="outline" onClick={() => show(<FoodJournal />)}>Food Journal</button>
        )}
        {visible(d,'dump')&&<button data-guide="dump" className="outline" onClick={() => show(<Thoughts />)}>
          Brain Dump
        </button>}
        {visible(d,'reflect')&&d.prefs.insights && (
          <button
            data-guide="reflect"
            className="outline"
            onClick={() => show(<Reflection end={dayOf()} />)}
          >
            Weekly reflection
          </button>
        )}
        <Tools only="playbook" />
        <JourneyLink />
        <Add text="New entry" action={() => show(<Note group={filter} />)} />
      </Heading>
      <div className="card stack">
        <div className="row" data-guide="historyFilters">
          <select
            aria-label="Activity history"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All activities</option>
            {[...groups].map(([id, n]) => (
              <option key={id} value={id}>
                {n}
              </option>
            ))}
          </select>
          <select data-guide="entryType" aria-label="Entry type" value={kind} onChange={(e) => select(e.target.value)}>
            {['All', 'Notes', 'Sessions'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>
        {active.map((i) => (
          <button
            key={i.key}
            className="between outline"
            onClick={() => show(<Details item={i} />)}
          >
            Continue {i.task.title} <ChevronRight />
          </button>
        ))}
        {!rows.length && (
          <div className="empty">
            <NotebookPen />
            <h2>Space for a thought</h2>
            <p>Notes and focus sessions appear here.</p>
          </div>
        )}
        {rows.slice(0, limit).map((r) =>
          'at' in r ? (
            <article key={r.id} className="journalRow stack compact">
              <div className="between">
                <div>
                  <strong>{r.title ?? 'General note'}</strong>
                  <small>{stamp(r.at)}</small>
                </div>
                <div className="row">
                  <button
                    className="icon"
                    data-guide="editNote" aria-label="Edit note"
                    onClick={() => show(<Note entry={r} />)}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="icon"
                    aria-label="Delete note"
                    onClick={() =>
                      confirm({
                        title: 'Delete this note?',
                        message: 'Its attachments will also be removed.',
                        accept: 'Delete note',
                        danger: true,
                        action: () => save({ entries: d.entries.filter((n) => n.id !== r.id) }),
                      })
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
              <p className="prose">{r.text}</p>
              <MediaList list={r.media} />
            </article>
          ) : (
            <article key={r.id} className="journalRow row">
              <Badge id={r.category} />
              <div className="grow">
                <strong>{r.title}</strong>
                <small>
                  {stamp(r.start)} – {stamp(r.end)}
                </small>
              </div>
              <div className="right">
                {r.outcome}
                <small>{spent(r.ms)}</small>
              </div>
            </article>
          ),
        )}
        {rows.length > limit && (
          <button className="outline" onClick={() => more(limit + 40)}>
            Show older entries ({rows.length - limit} left)
          </button>
        )}
      </div>
    </div>
  )
}
