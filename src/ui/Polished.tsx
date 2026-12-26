import { lazy, Suspense } from 'react'
import { useApp } from './context'
import { Favorites } from './Favorites'
import { CalendarSettings } from './Calendar'
import { iphone } from '../core/device'
const Report = lazy(() => import('./Support').then((m) => ({ default: m.Report })))
const Sync = lazy(() => import('./Support').then((m) => ({ default: m.Sync })))
import { Comeback } from './Comeback'
export function Panel8({ tool }: { tool: string }) {
  return (
    <Suspense fallback={<p role="status">Opening…</p>}>
      {tool === 'pins8' ? (
        <Favorites />
      ) : tool === 'return8' ? (
        <Comeback />
      ) : tool === 'feedback8' ? (
        <Report />
      ) : tool === 'calendar8' ? (
        <CalendarSettings />
      ) : (
        <Sync />
      )}
    </Suspense>
  )
}
export function Help8() {
  const { show } = useApp()
  return (
    <section className="card stack">
      <h2>Help &amp; Support</h2>
      {Object.entries({
        pins8: 'My Favorites',
        return8: 'Gentle Comeback',
        feedback8: 'Report a Problem',
        calendar8: iphone ? 'Apple Calendar' : 'About Apple Calendar',
        sync8: 'Sync & Devices',
      }).map(([tool, name]) => (
        <button
          className="outline"
          key={tool}
          data-guide={tool}
          onClick={() => show(<Panel8 tool={tool} />)}
        >
          {name}
        </button>
      ))}
    </section>
  )
}
