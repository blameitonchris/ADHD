import {visible} from '../core/nourish'
import {Personalize} from './Yours'
import {MealNotice} from './Nourish'
import {VoiceCenter} from './Voice'
import {disconnect} from './Calendar'
import {erasedPreferences} from '../core/storage'
import {Help8} from './Polished'
import {iphone} from '../core/device'
import {PermissionCenter} from './IPhone'
import { GlanceSettings } from './Glance'
import { StageLink, StageSettings, recordExport } from './Proactive'
import { Discovery } from './Discover'
import { JourneySettings } from './Journey'
import { themeAt } from '../core/appearance'
import { LifeSettings } from './Life'
import { ToolSettings } from './Intelligence'
import { dayOf } from '../core/time'
import { EverydaySettings } from './Everyday'
import { useState } from 'react'
import {
  Bell,
  Download,
  Upload,
  Trash2,
  Plus,
  Pencil,
  ChevronRight,
  Check,
  Compass,
} from 'lucide-react'
import { type Category, type Data, uid } from '../core/model'
import { initial, onDay, removeSamples } from '../core/schedule'
import { serializeBackup, backup, inspectBackup, archiveBackup, backupText } from '../core/storage'
import { enableAudio } from '../core/reminders'
import { Sheet, useApp } from './context'
import { Toggle, Choices, Heading, Badge, icons } from './common'
import { Editor, limitation } from './Tasks'

export function Profile() {
  const {
    d: { prefs: p },
    prefs,
    now,
  } = useApp()
  const [warning, warn] = useState(false)
  return (
    <>
      <label>
        Preferred name
        <input
          maxLength={50}
          placeholder="What should we call you?"
          value={p.name}
          onChange={(e) => prefs({ name: e.target.value })}
        />
      </label>
      <strong>Appearance</strong>
      <Choices
        guide="appearance"
        options={['Light', 'Dark', 'Auto'] as const}
        value={p.theme}
        change={(theme) =>
          prefs(
            theme === 'Auto'
              ? { theme, lightAt: p.lightAt ?? '07:00', darkAt: p.darkAt ?? '19:00' }
              : { theme },
          )
        }
      />
      {p.theme === 'Auto' && (
        <div className="stack">
          <small>Currently using {themeAt(p, new Date(now))} Mode · local clock</small>
          <div className="grid2">
            {(['lightAt', 'darkAt'] as const).map((k) => (
              <label key={k}>
                {k === 'lightAt' ? 'Light' : 'Dark'} Mode begins
                <input
                  type="time"
                  value={p[k] ?? (k === 'lightAt' ? '07:00' : '19:00')}
                  onChange={(e) => {
                    const t = e.target.value
                    if (!t) return
                    const conflict =
                      t === (k === 'lightAt' ? (p.darkAt ?? '19:00') : (p.lightAt ?? '07:00'))
                    warn(conflict)
                    if (!conflict) prefs({ [k]: t })
                  }}
                />
              </label>
            ))}
          </div>
          {warning && <small role="alert">Choose two different times.</small>}
        </div>
      )}
    </>
  )
}
export function Categories() {
  const { d, save } = useApp()
  return (
    <div className="chips">
      {d.categories.map((c) => (
        <button
          type="button"
          key={c.id}
          className={c.hidden ? 'outline' : 'primary'}
          aria-pressed={!c.hidden}
          disabled={c.id === 'general'}
          onClick={() =>
            save({
              categories: d.categories.map((x) =>
                x.id === c.id ? { ...x, hidden: !x.hidden } : x,
              ),
            })
          }
        >
          {!c.hidden && <Check size={14} />}
          {c.name}
        </button>
      ))}
    </div>
  )
}
export function Welcome() {
  const { d, save, close, show, go, toast } = useApp()
  const [useSamples, setSamples] = useState(d.series.some((s) => s.task.sample))
  const locked =
    d.changes.some((c) => c.key === d.timer?.key && c.task.sample) ||
    d.series.some((s) => s.task.sample && d.timer?.key?.startsWith(s.id + '_'))
  function apply(add: boolean) {
    const now = new Date()
    const hasSamplesToday = onDay(d, dayOf(now)).some((row) => row.task.sample)
    const include = useSamples && !hasSamplesToday ? initial(true, now) : null
    save({
      prefs: { ...d.prefs, setup: true },
      ...(!useSamples
        ? removeSamples(d)
        : include
          ? {
              series: [...d.series, ...include.series],
              changes: [...d.changes, ...include.changes],
            }
          : {}),
    })
    if (add) show(<Editor />)
    else if (useSamples) {
      go('Today')
      toast(
        include
          ? 'Sample activities added to today’s timeline.'
          : 'Sample activities are already on today’s timeline.',
      )
      requestAnimationFrame(() =>
        document.querySelector('.timeline')?.scrollIntoView({ block: 'center' }),
      )
    } else close()
  }
  return (
    <Sheet title="Make it yours">
      <p className="script">Your day. Your path. Your pace.</p>
      <Profile />
      <h3>Choose your categories</h3>
      <Categories />
      {locked ? (
        <small>Finish your sample timer before removing sample tasks.</small>
      ) : (
        <Toggle value={useSamples} change={setSamples}>
          Include sample activities
        </Toggle>
      )}
      <small>
        Try a sample day or start fresh. Your own tasks, sessions and notes will stay. Profile and
        category changes save as you go.
      </small>
      <p>
        Give a task a start time to set a reminder. Tap <b>Start focus</b> when you’re ready. You
        can pause at any time.
      </p>
      <button className="primary" onClick={() => apply(true)}>
        Add my first task
      </button>
      <button className="outline" onClick={() => apply(false)}>
        {useSamples ? 'Use sample day' : 'Continue without samples'}
      </button>
    </Sheet>
  )
}
export function CategoryEditor({ category }: { category?: Category }) {
  const { save, d, close } = useApp()
  const [c, set] = useState<Category>(
    category ?? { id: uid(), name: '', color: '#437456', icon: 'star' },
  )
  return (
    <Sheet title={category ? 'Edit category' : 'New category'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (!c.name.trim()) return
          save({
            categories: category
              ? d.categories.map((x) => (x.id === c.id ? c : x))
              : [...d.categories, c],
          })
          close()
        }}
      >
        <label>
          Name
          <input
            required
            value={c.name}
            maxLength={60}
            onChange={(e) => set({ ...c, name: e.target.value })}
          />
        </label>
        <label>
          Color
          <input
            type="color"
            value={c.color}
            onChange={(e) => set({ ...c, color: e.target.value })}
          />
        </label>
        <div className="chips">
          {(Object.keys(icons) as Category['icon'][]).map((name) => {
            const Icon = icons[name]
            return (
              <button
                type="button"
                className={c.icon === name ? 'primary' : 'outline'}
                key={name}
                aria-label={name}
                aria-pressed={c.icon === name}
                onClick={() => set({ ...c, icon: name })}
              >
                <Icon />
              </button>
            )
          })}
        </div>
        <button disabled={!c.name.trim()} className="primary">
          Save category
        </button>
      </form>
    </Sheet>
  )
}
function Reminders() {
  const {
    d: { prefs: p },
    prefs,
  } = useApp()
  const [err, error] = useState('')
  const notify =
    typeof Notification !== 'undefined' &&
    typeof Notification.requestPermission === 'function' &&
    window.isSecureContext
  return (
    <section className="card stack">
      <h2 data-guide="reminders">Reminders</h2>
      <Toggle value={p.reminders} change={(reminders) => prefs({ reminders })}>
        In-app reminders
      </Toggle>
      {p.reminders && (
        <>
          <Toggle value={p.warning} change={(warning) => prefs({ warning })}>
            Five minutes left in focus
          </Toggle>
          <Toggle value={p.transition} change={(transition) => prefs({ transition })}>
            Advance warning for tasks without a reminder
          </Toggle>
          <label>
            {p.transition && (
              <select
                aria-label="Advance warning"
                value={p.lead ?? 15}
                onChange={(e) => prefs({ lead: +e.target.value })}
              >
                {[5, 10, 15, 30].map((n) => (
                  <option key={n} value={n}>
                    {n} minutes before
                  </option>
                ))}
              </select>
            )}
          </label>
          <label>
            Focus check-in interval (minutes, 0 turns it off)
            <input
              type="number"
              min={0}
              max={1440}
              defaultValue={p.interval}
              onChange={(e) => {
                if (e.target.validity.valid) prefs({ interval: +e.target.value })
              }}
            />
          </label>
          <Toggle value={p.quiet} change={(quiet) => prefs({ quiet })}>
            Quiet hours
          </Toggle>
          {p.quiet && (
            <div className="grid2">
              <label>
                From
                <input
                  type="time"
                  value={p.from}
                  onChange={(e) => e.target.value && prefs({ from: e.target.value })}
                />
              </label>
              <label>
                To
                <input
                  type="time"
                  value={p.to}
                  onChange={(e) => e.target.value && prefs({ to: e.target.value })}
                />
              </label>
            </div>
          )}
          <small>Quiet hours keep reminders in your inbox without sounds or alerts.</small>
          <Toggle
            value={p.sound}
            change={async (sound) => {
              if (sound)
                try {
                  await enableAudio()
                } catch {
                  return error('Sound is unavailable in this browser.')
                }
              prefs({ sound })
            }}
          >
            Soft chime
          </Toggle>
          {!iphone&&<><p role="status">
            Browser permission ·{' '}
            {notify
              ? Notification.permission === 'default'
                ? 'Not requested'
                : Notification.permission
              : 'Unavailable'}
            . Browser alerts are{' '}
            {notify && p.push && Notification.permission === 'granted' ? 'on' : 'off'}. System
            previews hide activity names. Details stay in the app.
          </p>
          {notify ? (
            <button
              className="outline"
              onClick={async () => {
                try {
                  const enabled = p.push && Notification.permission === 'granted'
                  if (enabled) {
                    prefs({ push: false })
                    return
                  }
                  if (Notification.permission === 'denied') {
                    error(
                      'Permission unavailable. Allow notifications in your browser’s site settings first.',
                    )
                    return
                  }
                  const permission = await Notification.requestPermission()
                  prefs({ push: permission === 'granted' })
                  error(
                    permission === 'granted'
                      ? ''
                      : 'Permission unavailable. Check browser site settings.',
                  )
                } catch {
                  error('Browser alerts are unavailable here.')
                }
              }}
            >
              <Bell />
              {p.push && Notification.permission === 'granted' ? 'Turn off' : 'Enable'} browser
              notifications
            </button>
          ) : (
            <small>System notifications need a supported browser and secure connection.</small>
          )}
          </>}
          {err && <p role="alert">{err}</p>}
        </>
      )}
      <small>{limitation} {!iphone&&'Sound may need a tap in each new tab.'}</small>
    </section>
  )
}
function DataSettings() {
  const { d, save, confirm, toast, go, setFilter } = useApp()
  const [err, error] = useState('')
  const [storage, status] = useState('')
  const [packing, pack] = useState(false)
  function replace(next: Data, erase=false) {
    if(erase) erasedPreferences.add(next.prefs)
    setFilter('')
    save(
      { proactive: undefined, drafts: undefined, learn: undefined, tour6: undefined, ...next },
      () => {
        if(erase){
          if(iphone)disconnect()
          try{localStorage.removeItem('direction.lastActive')}catch{ /* Storage may be unavailable */ }
        }
        go('Today')
        toast('Your local data was updated.')
      },
    )
  }
  async function restore(file: File) {
    error('')
    try {
      const {
        data: next,
        version,
        exportedAt,
        photos,
        recordings,
      } = inspectBackup(await backupText(file))
      confirm({
        title: 'Replace all local data?',
        message: `Data version ${version} · ${exportedAt ? new Date(exportedAt).toLocaleString() : 'Legacy export without a date'}. ${next.series.length} plans, ${next.projects.length} projects, ${next.proactive?.blocks.length ?? 0} obstacles, ${next.proactive?.lists.length ?? 0} preparation lists, ${next.proactive?.templates.length ?? 0} templates, ${next.companion.strategies.length} strategies, ${next.life.areas.length} life areas, ${next.life.letters.length} letters, ${next.life.routines.length} routines, ${next.life.experiments.length} experiments, ${next.life.people.length} connections, ${next.journey.maps.length} journeys, ${next.journey.outings.length} outings, ${next.journey.outings.reduce((n, o) => n + (o.items?.length ?? 0), 0)} shopping items, ${next.drafts?.length ?? 0} drafts, ${next.journey.wins.length} wins, ${next.journey.sections.length} manual sections, ${next.journey.chapters.length} chapters, ${next.sessions.length} sessions, ${next.entries.length} notes, ${next.thoughts.length} thoughts, photos · ${photos}, recordings · ${recordings}. Timer · ${next.timer ? (next.timer.running === null ? 'paused' : 'running since its original start') : 'none'}. This replaces all local records and settings, including the current timer. No merging. Browser alerts and chimes will be off. Export your current copy first.`,
        danger: true,
        accept: 'Replace my data',
        action: () => replace(next),
      })
    } catch (e) {
      const reason =
        e instanceof SyntaxError
          ? 'Invalid JSON.'
          : file.name.endsWith('.gz')
            ? 'Check the archive or expand it and import the JSON.'
            : 'Check the version, duplicate IDs, media and timer links.'
      error('Couldn’t read this backup. ' + reason + ' Nothing changed.')
    }
  }
  return (
    <section className="card stack">
      <h2 data-guide="backup" tabIndex={-1} id="backups">
        Privacy & backups
      </h2>
      <StageLink tool="safety" /><small>Unencrypted backups include private meals, photos, mood entries, drafts and dashboard choices. Keep them somewhere private.</small>
      {iphone?<p>Stored in this app on this iPhone, separately from Safari. No automatic sync. Deleting the app may erase your library. Export a private backup including saved coordinates, recordings and drafts. Restoring turns off system alerts and arrivals.</p>:<><p>
        Records stay in this browser profile without app-level encryption. Anyone with access to
        this profile may see them. Sharing is optional. Clearing site data, storage limits or device
        loss may erase your history.
      </p>
      <small>
        Safari and a Home Screen app may have separate libraries. Open the same one each time.
        Export regularly. Your JSON includes unfinished drafts, notes and attachments in plain,
        unencrypted form. Keep it private.
      </small></>}
      <button
        data-guide="export"
        className="primary"
        onClick={async() => {
          error('')
          try {
            inspectBackup(serializeBackup(d))
            if(await backup(d)===false)return
            recordExport()
          } catch {
            error('Could not prepare the file. Check free memory and try again.')
          }
        }}
      >
        <Download />
        Export backup
      </button>
      {typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined' && (
        <button
          disabled={packing}
          className="outline"
          onClick={async () => {
            pack(true)
            error('')
            try {
              inspectBackup(serializeBackup(d))
              if(await archiveBackup(d)===false)return
              recordExport()
            } catch {
              error('Compression unavailable or over 128 MiB. Use Export backup for JSON.')
            } finally {
              pack(false)
            }
          }}
        >
          {packing ? 'Preparing archive…' : 'Export compressed backup'}
        </button>
      )}
      <label className="outline file">
        <Upload />
        Import backup
        <input
          type="file"
          accept="application/json,.json,.gz,application/gzip"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) restore(f)
            e.target.value = ''
          }}
        />
      </label>
      {err && <p role="alert">{err}</p>}
      {!iphone && typeof navigator.storage?.persist === 'function' && (
        <>
          <small>
            Ask this browser to reduce automatic storage cleanup for this site. Keep backups even if
            granted. Clearing site data still erases records.
          </small>
          <button
            className="outline"
            onClick={async () => {
              try {
                status(
                  (await navigator.storage.persist())
                    ? 'Persistent storage granted.'
                    : 'Browser kept standard storage. Keep regular backups.',
                )
              } catch {
                status('Storage protection unavailable.')
              }
            }}
          >
            Request persistent storage
          </button>
          <small role="status">{storage}</small>
        </>
      )}
      <button
        className="link red"
        onClick={() =>
          confirm({
            title: 'Erase all local data?',
            message:
              iphone ? 'This erases all records and media from this app on this iPhone. Export a backup first.' : 'This permanently removes all activities, settings, sessions, notes and media from this browser. Export a backup first if you want to keep them.',
            accept: 'Erase everything',
            danger: true,
            action: () => replace(initial(false),true),
          })
        }
      >
        <Trash2 />
        Delete all local data
      </button>
    </section>
  )
}
export function Settings() {
  const { d, prefs, show } = useApp()
  const p = d.prefs
  return (
    <>
      <Heading title="Settings" subtitle="Make Direction feel like your own.">
        <Discovery />
      </Heading>
      <div className="settings grid2">
        <div className="stack">
          <section className="card stack">
            <h2 data-guide="personalize">Personalize</h2>
            <Profile />
            <Toggle guide="largeText" value={p.large} change={(large) => prefs({ large })}>
              Larger text
            </Toggle>
            <Toggle value={p.reduce} change={(reduce) => prefs({ reduce })}>
              Reduce motion
            </Toggle>
            <Toggle value={p.motivation} change={(motivation) => prefs({ motivation })}>
              Encouraging messages
            </Toggle>
            <Toggle value={p.insights} change={(insights) => prefs({ insights })}>
              Show Insights
            </Toggle>
            <button className="outline" onClick={() => show(<Welcome />)}>
              <Compass />
              Setup & sample activities
            </button>
          </section>
          <section className="card stack">
            <h2 data-guide="categories">Categories</h2>
            <small>Select categories to show in your task editor.</small>
            <Categories />
            <div className="stack compact">
              {d.categories
                .filter((c) => !c.hidden)
                .map((c) => (
                  <button
                    className="row"
                    key={c.id}
                    onClick={() => show(<CategoryEditor category={c} />)}
                  >
                    <Badge id={c.id} />
                    <span className="grow">{c.name}</span>
                    <Pencil />
                  </button>
                ))}
            </div>
            <button className="outline" onClick={() => show(<CategoryEditor />)}>
              <Plus />
              New category
            </button>
          </section>
        </div>
        <div className="stack">
          {iphone?<div data-guide="phone"><PermissionCenter/></div>:<section className="card stack">
            <h2 data-guide="phone">On your phone</h2>
            <details>
              <summary>Install & use offline</summary>
              <p>
                Load this page online first. In Android Chrome, open the menu and choose Install app
                or Add to Home screen. On iPhone, open this site in Safari and choose Share → Add to
                Home Screen. Choose Open as Web App if offered.
              </p>
              <p>
                Availability varies. Open the installed app online once, then try it offline. If the
                new app opens empty, return to the original browser and export a backup before
                transferring your data.
              </p>
            </details>
          </section>}
          <Personalize/><Help8/>{visible(d,'voice')&&<VoiceCenter/>}
          <EverydaySettings />
          <ToolSettings />
          <button className="outline" onClick={() => show(<GlanceSettings />)}>
            Always in View
          </button>
          <StageSettings />
          <LifeSettings />
          <JourneySettings />
          <Reminders />
          <DataSettings />
        </div>
      </div>
    </>
  )
}
export function Inbox() {
  const { d, save, go } = useApp()
  return (
    <Sheet title="Reminders">
      {!d.notices.length ? (
        <div className="empty">
          <Bell />
          <h3>All quiet for now</h3>
          <p>Activity reminders and focus check-ins will appear here.</p>
        </div>
      ) : (
        <>
          <button
            className="link"
            onClick={() => save({ notices: d.notices.map((n) => ({ ...n, read: true })) })}
          >
            Mark all read
          </button>
          {d.notices.map((n) => {
 const key=n.id.split('@')[0]
 const item=!n.read&&visible(d,'nourish')&&/^.+_\d{4}-\d\d-\d\d$/.test(key)?(d.changes.find(i=>i.key===key)??onDay(d,key.slice(-10)).find(i=>i.key===key)):undefined
 return (
            <div className="journalRow" key={n.id}>
              <strong>
                {!n.read ? 'New · ' : ''}
                {n.text.replace(' · ' + dayOf() + ' at ', ' · Today at ')}
              </strong>
              <small>{new Date(n.at).toLocaleString()}</small>{item?.task.meal&&!item.deleted&&item.status==="Planned"&&<MealNotice item={item} id={n.id}/>}
            </div>
          )})}
        </>
      )}
      <small>{limitation}</small>
      <button className="outline" onClick={() => go('Settings')}>
        Reminder settings <ChevronRight />
      </button>
    </Sheet>
  )
}
