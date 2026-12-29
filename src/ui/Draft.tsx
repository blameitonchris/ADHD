import { useLayoutEffect, useRef, useState } from 'react'
import type { ZodType } from 'zod'
import type { Data } from '../core/model'
import { useApp } from './context'
import { download } from '../core/storage'

function summary(raw: string) {
  try {
    const lines: string[] = []
    function collect(obj: unknown, depth: number) {
      if (!obj || typeof obj !== 'object' || depth > 6) return
      for (const [key, value] of Object.entries(obj)) {
        if (
          typeof value === 'string' &&
          value &&
          [
            'name',
            'text',
            'description',
            'notes',
            'title',
            'place',
            'quantity',
            'address',
            'shopping',
            'day',
            'time',
          ].includes(key)
        )
          lines.push(value)
        if (key === 'media' && Array.isArray(value) && value.length)
          lines.push(value.length + ' attachments')
        if (typeof value === 'object') collect(value, depth + 1)
      }
    }
    collect(JSON.parse(raw), 0)
    return lines.join('\n') || 'No written details yet.'
  } catch {
    return raw
  }
}
// One recoverable draft per editor and target. Final save removes it in the same snapshot.
export function useDraft<T>(
  id: string,
  source: unknown,
  value: T,
  restore: (x: T) => void,
  schema: ZodType<T>,
  valid: (x: T) => boolean = () => true,
) {
  const { d, save, status, confirm } = useApp()
  const [base] = useState(() => JSON.stringify(source))
  const encoded = JSON.stringify(value)
  const last = useRef(encoded)
  const [previous, offer] = useState(() => (id ? d.drafts?.find((x) => x.id === id) : undefined))
  const [review, view] = useState(false)
  const [dirty, change] = useState(false)
  const [submitting, lock] = useState(false)
  const pending = useRef<(() => void) | null>(null)
  const finished = useRef(false)
  const drafts = (d.drafts ?? []).filter((x) => x.id !== id)
  const flush = () => {
    const fn = pending.current
    pending.current = null
    if (!finished.current) fn?.()
  }
  useLayoutEffect(() => {
    if (!id || previous || last.current === encoded || finished.current) return
    last.current = encoded
    change(true)
    pending.current = () =>
      save({ drafts: [...drafts, { id, base, value: encoded, at: Date.now() }] })
    const t = setTimeout(flush, 300)
    return () => clearTimeout(t)
  }, [encoded, previous, id])
  useLayoutEffect(() => {
    const hide = () => {
      if (document.hidden) flush()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])
  function commit(patch: Partial<Data>, after?: () => void, completedCapture?:string) {
    if (finished.current || previous) return
    finished.current = true
    lock(true)
    pending.current = null
    save(id ? { ...patch, drafts: completedCapture?drafts.filter(x=>x.id!==completedCapture):drafts } : patch, after)
  }
  let recovered: T | undefined
  if (previous && previous.base === base) {
    try {
      const v = schema.parse(JSON.parse(previous.value))
      if (valid(v)) recovered = v
    } catch {
      /* offer export only */
    }
  }
  const panel = previous ? (
    <section className="compassCard stack">
      <strong>You have an unfinished draft. Would you like to continue?</strong>
      <small>{new Date(previous.at).toLocaleString()}</small>
      {!recovered && (
        <p>
          The record changed or this draft cannot be safely resumed. Review it before discarding.
        </p>
      )}
      {review && (
        <textarea rows={6} readOnly aria-label="Draft contents" value={summary(previous.value)} />
      )}
      <div className="actions">
        {recovered && (
          <button
            type="button"
            className="primary"
            onClick={() => {
              restore(recovered!)
              offer(undefined)
            }}
          >
            Resume Draft
          </button>
        )}
        <button type="button" className="outline" onClick={() => view(!review)}>
          Review Draft
        </button>
        {review && (
          <button
            type="button"
            className="outline"
            onClick={() => download(previous.value, 'application/json', 'draft.json')}
          >
            Export draft
          </button>
        )}
        <button
          type="button"
          className="outline"
          onClick={() =>
            confirm({
              title: 'Discard unfinished draft?',
              message: 'This removes only the unfinished copy.',
              accept: 'Discard draft',
              danger: true,
              action: () => save({ drafts }, () => offer(undefined)),
            })
          }
        >
          Discard Draft
        </button>
      </div>
    </section>
  ) : dirty && !submitting ? (
    <small>
      Unsaved changes ·{' '}
      {status === 'Saving…' ? 'Saving draft…' : 'Finish with the save button below.'}
    </small>
  ) : null
  return { panel, commit, blocked: !!previous, submitting }
}
