import {
  ArrowDown,
  ArrowUp,
  Coffee,
  Leaf,
  Palette,
  BookOpen,
  PawPrint,
  Utensils,
  BriefcaseBusiness,
  Heart,
  House,
  Dumbbell,
  Moon,
  Star,
  LockKeyhole,
  Plus,
} from 'lucide-react'
import { type CSSProperties, type ReactNode } from 'react'
import { type Item, type Category } from '../core/model'
import { useApp } from './context'
import { range, duration } from '../core/time'
export const icons = {
  leaf: Leaf,
  coffee: Coffee,
  art: Palette,
  book: BookOpen,
  dog: PawPrint,
  food: Utensils,
  work: BriefcaseBusiness,
  heart: Heart,
  home: House,
  run: Dumbbell,
  moon: Moon,
  star: Star,
}
export function useCategory(id: string) {
  const { d } = useApp()
  return d.categories.find((c) => c.id === id) ?? d.categories[0]
}
export function Badge({ id, category }: { id: string; category?: Category }) {
  const original = useCategory(id),
    c = category ?? original
  const Icon = icons[c.icon]
  return (
    <span className="badge" style={{ '--accent': c.color } as CSSProperties}>
      <Icon size={20} />
    </span>
  )
}
export function Summary({ item }: { item: Item }) {
  const t = item.task,
    c = useCategory(t.category)
  return (
    <div className="row">
      <Badge id={t.category} />
      <div className="grow">
        <strong>{t.title}</strong>
        <small>
          {t.fixed && <LockKeyhole size={13} />} {t.time ? range(t.time, t.minutes) : 'Anytime'} ·{' '}
          {duration(t.minutes)} · {c.name}
        </small>
      </div>
    </div>
  )
}
export function Move<T>({
  list,
  index,
  change,
}: {
  list: T[]
  index: number
  change: (v: T[]) => void
}) {
  function swap(n: number) {
    const copy = [...list]
    copy[index] = list[n]
    copy[n] = list[index]
    change(copy)
  }
  return (
    <div className="move">
      <button
        type="button"
        className="icon"
        aria-label="Move up"
        disabled={!index}
        onClick={() => swap(index - 1)}
      >
        <ArrowUp />
      </button>
      <button
        type="button"
        className="icon"
        aria-label="Move down"
        disabled={index === list.length - 1}
        onClick={() => swap(index + 1)}
      >
        <ArrowDown />
      </button>
    </div>
  )
}
export function Toggle({
  guide,
  children,
  value,
  change,
}: {
  children: ReactNode
  value: boolean
  guide?: string
  change: (b: boolean) => void
}) {
  return (
    <label data-guide={guide} className="toggle">
      <span>{children}</span>
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  )
}
export function Heading({
  title,
  subtitle,
  aside,
  children,
}: {
  title: string
  subtitle: string
  aside?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="heading between">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {aside}
      <div className="actions">{children}</div>
    </div>
  )
}
export function Add({ action, text = 'Add task' }: { action: () => void; text?: string }) {
  return (
    <button data-guide="add" className="primary" onClick={action}>
      <Plus />
      {text}
    </button>
  )
}
export function Choices<T extends string>({
  guide,
  options,
  value,
  change,
}: {
  guide?: string
  options: readonly T[]
  value: T
  change: (s: T) => void
}) {
  return (
    <div className="choices" data-guide={guide}>
      {options.map((n) => (
        <button
          type="button"
          data-guide={n}
          key={n}
          aria-pressed={value === n}
          onClick={() => change(n)}
        >
          {n}
        </button>
      ))}
    </div>
  )
}
