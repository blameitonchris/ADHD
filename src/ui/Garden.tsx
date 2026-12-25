import { JourneyLink } from './Journey'
import { LifeLink } from './Life'
import { useMemo } from 'react'
import { garden, plots } from '../core/companion'
import { spent } from '../core/time'
import { Sheet, useApp } from './context'
const points = [
  [178, 393],
  [204, 285],
  [790, 347],
  [521, 308],
  [479, 418],
]
const labels = [
  'Creative',
  'Learning',
  'Wellness',
  'Daily responsibilities and other categories',
  'Rest and breaks',
]
function plant(k: number, g: number) {
  const n = Math.ceil(12 * g)
  return (
    <g transform={'translate(' + points[k].join(' ') + ') scale(' + (0.22 + 0.78 * g) + ')'}>
      <ellipse rx={k === 4 ? 193 : 126} ry="19" fill="#183a30" opacity=".25" />
      {k === 4 ? (
        <>
          <ellipse cy="-9" rx="190" ry="34" fill="#366e68" stroke="#d8c47d" strokeWidth="4" />
          <ellipse cy="-5" rx="175" ry="27" fill="#82b2a1" />
          {Array.from({ length: n }, (_, j) => (
            <g
              key={j}
              transform={'translate(' + (-140 + j * 26) + ' ' + (Math.sin(j * 5) * 13 - 5) + ')'}
            >
              <ellipse rx="17" ry="5" fill={j % 2 ? '#356450' : '#f9edbb'} />
              {j % 3 === 0 && (
                <path d="M0 0Q-12 -4 -11 -14L-4 -10L0 -20L5 -10L12 -14Q10 0 0 0" fill="#fff3c7" />
              )}
            </g>
          ))}
        </>
      ) : k === 1 ? (
        <>
          <path d="M-12 0Q0 -65 -14 -165L4 -160L7 -75L45 -127L49 -118L8 -56L16 0" fill="#654729" />
          {Array.from({ length: n }, (_, j) => (
            <g
              key={j}
              transform={
                'translate(' +
                Math.sin(j * 2.4) * Math.sqrt(j) * 21 +
                ' ' +
                (-156 + Math.cos(j * 2.4) * Math.sqrt(j) * 15) +
                ')'
              }
            >
              <circle r="47" fill={['#214c39', '#507644', '#316047', '#8f9e46'][j % 4]} />
              <path d="M-40 -13Q-20 -60 29 -34Q-15 -37 -40 -13" fill="#eeca73" />
              <circle cx="10" cy="-10" r="4" fill="#efb34f" />
            </g>
          ))}
        </>
      ) : k === 2 ? (
        <>
          {Array.from({ length: n }, (_, j) => (
            <g key={j} transform={'rotate(' + (j % 2 ? 1 : -1) * j * 6 + ')'}>
              <path
                d="M0 0 Q-32 -66 0 -142 Q32 -66 0 0"
                fill={['#2b6044', '#789342', '#58803f'][j % 3]}
              />
              <path d="M0 0V-120" stroke="#e2c470" strokeWidth="2" />
            </g>
          ))}
        </>
      ) : (
        <>
          {k === 3 && (
            <path
              d="M-135 -45H135L156 -25V5H-156V-25Z"
              fill="#68422e"
              stroke="#d6ac65"
              strokeWidth="4"
            />
          )}
          {Array.from({ length: n }, (_, j) => (
            <g
              key={j}
              transform={'translate(' + (j % 2 ? 1 : -1) * j * 11 + ' ' + (k === 3 ? -23 : 0) + ')'}
            >
              <path
                d="M0 0Q-27 -8 -25 -34Q-6 -29 0 -12Q8 -50 28 -45Q24 -9 0 0"
                fill={j % 2 ? '#385e36' : '#66914b'}
              />
              {k === 0 && (
                <g transform={'translate(0 ' + (-50 - (j % 4) * 16) + ')'}>
                  <path d={'M0 0v' + (50 + (j % 4) * 16)} stroke="#345634" strokeWidth="4" />
                  {[0, 72, 144, 216, 288].map((a) => (
                    <ellipse
                      key={a}
                      transform={'rotate(' + a + ')'}
                      cy="-11"
                      rx="8"
                      ry="11"
                      fill={['#ffd571', '#f9eee0', '#de7454'][j % 3]}
                    />
                  ))}
                  <circle r="6" fill="#8c4d25" />
                </g>
              )}
            </g>
          ))}
          {k === 3 && (
            <rect
              x="-156"
              y="-25"
              width="312"
              height="28"
              fill="#ab683b"
              stroke="#e9ba69"
              strokeWidth="4"
            />
          )}
        </>
      )}
    </g>
  )
}
export function Garden() {
  const { d } = useApp()
  const data = useMemo(() => garden(d), [d])
  return (
    <Sheet wide title="Life Balance Garden">
      <LifeLink tool="compass" />
      <JourneyLink />
      <svg width="960" className="garden" aria-hidden viewBox="0 0 960 480">
        {[1, 3, 2, 0, 4].map((k) =>
          data[k].ms > 0 ? <g key={k}>{plant(k, data[k].growth)}</g> : null,
        )}
      </svg>
      <p>
        {data.every((p) => !p.ms)
          ? 'An open meadow. Save a session to grow your first plant or pond.'
          : 'A landscape of all your recorded time.'}{' '}
        Each detail grows gradually through ten hours per area. Time keeps adding up after that.
        Days away never take anything away.
      </p>
      <div className="gardenList">
        {data.map(({ ms }, k) => (
          <div className="between" key={k}>
            <span>
              <strong>{plots[k]}</strong> · {labels[k]}
            </span>
            <b>{spent(ms)}</b>
          </div>
        ))}
      </div>
    </Sheet>
  )
}
