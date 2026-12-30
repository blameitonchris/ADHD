import { TalkButton } from './Talk'
import { StageLink } from './Proactive'
import { useDraft } from './Draft'
import { draftForms } from '../core/model'
import { JourneyLink } from './Journey'
import { BridgeLink } from './Intelligence'
import { useState } from 'react'
import { ChevronRight, FolderOpen, Play, Plus, Trash2 } from 'lucide-react'
import { type Project, uid } from '../core/model'
import { dayOf, spent, dateLabel } from '../core/time'
import { begin } from '../core/timer'
import { activities, belongs, projectTime } from '../core/projects'
import { useApp, Sheet } from './context'
import { Badge } from './common'
import { Note, MediaList } from './Journal'
export function Progress({ steps }: { steps: { done: boolean }[] }) {
  const done = steps.filter((s) => s.done).length
  return (
    <div className="row">
      <div className="grow meter">
        <i style={{ width: (100 * done) / Math.max(1, steps.length) + '%' }} />
      </div>
      <small>
        {done} of {steps.length} done
      </small>
    </div>
  )
}
export function Projects({ archived = false }: { archived?: boolean } = {}) {
  const { d, show } = useApp()
  const [archive, set] = useState(archived)
  const list = d.projects.filter((p) => (p.status === 'Archived') === archive)
  return (
    <section className="stack">
      <div className="between">
        <button data-guide="archive" className="outline" onClick={() => set(!archive)}>
          <FolderOpen />
          {archive ? 'All current' : 'Archive'}
        </button>
        <button data-guide="project" className="primary" onClick={() => show(<ProjectForm />)}>
          <Plus />
          New project
        </button>
      </div>
      {!list.length && (
        <div className="card empty">
          <FolderOpen />
          <h2>{archive ? 'No archived projects' : 'Make room for a bigger goal'}</h2>
          <p>
            {archive
              ? 'Completed projects can be archived at any time.'
              : 'Connect everyday activities to milestones, notes and focus time.'}
          </p>
        </div>
      )}
      <div className="grid2">
        {list.map((p) => (
          <button
            className="card stack project"
            key={p.id}
            onClick={() => show(<ProjectDetail id={p.id} />)}
          >
            <div className="row">
              <Badge id={p.category} />
              <div className="grow">
                <small>{p.status}</small>
                <h2>{p.title}</h2>
              </div>
              <ChevronRight />
            </div>
            {p.milestones.length ? (
              <Progress steps={p.milestones} />
            ) : (
              <small>No milestones yet</small>
            )}
            <small>
              {spent(projectTime(p, d.sessions))} logged{' '}
              {p.target && ' · Target ' + dateLabel(p.target)}
            </small>
          </button>
        ))}
      </div>
    </section>
  )
}
export function ProjectForm({ project, seed = '' }: { project?: Project; seed?: string }) {
  const { d, show } = useApp()
  const [p, set] = useState<Project>(
    () =>
      project ?? {
        id: uid(),
        title: seed.trim().slice(0, 160),
        description: seed.slice(0, 5000),
        category: 'general',
        start: dayOf(),
        target: null,
        status: 'Active',
        groups: [],
        milestones: [],
        history: [],
      },
  )
  const patch = (v: Partial<Project>) => set({ ...p, ...v })
  const recovery = useDraft(
    'project-' + (project?.id ?? 'new'),
    project ?? seed,
    p,
    set,
    draftForms.project,
    (v) => (project ? v.id === project.id : !d.projects.some((x) => x.id === v.id)),
  )
  if (recovery.blocked) return <Sheet title="Project draft">{recovery.panel}</Sheet>
  const groups = activities(d)
  return (
    <Sheet title={project ? 'Edit project' : 'New project'}>
      {recovery.panel}
      {!project && !p.title && !p.description && !p.milestones.length && <TalkButton />}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const next = {
            ...p,
            title: p.title.trim(),
            history: [
              { at: Date.now(), text: project ? 'Updated · ' + p.status : 'Created · ' + p.status },
              ...p.history,
            ],
          }
          recovery.commit(
            {
              projects: project
                ? d.projects.map((x) => (x.id === p.id ? next : x))
                : [next, ...d.projects],
            },
            () => show(<ProjectDetail id={p.id} />),
          )
        }}
      >
        <label data-guide="projectName">
          Project title
          <input
            required
            maxLength={160}
            value={p.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </label>
        <label>
          Description
          <textarea
            maxLength={5000}
            value={p.description}
            onChange={(e) => patch({ description: e.target.value })}
          />
        </label>
        <div className="grid2">
          <label>
            Category
            <select value={p.category} onChange={(e) => patch({ category: e.target.value })}>
              {d.categories
                .filter((c) => !c.hidden || c.id === p.category)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Status
            <select
              value={p.status}
              onChange={(e) => patch({ status: e.target.value as Project['status'] })}
            >
              {['Active', 'On hold', 'Completed', 'Archived'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Start date
            <input
              required
              type="date"
              min="1900-01-01"
              max="9999-12-31"
              value={p.start}
              onChange={(e) => patch({ start: e.target.value })}
            />
          </label>
          <label>
            Target date
            <input
              type="date"
              min={p.start}
              max="9999-12-31"
              value={p.target ?? ''}
              onChange={(e) => patch({ target: e.target.value || null })}
            />
          </label>
        </div>
        {p.milestones.map((m, n) => (
          <div className="row" key={m.id}>
            <input
              required
              aria-label={'Milestone ' + (n + 1)}
              maxLength={160}
              value={m.title}
              onChange={(e) =>
                patch({
                  milestones: p.milestones.map((x) =>
                    x === m ? { ...m, title: e.target.value } : x,
                  ),
                })
              }
            />
            <button
              type="button"
              aria-label="Remove milestone"
              className="icon"
              onClick={() => patch({ milestones: p.milestones.filter((x) => x !== m) })}
            >
              <Trash2 />
            </button>
          </div>
        ))}
        <button
          data-guide="milestones" className="link"
          type="button"
          onClick={() =>
            patch({ milestones: [...p.milestones, { id: uid(), title: '', done: false }] })
          }
        >
          <Plus />
          Add milestone
        </button>
        <details>
          <summary>Link activities ({p.groups.length})</summary>
          <small>
            Includes past and future sessions and journal notes for each activity, including
            repeats. Unlinking leaves the original records intact.
          </small>
          {[...new Set([...groups.keys(), ...p.groups])].map((g) => (
            <label className="row" key={g}>
              <input
                type="checkbox"
                checked={p.groups.includes(g)}
                onChange={(e) =>
                  patch({
                    groups: e.target.checked ? [...p.groups, g] : p.groups.filter((x) => x !== g),
                  })
                }
              />
              {groups.get(g) ?? 'Past activity'}
            </label>
          ))}
        </details>
        <button
          className="primary"
          disabled={
            recovery.submitting || !p.title.trim() || p.milestones.some((m) => !m.title.trim())
          }
        >
          Save project
        </button>
      </form>
    </Sheet>
  )
}
export function ProjectDetail({ id }: { id: string }) {
  const { d, show, save, start } = useApp()
  const p = d.projects.find((x) => x.id === id)!
  const [minutes, set] = useState(25)
  const groups = activities(d)
  const rows: { at: number; text: string; media?: import('../core/model').Entry['media'] }[] = [
    ...p.history,
    ...d.entries.filter((n) => belongs(p, n.group)),
    ...d.sessions
      .filter((s) => belongs(p, s.group))
      .map((s) => ({ at: s.end, text: s.title + ' · ' + s.outcome + ' · ' + spent(s.ms) })),
  ].sort((a, b) => b.at - a.at)
  return (
    <Sheet title={p.title}>
      <StageLink tool="stuck" subject={p.id} />
      <StageLink tool="ready" subject={p.id} />
      <BridgeLink project={p} />
      <JourneyLink project={p} tool="maps" />
      <div className="row">
        <Badge id={p.category} />
        <strong>
          {p.status} · {spent(projectTime(p, d.sessions))} invested
        </strong>
      </div>
      <small>
        Start {p.start} {p.target && ' · Target ' + p.target}
      </small>
      {p.description && <p className="prose">{p.description}</p>}
      {p.groups.length > 0 && (
        <small>Linked · {p.groups.map((g) => groups.get(g) ?? 'Past activity').join(', ')}</small>
      )}
      <button className="outline" onClick={() => show(<ProjectForm project={p} />)}>
        Edit project & links
      </button>
      {!!p.milestones.length && (
        <>
          <h3>Milestones</h3>
          <Progress steps={p.milestones} />
          {p.milestones.map((m) => (
            <label key={m.id} className="row">
              <input
                type="checkbox"
                checked={m.done}
                onChange={() =>
                  save({
                    projects: d.projects.map((x) =>
                      x === p
                        ? {
                            ...p,
                            milestones: p.milestones.map((y) =>
                              y === m ? { ...m, done: !m.done } : y,
                            ),
                            history: [
                              {
                                at: Date.now(),
                                text: (m.done ? 'Reopened · ' : 'Reached · ') + m.title,
                              },
                              ...p.history,
                            ],
                          }
                        : x,
                    ),
                  })
                }
              />
              {m.title}
            </label>
          ))}
        </>
      )}
      {p.status !== 'Archived' && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            start({
              ...begin(p.title, minutes * 60000, Date.now()),
              group: p.id,
              category: p.category,
            })
          }}
        >
          <label className="grow">
            Minutes
            <input
              type="number"
              required
              min={1}
              max={1440}
              value={minutes || ''}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          <button className="primary">
            <Play />
            Project focus
          </button>
        </form>
      )}
      <div className="between">
        <h3>History</h3>
        <button className="link" onClick={() => show(<Note group={p.id} title={p.title} />)}>
          <Plus />
          Add note
        </button>
      </div>
      {rows.map((r, n) => (
        <article className="journalRow" key={n}>
          <small>{new Date(r.at).toLocaleString()}</small>
          <p className="prose">{r.text}</p>
          {r.media && <MediaList list={r.media} />}
        </article>
      ))}
    </Sheet>
  )
}
