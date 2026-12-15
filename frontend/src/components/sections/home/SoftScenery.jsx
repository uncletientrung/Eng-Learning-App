// Cây, hoa, bụi cỏ và các chi tiết trang trí phong cách Neo-brutalism:
// màu phẳng, viền đen dày, bóng đổ lệch cứng (class .brutal-shape). Mỗi hình nhận `height` (px).

const ink = '#141414'
const line = { stroke: ink, strokeWidth: 3, strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' }

function Trunk({ x = 44, y = 78, width = 12, height = 62 }) {
  return <rect x={x} y={y} width={width} height={height} fill="#a0643a" {...line} />
}

export function RoundTree({ height = 110, className = '', style }) {
  return (
    <svg viewBox="0 0 100 140" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <Trunk />
      <circle cx="50" cy="50" r="40" fill="#7ccb4f" {...line} />
      <path d="M22 44 A 30 30 0 0 1 46 18" fill="none" stroke="#c7f08f" strokeWidth="7" strokeLinecap="round" />
      <path d="M58 82 A 30 30 0 0 0 84 58" fill="none" stroke="#4e9f37" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

export function BlossomTree({ height = 120, className = '', style }) {
  return (
    <svg viewBox="0 0 100 140" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <Trunk />
      <circle cx="50" cy="50" r="40" fill="#ff9ec0" {...line} />
      <path d="M22 44 A 30 30 0 0 1 46 18" fill="none" stroke="#ffd6e5" strokeWidth="7" strokeLinecap="round" />
      {[[34, 52], [60, 34], [66, 60], [46, 72], [74, 44], [28, 34]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4.5" fill="#fff" stroke={ink} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}

export function PineTree({ height = 110, className = '', style }) {
  return (
    <svg viewBox="0 0 80 140" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <Trunk x={34} y={104} width={12} height={36} />
      <path d="M40 50 L8 106 H72 Z" fill="#3fa05a" {...line} />
      <path d="M40 28 L14 78 H66 Z" fill="#56b866" {...line} />
      <path d="M40 4 L20 52 H60 Z" fill="#7fd27a" {...line} />
    </svg>
  )
}

export function Bush({ height = 34, color = 'green', className = '', style }) {
  const fill = color === 'pink' ? '#ff9ec0' : '#7ccb4f'
  const light = color === 'pink' ? '#ffd6e5' : '#c7f08f'
  return (
    <svg viewBox="0 0 90 46" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <path d="M4 46 C 2 24, 20 16, 30 22 C 34 6, 60 4, 64 20 C 80 16, 90 30, 86 46 Z" fill={fill} {...line} />
      <path d="M38 16 Q 46 10 54 14" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function Flower({ height = 26, color = '#ff9ec0', className = '', style }) {
  return (
    <svg viewBox="0 0 26 42" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <path d="M13 18 V42" stroke={ink} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d="M13 32 Q 20 26 23 30 Q 19 35 13 32 Z" fill="#7ccb4f" {...line} strokeWidth={2} />
      {[0, 72, 144, 216, 288].map((angle) => (
        <circle key={angle} cx="13" cy="5" r="5.5" fill={color} transform={`rotate(${angle} 13 12)`} {...line} strokeWidth={2} />
      ))}
      <circle cx="13" cy="12" r="4" fill="#ffd23f" {...line} strokeWidth={2} />
    </svg>
  )
}

export function Mushroom({ height = 26, className = '', style }) {
  return (
    <svg viewBox="0 0 30 32" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <path d="M11 16 H19 V32 H11 Z" fill="#fff4dc" {...line} />
      <path d="M2 17 Q 2 2 15 2 Q 28 2 28 17 Z" fill="#ff5a4a" {...line} />
      <circle cx="10" cy="9" r="2.6" fill="#fff" />
      <circle cx="19" cy="7" r="2" fill="#fff" />
      <circle cx="22" cy="13" r="1.8" fill="#fff" />
    </svg>
  )
}

export function Rock({ height = 18, className = '', style }) {
  return (
    <svg viewBox="0 0 40 20" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <path d="M2 20 Q 4 6 16 4 Q 30 2 38 20 Z" fill="#b8bcc6" {...line} />
      <path d="M12 9 Q 18 6 24 7" fill="none" stroke="#e3e6ec" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function Signpost({ height = 58, className = '', style }) {
  return (
    <svg viewBox="0 0 92 64" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <rect x="42" y="28" width="8" height="36" fill="#a0643a" {...line} />
      <path d="M4 6 H78 L88 17 L78 28 H4 Z" fill="#ffc83d" {...line} />
      <text x="42" y="21.5" textAnchor="middle" fontSize="12" fontWeight="900" fontFamily="inherit" fill={ink} letterSpacing="0.5">IELTSUNNY</text>
    </svg>
  )
}

// Sóc chạy (quay mặt sang phải), đuôi to cong.
export function Squirrel({ height = 30, className = '', style }) {
  return (
    <svg viewBox="0 0 64 44" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <path d="M20 30 C 2 34, -2 10, 12 4 C 22 0, 28 10, 20 16 C 16 19, 18 24, 22 24" fill="#d9863f" {...line} />
      <path d="M10 10 C 14 6, 20 8, 18 13" fill="none" stroke="#f2b679" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="34" cy="31" rx="14" ry="10" fill="#e8964b" {...line} />
      <circle cx="48" cy="22" r="9" fill="#e8964b" {...line} />
      <path d="M44 15 L46 7 L51 14 Z" fill="#e8964b" {...line} strokeWidth={2} />
      <circle cx="51" cy="21" r="1.8" fill={ink} />
      <circle cx="56.5" cy="24.5" r="1.6" fill={ink} />
      <ellipse cx="36" cy="34" rx="7" ry="4" fill="#ffe2bf" />
      <path d="M26 40 L24 44 M42 40 L44 44" stroke={ink} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function Butterfly({ size = 20, color = '#ff9ec0', className = '', style }) {
  return (
    <svg viewBox="0 0 30 24" width={size} className={className} style={style} aria-hidden="true" overflow="visible">
      <g className="garden-butterfly__wings">
        <path d="M15 12 C 6 0, -2 6, 4 14 C 0 20, 8 24, 15 14 Z" fill={color} {...line} strokeWidth={2} />
        <path d="M15 12 C 24 0, 32 6, 26 14 C 30 20, 22 24, 15 14 Z" fill={color} {...line} strokeWidth={2} />
      </g>
      <rect x="13.5" y="7" width="3" height="12" rx="1.5" fill={ink} />
    </svg>
  )
}
