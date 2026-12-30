import {visible} from '../core/nourish'
import {Nourish} from './Nourish'
import { useState } from 'react'
import { Star, ArrowUp, ArrowDown, X } from 'lucide-react'
import { favorites, type Favorite, type Data } from '../core/model'
import { Sheet, useApp } from './context'
import { Toggle } from './common'
import { Talk } from './Talk'
import { Errands, Journey } from './Journey'
import { Rescue, Budget } from './Everyday'
import { Note } from './Journal'
import { StagePanel } from './Proactive'
import { Decide, Simplify } from './Intelligence'
import { BodyDouble } from './Companion'
import { Hub } from './Life'
import { dayOf } from '../core/time'

const suggested = () => favorites.slice(0, 3)
function enabled(d: Data, name: Favorite) {
  const hidden = d.proactive?.hidden ?? []
  switch (name) {
    case 'Nourish': return visible(d,'nourish')
    case 'Talk It Out':return visible(d,'talk')
    case 'Focus Rescue':return visible(d,'rescue')
    case 'Time budget':return visible(d,'budget')
    case 'Brain Dump':return visible(d,'dump')
    case 'Smart Errand Bundling':
      return !d.journey.disabled.includes('errands')
    case 'Friction Detective':
      return !hidden.includes('stuck')
    case 'What-If Machine':
      return !hidden.includes('whatif')
    case 'Mission Ready':
      return !hidden.includes('ready')
    case 'Help Me Decide':
      return !d.companion.disabled.includes('decide')
    case 'Simplify My Day':
      return !d.companion.disabled.includes('simplify')
    case 'My Life':
      return visible(d,'life')&&d.life.disabled.length < 5
    case 'My Journey':
      return visible(d,'journey')&&d.journey.disabled.length < 5
    default:
      return true
  }
}
function Shortcut({ name }: { name: Favorite }) {
  const { go, show } = useApp()
  function open() {
    if (name === 'At a Glance') return go('At a Glance')
    const panels = {Nourish:<Nourish/>,
      'Talk It Out': <Talk />,
      'Smart Errand Bundling': <Errands />,
      'Focus Rescue': <Rescue />,
      'Brain Dump': <Note capture />,
      'Friction Detective': <StagePanel tool="stuck" />,
      'What-If Machine': <StagePanel tool="whatif" />,
      'Mission Ready': <StagePanel tool="ready" />,
      'Help Me Decide': <Decide />,
      'Body Double': <BodyDouble />,
      'Simplify My Day': <Simplify />,
      'Time budget': <Budget day={dayOf()} />,
      'My Life': <Hub />,
      'My Journey': <Journey />,
    }
    show(panels[name])
  }
  return (
    <button className="outline" aria-label={'Favorite · ' + name} onClick={open}>
      {name}
    </button>
  )
}
export function Pins() {
  const { d, show } = useApp()
  const list = (d.prefs.favorites ?? suggested()).filter((n) => enabled(d, n))
  if (d.prefs.hideFavorites) return null
  return (
    <section className="pins8" aria-label="My Favorites">
      <button className="link" data-guide="favorites" aria-label="Edit My Favorites" onClick={() => show(<Favorites />)}>
        <Star aria-hidden /> My Favorites
      </button>
      {list.map((name) => (
        <Shortcut name={name} key={name} />
      ))}
    </section>
  )
}
export function Favorites() {
  const { d, prefs, close, go } = useApp()
  const [list, select] = useState<Favorite[]>(d.prefs.favorites ?? suggested()),
    [hide, toggle] = useState(!!d.prefs.hideFavorites)
  function move(i: number, delta: number) {
    const copy = list.slice()
    copy.splice(i + delta, 0, ...copy.splice(i, 1))
    select(copy)
  }
  return (
    <Sheet title="My Favorites">
      <p>
        Pin up to three shortcuts on Today. Remove one to make room for another. The full list stays
        in Show Me Around.
      </p>
      {list.map((n, i) => (
        <div className="row pinRow" key={n}>
          <strong className="grow">
            {n}
            {!enabled(d, n) && ' · Hidden'}
          </strong>
          <button
            className="icon"
            aria-label={'Move up ' + n}
            disabled={!i}
            onClick={() => move(i, -1)}
          >
            <ArrowUp />
          </button>
          <button
            className="icon"
            aria-label={'Move down ' + n}
            disabled={i === list.length - 1}
            onClick={() => move(i, 1)}
          >
            <ArrowDown />
          </button>
          <button
            className="icon"
            aria-label={'Remove ' + n}
            onClick={() => select(list.filter((x) => x !== n))}
          >
            <X />
          </button>
        </div>
      ))}
      <label>
        Pin a tool
        <select
          value=""
          disabled={list.length === 3}
          onChange={(e) => select([...list, e.target.value as Favorite])}
        >
          <option disabled value="">
            {list.length === 3 ? 'Three pinned' : 'Choose a tool'}
          </option>
          {favorites
            .filter((n) => !list.includes(n) && enabled(d, n))
            .map((n) => (
              <option key={n}>{n}</option>
            ))}
        </select>
      </label>
      <Toggle value={hide} change={toggle}>
        Hide My Favorites on Today
      </Toggle>
      <button
        className="primary"
        onClick={() => {
          prefs({ favorites: list, hideFavorites: hide })
          close()
        }}
      >
        Save favorites
      </button>
      <button
        className="outline"
        onClick={() => {
          select(suggested())
          toggle(false)
        }}
      >
        Restore suggested favorites
      </button>
      <button className="link" onClick={() => go('Show Me Around')}>
        Find all tools
      </button>
    </Sheet>
  )
}
