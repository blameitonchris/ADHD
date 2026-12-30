import { useLayoutEffect, useRef, useState } from 'react'
import { Compass, Pause, ArrowRight } from 'lucide-react'
import { useApp } from './context'
import { useGuide } from './useGuide'
import { visible, option } from '../core/nourish'
import { chapters, sections, type Step } from './chapters'

const previews: Record<string, string> = {
  add: 'Preview task editor',
  quick: 'Explore Quick actions',
  decide: 'See a sample suggestion',
  reset: 'Preview a changed day',
  focus: 'Preview Quick focus',
  dump: 'Preview Brain Dump',
  yours10: 'Explore a sample layout',
}

function locationFor(step: Step) {
  const project = 'Planner → Projects → Make spaghetti'
  if (step.panel === 'dinner') {
    switch (step.target) {
      case 'stuck':
        return project + ' → Help Me Get Unstuck'
      case 'supply':
        return project + ' → Help Me Get Unstuck → I need supplies or materials → Missing item'
      case 'whatif':
        return 'Planner → Smart Errand Bundling → Saved outings → Grocery trip'
      case 'checkReady':
        return project + ' → Mission Ready'
      case 'resumeDinner':
        return project + ' → Pick Up Where You Left Off'
    }
  }
  const paths = {
    inbox: 'Journal → Brain Dump → Talk It Out',
    note: 'Journal → New entry',
    appleStop: 'Planner → Smart Errand Bundling → Saved outings → Use My Location',
    talk7:
      step.page === 'Journal'
        ? 'Journal → Brain Dump → Talk It Out'
        : 'Today → Quick actions → Talk It Out',
    review7:
      step.page === 'Journal'
        ? 'Journal → Brain Dump → Talk It Out → Organize My Thoughts'
        : 'Today → Quick actions → Talk It Out → Organize My Thoughts',
    view7: 'Today → Quick actions → At a Glance',
    privacy7: 'Settings → Always in View',
    actions: 'Today → Quick actions',
    editor: 'Planner → Add task',
    shops: 'Planner → Smart Errand Bundling',
    tripForm: 'Planner → Smart Errand Bundling → New shopping trip',
    list: 'Planner → Smart Errand Bundling → Saved outings',
    timer: 'Focus → Quick focus',
    projects: 'Planner → Projects',
    projectForm: 'Planner → Projects → New project',
    life: 'Today → Quick actions → My Life',
    journey: 'Journal → My Journey',
    dinner: project,
  }
  const tools: Record<string, string> = {
    mealSummary: 'Nourish Insights',
    mealPlan: 'Meal Schedule',
    foodJournal: 'Food Journal',
    largeText: 'Personalize → Larger text',
    Auto: 'Personalize → Appearance',
    taskType: 'Add task',
    results: 'Finish',
    appearance: 'Personalize → Appearance',
    export: 'Privacy & backups → Export backup',
    yours10: 'Make ADHD Yours',
    nourish10: 'Nourish',
    add: step.page === 'Journal' ? 'New entry' : 'Add task',
    dump: 'Brain Dump',
    quick: 'Quick actions',
    reset: 'Reset my day',
    focus: 'Quick focus',
    decide: 'Help Me Decide',
  }
  const tool = tools[step.target]
  return step.panel ? paths[step.panel] : step.page + (tool ? ' → ' + tool : '')
}

function Directions({ step }: { step: Step }) {
  const { d } = useApp()
  if (step.page === 'Insights' && !d.prefs.insights)
    return (
      <div className="tourPath">
        Insights is hidden. {step.id && 'This is a sample. '}Open Settings → Personalize → Show
        Insights.
      </div>
    )
  const keys = [step.target]
  if (step.panel === 'actions' || step.panel === 'life') keys.push('quick')
  if (step.panel === 'life') keys.push('life')
  if (step.panel === 'journey') keys.push('journey')
  if (['shops', 'tripForm', 'list'].includes(step.panel ?? '')) keys.push('errands')
  if (['projects', 'projectForm'].includes(step.panel ?? '')) keys.push('projects')
  if (step.page === 'Journal' && ['inbox', 'talk7', 'review7'].includes(step.panel ?? ''))
    keys.push('dump', 'talk')
  if (['mealPlan', 'foodJournal', 'mealSummary', 'nourish10'].includes(step.target))
    keys.push('nourish')
  if (step.target.endsWith('9')) keys.push('voice')
  if (step.target === 'decide') keys.push('suggestions')
  if (step.target === 'reflect') keys.push('insights')
  const unavailable =
    step.id &&
    (keys.some(
      (k) =>
        !visible(d, k) ||
        d.proactive?.hidden.some((x) => x === k) ||
        d.journey.disabled.some((x) => x === k),
    ) ||
      (step.target === 'mealSummary' && !option(d, 'summary')))
  const [page, ...tools] = locationFor(step).split(' → ')
  return (
    <div className="tourPath" aria-label="Where to find it">
      <span className="desktopRoute">
        {page === 'Settings' ? 'Settings (gear beside the bell, top right)' : 'Top menu → ' + page}
      </span>
      <span className="mobileRoute">
        Bottom bar → {page}
        {page === 'Settings' && ' (gear)'}
      </span>
      {tools.length > 0 && ' → ' + tools.join(' → ')}
      {unavailable && (
        <p className="setupHint">
          Hidden in your setup. This is a sample. To restore it later, open Settings → Make ADHD
          Yours
          {step.target === 'mealSummary' &&
            !option(d, 'summary') &&
            ' and check Nourish → Nourish in Insights'}
          .
        </p>
      )}
    </div>
  )
}

export function Spotlight({
  hidden,
  practice,
  finish,
}: {
  hidden: boolean
  practice: () => void
  finish: () => void
}) {
  const { progress, chapter, sequence, step, start, advance, leave } = useGuide()
  const layer = useRef<HTMLDialogElement>(null),
    card = useRef<HTMLElement>(null),
    ring = useRef<HTMLButtonElement>(null)
  const [missing, setMissing] = useState(hidden),
    [checked, setChecked] = useState(false)
  const practiceCheck = step.target === 'check-product01'
  const index = progress.step,
    quick = progress.path === 'quick',
    last = index === sequence.length - 1
  const section =
    progress.path === 'complete' ? sections.find((s) => s.page === step.page) : undefined
  const preview =
    quick &&
    (step.page === 'Journal' && step.target === 'add' ? 'Preview a note' : previews[step.target])
  const local = chapter.steps.indexOf(step)
  const interact =
    !quick &&
    progress.hands &&
    step.practice !== false &&
    !missing &&
    !['export', 'backup', 'reminders', 'phone'].includes(step.target)
  useLayoutEffect(() => {
    const dialog = layer.current!,
      box = card.current!,
      spot = ring.current!
    const selector = '[data-guide="' + step.target + '"]'
    const target = hidden
      ? null
      : ((step.panel && step.panel !== 'projects'
          ? document.querySelector<HTMLElement>('dialog[open] ' + selector)
          : null) ?? document.querySelector<HTMLElement>(selector))
    const sheet = target?.closest('dialog')
    sheet?.classList.add('tourPanel')
    dialog.classList.toggle('withPanel', !!sheet)
    if (target) {
      target.classList.add('tourTarget')
      target.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    const header = document.querySelector('header')!
    const nav = header.querySelector('nav')!
    dialog.showModal()
    const title = dialog.querySelector('h3')!
    title.focus({ preventScroll: true })
    const viewport = window.visualViewport
    let frame = 0
    let lastSize = ''
    const layout = () => {
      const w = viewport?.width ?? innerWidth,
        h = viewport?.height ?? innerHeight,
        x = viewport?.offsetLeft ?? 0,
        y = viewport?.offsetTop ?? 0
      const css = getComputedStyle(dialog)
      const mobile = getComputedStyle(nav).position === 'fixed'
      const bar = (mobile ? nav : header).getBoundingClientRect()
      let top = y + Math.max(10, parseFloat(css.paddingTop))
      let bottom = y + h - Math.max(10, parseFloat(css.paddingBottom))
      // Leave the actual navigation visible while demonstrating a page control.
      if (!sheet && target) {
        if (mobile) bottom = Math.min(bottom, bar.top - 8)
        else top = Math.max(top, bar.bottom + 8)
        const size = [w, h, top, bottom, target.offsetHeight].join('/')
        if (size !== lastSize) {
          lastSize = size
          const inset = Math.max(6, Math.min(h * 0.12, bottom - top - target.offsetHeight - 420))
          window.scrollBy({
            top: target.getBoundingClientRect().top - top - inset,
            behavior: 'instant',
          })
        }
      }
      const left = x + Math.max(10, parseFloat(css.paddingLeft)),
        right = x + w - Math.max(10, parseFloat(css.paddingRight))
      const available = right - left
      const wide = !!sheet && available >= 630
      const cardWidth = Math.min(398, wide ? available * 0.44 : available)
      box.style.width = cardWidth + 'px'
      if (sheet && target) {
        // Reserve adjacent regions before measuring the target. Only recenter on resize.
        const size = [left, right, top, bottom].join('/')
        if (size !== lastSize) {
          lastSize = size
          const panelWidth = Math.min(
            sheet.classList.contains('wide') ? 610 : 500,
            wide ? available - cardWidth - 24 : available,
          )
          const maxHeight = wide
            ? bottom - top
            : Math.max(82, Math.min((bottom - top) * 0.45, bottom - top - 365))
          sheet.style.width = panelWidth + 'px'
          sheet.style.maxHeight = maxHeight + 'px'
          const groupLeft = left + (available - panelWidth - (wide ? cardWidth + 24 : 0)) / 2
          sheet.style.left = groupLeft + 'px'
          sheet.style.top =
            (wide
              ? (top + bottom - sheet.offsetHeight) / 2
              : top + Math.max(0, (maxHeight - sheet.offsetHeight) / 2)) + 'px'
          sheet.scrollTop +=
            target.getBoundingClientRect().top +
            target.offsetHeight / 2 -
            sheet.getBoundingClientRect().top -
            sheet.clientHeight / 2
        }
      }
      const rect = target?.getBoundingClientRect()
      const clip = sheet?.getBoundingClientRect()
      const l = Math.max(left - 5, (rect?.left ?? 0) - 5),
        r = Math.min(right + 5, (rect?.right ?? 0) + 5)
      const t = Math.max(top, clip?.top ?? 0, (rect?.top ?? 0) - 5),
        b = Math.min(bottom, clip?.bottom ?? bottom, (rect?.bottom ?? 0) + 5)
      const above = t - top,
        below = bottom - b
      const fallback =
        !rect ||
        !target?.isConnected ||
        !rect.width ||
        b - t < 14 ||
        r - l < 14 ||
        (!wide && Math.max(above, below) < 156)
      setMissing(fallback)
      spot.style.display = fallback ? 'none' : 'block'
      const middle = (l + r) / 2
      const onTop = !clip && above > below
      const room =
        fallback || wide
          ? bottom - top
          : clip
            ? bottom - clip.bottom - 16
            : Math.max(above, below) - 16
      box.style.maxHeight = room + 'px'
      const bx =
        wide && clip
          ? clip.right + 24
          : fallback || clip
            ? (left + right - box.offsetWidth) / 2
            : Math.max(left, Math.min(right - box.offsetWidth, middle - box.offsetWidth / 2))
      const by = wide
        ? Math.max(top, Math.min(bottom - box.offsetHeight, (t + b - box.offsetHeight) / 2))
        : fallback
          ? (top + bottom - box.offsetHeight) / 2
          : clip
            ? clip.bottom + 15
            : onTop
              ? t - box.offsetHeight - 15
              : b + 15
      box.style.left = bx + 'px'
      box.style.top = by + 'px'
      box.dataset.side = fallback ? 'none' : wide ? 'right' : onTop ? 'top' : 'bottom'
      const pin = wide ? (t + b) / 2 - by : middle - bx
      box.style.setProperty(
        '--pin',
        Math.min((wide ? box.offsetHeight : box.offsetWidth) - 25, Math.max(25, pin)) + 'px',
      )
      Object.assign(spot.style, {
        left: l + 'px',
        top: t + 'px',
        width: r - l + 'px',
        height: b - t + 'px',
      })
      const shade = dialog.querySelector<HTMLElement>('.tourShade')!
      const start = !sheet && !mobile ? bar.bottom : 0
      const end = !sheet && mobile ? bar.top : innerHeight
      shade.style.clipPath = fallback
        ? 'none'
        : `polygon(evenodd,0 ${start}px,100% ${start}px,100% ${end}px,0 ${end}px,0 ${start}px,${l}px ${t}px,${l}px ${b}px,${r}px ${b}px,${r}px ${t}px,${l}px ${t}px)`
    }
    const refresh = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(layout)
    }
    const observer = new ResizeObserver(refresh)
    observer.observe(box)
    observer.observe(header)
    observer.observe(nav)
    if (target) observer.observe(target)
    if (sheet) observer.observe(sheet)
    layout()
    window.addEventListener('scroll', refresh, true)
    window.addEventListener('resize', refresh)
    viewport?.addEventListener('resize', refresh)
    viewport?.addEventListener('scroll', refresh)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', refresh, true)
      window.removeEventListener('resize', refresh)
      viewport?.removeEventListener('resize', refresh)
      viewport?.removeEventListener('scroll', refresh)
      target?.classList.remove('tourTarget')
      if (sheet) {
        sheet.classList.remove('tourPanel')
        for (const prop of ['width', 'max-height', 'top', 'left']) sheet.style.removeProperty(prop)
      }
      dialog.close()
    }
  }, [step.target, step.panel, hidden, quick])
  return (
    <dialog
      className={quick ? 'tour quickTour' : 'tour'}
      ref={layer}
      aria-labelledby="tourTitle"
      aria-describedby={
        section
          ? 'coursePosition tourPosition tourCopy'
          : quick
            ? 'tourPosition tourCopy'
            : 'tourCopy'
      }
      onCancel={(e) => {
        e.preventDefault()
        leave(false)
      }}
    >
      <div className="tourShade" />
      <button
        type="button"
        ref={ring}
        className="tourRing"
        disabled={!interact}
        aria-hidden={quick || undefined}
        aria-label={'Practice · ' + step.title}
        onClick={() => {
          if (practiceCheck) {
            const input = document.querySelector<HTMLInputElement>(
              '[data-guide="check-product01"] input',
            )
            if (input) {
              input.click()
              setChecked(input.checked)
            }
          } else practice()
        }}
      />
      <article className="coach" ref={card}>
        <div className="coachHead">
          <Compass aria-hidden />
          <span id="coursePosition">
            {section
              ? `Section ${sections.indexOf(section) + 1} of 6 · ${section.page}`
              : progress.path === 'thought'
                ? 'From Thought to Action'
                : progress.path === 'talk'
                  ? 'Talk It Out'
                  : progress.path === 'glance'
                    ? 'Always in View'
                    : quick
                      ? step.page + ' · Example'
                      : 'Chapter ' +
                        (chapters.findIndex((c) => c.id === chapter.id) + 1) +
                        ' · ' +
                        (local + 1) +
                        '/' +
                        chapter.steps.length}
          </span>
          <button aria-label="Pause tour" onClick={() => leave(false)}>
            <Pause />
            Pause
          </button>
        </div>
        <progress value={index + 1} max={sequence.length} aria-label="Tour progress" />
        <div className="coachBody" tabIndex={0}>
          <h3 id="tourTitle" tabIndex={-1}>
            {step.title}
          </h3>
          <div id="tourCopy">
            {section && (
              <small>
                Lesson {section.steps.findIndex((s) => s.id === step.id) + 1} of{' '}
                {section.steps.length} · Example
              </small>
            )}
            {missing && (
              <p className="tourHint">
                This control isn’t visible. Check optional tools in Settings or continue to the next
                step.
              </p>
            )}
            <Directions step={step} />
            <p>{step.copy}</p>
            {step.transition && <p className="tourPath">{step.transition}</p>}
            {quick && step.more && <p className="setupHint">{step.more}</p>}
            {preview && (
              <button className="outline previewButton" onClick={practice}>
                {preview}
              </button>
            )}
            {interact && (
              <small>
                {practiceCheck
                  ? checked
                    ? 'Paper towels checked in practice. Tap Next to continue.'
                    : 'Tap the highlighted row to check Paper towels.'
                  : 'Tap the gold outline to practice. Choose Return to tour, then Next.'}
              </small>
            )}
            {!quick && progress.hands && !interact && !missing && (
              <small>Read only in practice. Choose Next to continue.</small>
            )}
            {!quick && step.more && (
              <details>
                <summary>Learn more</summary>
                <p>{step.more}</p>
              </details>
            )}
          </div>
        </div>
        <div className="coachActions">
          <button
            className="outline"
            disabled={!index}
            onClick={() => start(progress.path, index - 1)}
          >
            Back
          </button>
          <button className="primary" onClick={(quick || section) && last ? finish : advance}>
            {last ? 'Finish' : 'Next'}
            <ArrowRight />
          </button>
        </div>
        <div className="coachFoot">
          <button onClick={() => leave(false, progress.done, true)}>Skip Tour</button>
          <small id="tourPosition" aria-live="polite">
            Step {index + 1} of {sequence.length}
            {quick && ' · ' + step.page}
          </small>
        </div>
      </article>
    </dialog>
  )
}
