import { configured } from '../core/connection'
import { SyncLine } from './Connected'
import { useState } from 'react'
import { iphone } from '../core/device'
import { download, localStats } from '../core/storage'
import { Sheet, useApp } from './context'
import { Toggle } from './common'

const issues = [
  "Something isn't saving",
  'Shopping list problem',
  'Notification problem',
  'Location problem',
  'Widget or Lock Screen problem',
  'Focus timer problem',
  'Display or navigation problem',
  'Other problem',
]
export function Report() {
  const { returnToTour } = useApp()
  const [category, set] = useState(issues[0]),
    [body, edit] = useState(''),
    [tech, include] = useState(false),
    [status, tell] = useState('')
  const [when] = useState(() => new Date().toISOString().slice(0, 16) + ' UTC')
  const version = navigator.userAgent.match(
    /(?:iPhone OS |Firefox\/|Edg\/|Chrome\/|Version\/)\d+(?:[._]\d+)?/,
  )?.[0]
  const text = [
    'All Days Have Direction · ' + category,
    body.trim(),
    ...(tech
      ? [
          'Stage 10 · ' + (iphone ? 'iPhone app' : 'Web') + ' · ' + (version ?? 'version unknown'),
          when + ' · ' + (navigator.onLine ? 'Online' : 'Offline'),
        ]
      : []),
  ].join('\n')
  async function send(action: string) {
    if (returnToTour || !body.trim()) return
    try {
      if (action === 'copy') {
        await navigator.clipboard.writeText(text)
        tell('Report copied.')
      } else if (action === 'share') {
        await navigator.share({ text })
        tell('Share sheet closed.')
      } else {
        const result = await download(text, 'text/plain', 'direction-report.txt')
        tell(result === false ? 'No file saved.' : 'Check Files or Downloads for your report.')
      }
    } catch {
      tell('Action canceled or unavailable. You can select and copy the preview.')
    }
  }
  return (
    <Sheet title="Report a Problem">
      <label>
        Problem category
        <select value={category} onChange={(e) => set(e.target.value)}>
          {issues.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        What happened?
        <textarea
          maxLength={1200}
          rows={4}
          value={body}
          onChange={(e) => edit(e.target.value)}
          placeholder="What did you try? What did you expect?"
        />
      </label>
      <small>
        Leave out names, addresses and private details. Only the text below will be shared.
      </small>
      <Toggle value={tech} change={include}>
        Include app, system version, time and connection
      </Toggle>
      <h3>Report preview</h3>
      <p className="compassCard prose">{text}</p>
      {returnToTour ? (
        <small>Practice only. Sharing is disabled.</small>
      ) : (
        <>
          <div className="actions">
            <button className="primary" disabled={!body.trim()} onClick={() => send('copy')}>
              Copy report
            </button>
            {typeof navigator.share === 'function' && (
              <button className="outline" disabled={!body.trim()} onClick={() => send('share')}>
                Share report
              </button>
            )}
            <button className="outline" disabled={!body.trim()} onClick={() => send('file')}>
              Save report
            </button>
          </div>
          <small>
            Choose Telegram if it appears in Share, or paste the copied text into a message. Nothing
            is sent automatically.
          </small>
          <small role="status">{status}</small>
        </>
      )}
    </Sheet>
  )
}
export function Sync() {
  const { returnToTour, go, status, storageError } = useApp()
  const stats = localStats()
  return (
    <Sheet title="Sync & Devices">
      {configured ? (
        <p>
          Full-library sync is unavailable. Manage selected lists in Settings → Voice Assistants
          &amp; Connections.
        </p>
      ) : (
        <>
          <h3>Local only · Cloud sync unavailable</h3>
          <p>
            No service connected. Never synced. No uploads queued or remote conflicts checked.
            There’s no account to disconnect.
          </p>
        </>
      )}
      <SyncLine />
      <small>
        {returnToTour ? 'Practice library' : storageError || status || 'Local library open'}
      </small>
      {!returnToTour && (
        <small>
          {stats.tracked} local revision markers, including {stats.deleted} deletions. These stay on
          this device.
        </small>
      )}
      <p>
        To move your library, open Settings → Privacy &amp; backups and export a complete backup.
        Check the file, transfer it privately, then import on the other device.
      </p>
      <p>
        Import replaces the destination library. Back up both devices first and keep both copies if
        you’ve made changes on each.
      </p>
      <button
        className="primary"
        onClick={() => {
          go('Settings')
          requestAnimationFrame(() =>
            document.getElementById('backups')?.scrollIntoView({ block: 'center' }),
          )
        }}
      >
        Go to backup controls
      </button>
    </Sheet>
  )
}
