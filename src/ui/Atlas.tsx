import { useId } from 'react'
import { landscapes, type Adventure, type Project } from '../core/model'

const inks = [
  ['#183e39', '#87ad85', '#214c3c', '#102e29', '#f1be60'],
  ['#314862', '#efc69b', '#557185', '#203b53', '#fed187'],
  ['#115368', '#70bcb7', '#125670', '#0c4557', '#ffe6a2'],
  ['#995735', '#fbe2a3', '#ae6c38', '#613c32', '#ffcf59'],
]
export function Atlas({
  map,
  project,
  select,
}: {
  map: Adventure
  project: Project
  select: (id: string) => void
}) {
  const id = useId().replace(/[^a-z0-9]/gi, ''),
    index = landscapes.indexOf(map.theme)
  const [sky, haze, far, near, gold] = inks[index]
  const ocean = index === 2,
    forest = index === 0
  const nodes = project.milestones
  const points = nodes.map((_, i) => [
    i % 2 ? 290 : 130,
    Math.max(180, nodes.length * 98 + 68) - i * 98,
  ])
  const height = (points[0]?.[1] ?? 215) + 65
  const finish = points.at(-1) ?? [210, 185]
  return (
    <div className="atlas">
      <svg viewBox={'0 0 420 ' + height} aria-hidden="true">
        <defs>
          <linearGradient id={id + 'sky'} x2="0" y2="1">
            <stop stopColor={sky} />
            <stop offset=".5" stopColor={haze} />
            <stop offset="1" stopColor={far} />
          </linearGradient>
          <linearGradient id={id + 'land'} x2=".25" y2="1">
            <stop stopColor={far} />
            <stop offset="1" stopColor={near} />
          </linearGradient>
          <g id={id + 'pine'}>
            <path d="M0 -53L-12 -27H-7L-18 -10H-10L-21 5H21L10 -10H18L7 -27H12Z" fill={near} />
            <path d="M0 -53L-12 -27H-7L-18 -10H-10L-21 5H0Z" fill={haze} opacity=".27" />
            <path d="M0 -32V10" stroke={near} strokeWidth="3" />
          </g>
          <g id={id + 'isle'}>
            <ellipse rx="51" ry="17" fill="none" stroke={haze} strokeDasharray="3 4" />
            <ellipse rx="43" ry="12" fill="#f5d596" />
            <path d="M-38 0Q-25 -25 -10 -15Q12 -43 35 0Z" fill="#408172" />
            <path d="M-18 -13L-7 -23L-3 -13L8 -32L25 -13" fill="#24574e" />
          </g>
        </defs>
        <rect width="420" height={height} fill={'url(#' + id + 'land)'} />
        <rect width="420" height="160" fill={'url(#' + id + 'sky)'} />
        <circle cx="286" cy="72" r="47" fill={gold} opacity=".2" />
        <circle cx="286" cy="72" r="34" fill="#ffebbb" />
        {[0, 1, 2].map((n) => (
          <path
            key={n}
            d="M0 4Q5 0 10 5Q15 0 20 4"
            transform={'translate(' + (200 + n * 22) + ' ' + (41 + (n % 2) * 11) + ')'}
            stroke={near}
            fill="none"
            strokeWidth="1.5"
          />
        ))}
        {ocean ? (
          <>
            <path d="M0 91Q110 83 210 91T420 91V160H0" fill={far} />
            <path d="M274 95h25m-35 6h43m-36 6h31m-37 7h34" stroke={gold} opacity=".76" />
            <path d="M60 101h50l-10 7H70ZM83 98V52L63 98Zm4-38v38h22Z" fill="#fff1cc" />
          </>
        ) : (
          <>
            <path
              d="M0 100L52 55L84 80L144 24L208 86L245 61L308 103L378 43L420 76V160H0"
              fill={far}
            />
            <path
              d="M102 64L144 24L181 60L153 48L145 57L132 45ZM346 72L378 43L407 67L378 56L368 65Z"
              fill="#fff1d1"
              opacity={index === 1 ? 1 : 0.45}
            />
            <path
              d="M144 24L208 86L177 105L153 48ZM378 43L420 76V120L367 105Z"
              fill={near}
              opacity=".45"
            />
            <path d="M0 87Q120 140 187 100T420 108V160H0" fill={far} />
          </>
        )}
        {Array.from({ length: Math.ceil(height / 38) }, (_, i) => (
          <g key={i} transform={'translate(0 ' + (115 + i * 38) + ')'}>
            {ocean ? (
              <path
                d={'M' + ((i * 79) % 350) + ' 0q8 5 16 0t16 0t16 0'}
                fill="none"
                stroke="#bde4d5"
                opacity=".36"
              />
            ) : (
              <>
                <path d="M0 0Q40 22 65 80H0M420 -20Q352 15 355 70H420" fill={near} opacity=".55" />
                {[0, 1].map((n) => (
                  <use
                    key={n}
                    href={'#' + id + 'pine'}
                    transform={
                      'translate(' +
                      (n ? 395 - ((i * 31) % 48) : 23 + ((i * 23) % 55)) +
                      ' 10) scale(' +
                      ((forest ? 1 : 0.48) + (i % 3) * 0.18) +
                      ')'
                    }
                  />
                ))}
              </>
            )}
          </g>
        ))}
        {index === 3 && (
          <g transform="translate(65 72)" fill="#64382b">
            <path d="M0 35V0L8 -12L16 0V14H27V-8L35 -22L43 -8V35Z" />
            <path d="M6 8V2M34 2V-5" stroke={gold} strokeWidth="4" />
          </g>
        )}
        {points.map(([x, y], i) => {
          const [a, b] = points[i - 1] ?? [210, height + 4]
          const path =
            'M' +
            a +
            ' ' +
            b +
            ' C' +
            (a + 85 * (a < 210 ? -1 : 1)) +
            ' ' +
            (b - 68) +
            ' ' +
            (x + (x > 210 ? 105 : -105)) +
            ' ' +
            (y + 60) +
            ' ' +
            x +
            ' ' +
            y
          return (
            <g key={i}>
              <path d={path} fill="none" stroke={near} strokeWidth="10" opacity=".6" />
              <path
                d={path}
                fill="none"
                stroke={nodes[i].done ? gold : '#f9ecd2'}
                strokeWidth={nodes[i].done ? 6 : 3}
                strokeDasharray={nodes[i].done ? '' : '5 6'}
              />
              {ocean && <use href={'#' + id + 'isle'} x={x} y={y + 9} />}
            </g>
          )
        })}
        <g transform={'translate(' + finish[0] + ' ' + (finish[1] - 60) + ')'}>
          <path d="M0 53V0" stroke="#fff3cc" strokeWidth="3" />
          <path d="M1 1Q16 -6 36 5L28 14L37 24Q17 14 1 22Z" fill={gold} />
        </g>
        <rect
          x="9"
          y="9"
          width="402"
          height={height - 18}
          rx="15"
          fill="none"
          stroke={gold}
          opacity=".65"
        />
        <g transform="translate(40 40)" fill={gold}>
          <circle r="21" fill={near} stroke={gold} />
          <path d="M0 -25L4 -4L20 0L4 4L0 23L-4 4L-20 0L-4 -4Z" />
        </g>
      </svg>
      {nodes.map((m, i) => (
        <button
          key={m.id}
          className={'mapPin ' + (m.done ? 'reached' : '')}
          aria-label={'Visit ' + m.title}
          onClick={() => select(m.id)}
          style={{
            left: (points[i][0] / 420) * 100 + '%',
            top: (points[i][1] / height) * 100 + '%',
          }}
        >
          {m.done ? '✓' : i + 1}
        </button>
      ))}
    </div>
  )
}
