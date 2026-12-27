import { useEffect, useRef, useState } from 'react'
import { useApp } from './context'
import {
  configured,
  checkpoint,
  exchange,
  signedIn,
  login,
  logout,
  type Remote,
  type Checkpoint,
} from '../core/connection'
import { project, importTrips } from '../core/localShopping'
import { reconcile, same, type Lists } from '../core/shopping'
export function SyncLine() {
  const { d, returnToTour } = useApp()
  const [last, mark] = useState<Checkpoint>()
  useEffect(() => {
    if (configured && !returnToTour)
      void checkpoint()
        .then(mark)
        .catch(() => {})
  }, [returnToTour])
  return (
    <small>
      Connected Shopping ·{' '}
      {!configured || returnToTour
        ? 'Not connected · service not configured'
        : !last
          ? 'No confirmed sync'
          : (same(
              project(
                d,
                last.base.map((t) => t.id),
              ),
              last.base,
            )
              ? 'Last synced '
              : 'Waiting to sync · last confirmation ') + new Date(last.at).toLocaleString()}
    </small>
  )
}
export function Connected() {
  const { d, save, status, storageError, returnToTour } = useApp()
  const latest = useRef(d)
  latest.current = d
  const [choices, resolve] = useState<Record<string, 'device' | 'account'>>({})
  const [remote, set] = useState<Remote>(),
    [last, mark] = useState<Checkpoint>(),
    [ids, select] = useState<string[]>([]),
    [message, say] = useState(''),
    [busy, wait] = useState(false)
  async function refresh() {
    wait(true)
    set(undefined)
    resolve({})
    try {
      const r = await exchange(),
        old = await checkpoint()
      if (old && old.subject !== r.subject) {
        say('Different account. Disconnect before switching libraries.')
        return
      }
      set(r)
      mark(old)
      select([...new Set([...(old?.base || []), ...r.lists].map((t) => t.id))])
      say('Review both lists before confirming.')
    } catch {
      say('Sync error · Keep your local copy. Retry or sign in again.')
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    if (!configured || returnToTour || !signedIn()) return
    void refresh()
    window.addEventListener('online', refresh)
    return () => window.removeEventListener('online', refresh)
  }, [returnToTour])
  if (returnToTour || !configured)
    return (
      <>
        <SyncLine />
        <p>
          Save on this device and use Settings → The Safety Net to export a backup. Check the file
          before transferring it. No shopping data is uploaded.
        </p>
      </>
    )
  const base = last?.base || [],
    mine = project(d, ids)
  const { merged, conflicts } = reconcile(base, mine, remote?.lists || [])
  for (const id of conflicts) {
    const result = (choices[id] === 'device' ? mine : remote?.lists)?.find((t) => t.id === id)
    if (choices[id] && result) merged.push(result)
  }
  const unresolved = conflicts.some((id) => !choices[id])
  function preview(lists: Lists) {
    return lists.map((t) => (
      <p key={t.id}>
        <strong>
          {t.name} · {t.status}
        </strong>{' '}
        {t.stops
          .map(
            (s) =>
              s.name +
              ' · ' +
              t.items
                .filter((i) => i.stop === s.id)
                .map((i) => (i.done ? '✓ ' : '') + i.quantity + ' ' + i.name)
                .join(', '),
          )
          .join(' / ')}
      </p>
    ))
  }
  async function commit() {
    if (!remote || storageError || unresolved || busy || status === 'Saving…') return
    wait(true)
    try {
      const removed = mine.filter((t) => !merged.some((m) => m.id === t.id)).map((t) => t.id)
      const journey = importTrips(d, merged, removed)
      const ok = await exchange({ ...remote, lists: merged })
      if (
        !same(ok.lists, merged) ||
        ok.subject !== remote.subject ||
        latest.current.journey !== d.journey
      )
        throw Error()
      say('Remote confirmed. Waiting for local save…')
      save({ journey }, () => {
        const receipt = { base: merged, subject: ok.subject, at: Date.now() }
        void checkpoint(receipt)
          .then(() => {
            mark(receipt)
            set(ok)
            resolve({})
            say('Synced')
          })
          .catch(() => say('Sync error · Checkpoint unavailable.'))
          .finally(() => wait(false))
      })
    } catch {
      wait(false)
      say('Sync error · Refresh and review both copies.')
    }
  }
  return (
    <>
      <SyncLine key={message} />
      <small>
        AWS · One linked library. Sign in again after restarting. Only selected trips, store names,
        item details and statuses are shared.
      </small>
      <p role="status">{message}</p>
      {!signedIn() ? (
        <button
          className="primary"
          onClick={() => void login().catch(() => say('Sign-in unavailable.'))}
        >
          Connect shopping account
        </button>
      ) : (
        <>
          <button className="outline" disabled={busy} onClick={refresh}>
            Refresh shopping lists
          </button>
          {remote && (
            <>
              <p>Previously connected trips stay selected. Include another trip below.</p>
              {d.journey.outings.map((t) => (
                <label key={t.id}>
                  <input
                    type="checkbox"
                    disabled={[...base, ...remote.lists].some((x) => x.id === t.id)}
                    checked={ids.includes(t.id)}
                    onChange={(e) =>
                      select(e.target.checked ? [...ids, t.id] : ids.filter((id) => id !== t.id))
                    }
                  />
                  {t.name}
                </label>
              ))}
              <h3>This device</h3>
              {preview(mine)}
              <h3>Account</h3>
              {preview(remote.lists)}
              <label>
                <input
                  type="checkbox"
                  checked={remote.voice}
                  onChange={(e) => set({ ...remote, voice: e.target.checked })}
                />
                Allow the linked Alexa skill to manage these trips
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={remote.details}
                  onChange={(e) => set({ ...remote, details: e.target.checked })}
                />
                Read item names aloud to anyone nearby
              </label>
              {conflicts.map((id) => (
                <label key={id}>
                  Both copies changed ·{' '}
                  {base.find((t) => t.id === id)?.name || mine.find((t) => t.id === id)?.name}
                  <select
                    value={choices[id] || ''}
                    onChange={(e) =>
                      resolve({ ...choices, [id]: e.target.value as 'device' | 'account' })
                    }
                  >
                    <option value="">Back up, then choose a copy</option>
                    <option value="device">
                      {mine.some((t) => t.id === id)
                        ? 'Keep this device’s trip'
                        : 'Delete on account'}
                    </option>
                    <option value="account">
                      {remote.lists.some((t) => t.id === id)
                        ? 'Keep account trip'
                        : 'Delete on this device'}
                    </option>
                  </select>
                </label>
              ))}
              {!unresolved && (
                <>
                  <h3>After sync</h3>
                  {preview(merged)}
                  <p>
                    Trips missing from this preview will be removed from the selected lists on both
                    sides. Back up before confirming.
                  </p>
                  <button
                    className="primary"
                    disabled={!!storageError || busy || status === 'Saving…'}
                    onClick={commit}
                  >
                    Confirm and sync both copies
                  </button>
                </>
              )}
            </>
          )}
          <button
            className="outline"
            disabled={busy}
            onClick={async () => {
              set(undefined)
              try {
                await logout()
                say('Disconnected here. Disable the skill in Alexa separately.')
              } catch {
                say('Signed out here. Revoke access in your account too.')
              }
            }}
          >
            Disconnect this device
          </button>
        </>
      )}
    </>
  )
}
