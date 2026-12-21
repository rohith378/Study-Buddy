import { coverDesign } from '../utils/library.mjs'

function Artwork({ color }) {
  const ink = '#151511',
    paper = '#fff1cd'
  const art = {
    gold: (
      <>
        <circle cx="232" cy="28" r="24" fill="#ed5520" />
        {[76, 38, 0].map((dy, i) => (
          <g key={i} transform={'translate(' + (i === 1 ? 27 : 0) + ' ' + dy + ')'}>
            <path d="M38 45v32a77 21 0 0 0 154 0V45Z" fill={ink} />
            <ellipse cx="115" cy="45" rx="77" ry="21" fill={paper} />
          </g>
        ))}
      </>
    ),
    coral: (
      <g transform="translate(16 3) scale(1.04)">
        <path
          d="M0 0H80A80 80 0 0 1 0 80Z M80 0H160V80A80 80 0 0 1 80 0Z M160 80A80 80 0 0 1 240 0V80Z M160 80H240V160A80 80 0 0 1 160 80Z"
          fill={paper}
        />
        <path
          d="M0 160V80H80A80 80 0 0 1 0 160Z M80 80H160V160A80 80 0 0 0 80 80Z M160 80A80 80 0 0 1 240 0A80 80 0 0 1 160 80Z"
          fill="#84251c"
        />
      </g>
    ),
    blue: (
      <g fill="#0b2738" stroke="#0a2338" strokeWidth="2.5">
        {[0, 60, -60].map((angle) => (
          <ellipse
            key={angle}
            cx="140"
            cy="88"
            rx="118"
            ry="49"
            fill="none"
            transform={'rotate(' + angle + ' 140 88)'}
          />
        ))}
        <circle cx="140" cy="88" r="19" />
        <circle cx="202" cy="46" r="11" fill={paper} />
        <circle cx="80" cy="130" r="12" fill={paper} />
        <circle cx="82" cy="45" r="8" fill="#ef5938" />
        <circle cx="258" cy="88" r="9" fill={paper} />
      </g>
    ),
    mint: (
      <>
        <path
          d="M140 24v39M77 94V63h126v31M38 158v-31h78v31m48 0v-31h78v31M77 94v33m126-33v33"
          fill="none"
          stroke={ink}
          strokeWidth="4"
        />
        {[
          [140, 24],
          [77, 94],
          [203, 94],
          [38, 158],
          [116, 158],
          [164, 158],
          [242, 158],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="21" fill={i === 0 ? '#f25831' : i % 2 ? paper : ink} />
        ))}
      </>
    ),
    lilac: (
      <>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d="M16 178L74 4l55 174Z"
            transform={'translate(' + i * 28 + ' 0)'}
            fill={i % 2 ? paper : '#302045'}
            stroke="#302045"
            strokeWidth="2"
          />
        ))}
      </>
    ),
    leaf: (
      <>
        <circle cx="207" cy="32" r="28" fill="#f9ba2a" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={'translate(0 ' + i * 48 + ')'}>
            <path d="M138 77Q50 80 45 8q87 0 93 69" fill="#103d2c" />
            <path d="M142 78q83 1 91-58-78 0-91 58" fill={paper} />
          </g>
        ))}
      </>
    ),
    rose: (
      <>
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d="M30 180V110a110 110 0 0 1 220 0v70Z"
            fill={i % 2 ? paper : '#721e2f'}
            transform={'translate(' + i * 28 + ' ' + i * 35 + ') scale(' + (1 - i * 0.2) + ')'}
          />
        ))}
      </>
    ),
  }
  return (
    <svg className="cover-art" viewBox="0 0 280 180" aria-hidden="true">
      {art[color]}
    </svg>
  )
}

export default function Cover({ note, number }) {
  const { label, color } = coverDesign(note)
  const size = note.topic.length > 52 ? 'small' : note.topic.length > 27 ? 'medium' : ''
  return (
    <div className={'book ' + color} title={note.topic}>
      <div className="book-print">
        <div className="book-code">
          {label} / {String(number).padStart(2, '0')}
        </div>
        <div className={'book-title ' + size}>{note.topic}</div>
        <Artwork color={color} />
      </div>
    </div>
  )
}

export function BookStack() {
  return (
    <div className="book-stack" aria-hidden="true">
      {['Operating Systems', 'Computer Networks', 'Relational Databases'].map((topic, i) => (
        <Cover key={topic} note={{ topic }} number={[2, 3, 1][i]} />
      ))}
    </div>
  )
}
