// Cây, hoa, bụi cỏ phong cách Neo-brutalism: màu phẳng, viền đen dày, bóng đổ lệch cứng (class .brutal-shape).
// Mỗi hình nhận `height` (px) và tự co giãn theo viewBox.

const ink = '#141414'
const line = { stroke: ink, strokeWidth: 3, strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' }

function Trunk({ x = 44, y = 78, width = 12, height = 60 }) {
  return <rect x={x} y={y} width={width} height={height} fill="#a0643a" {...line} />
}

export function RoundTree({ height = 110, className = '', style }) {
  return (
    <svg viewBox="0 0 100 140" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <Trunk />
      <path d="M50 102 L64 90" fill="none" {...line} strokeWidth={8} stroke={ink} />
      <path d="M50 102 L64 90" fill="none" stroke="#a0643a" strokeWidth={4} strokeLinecap="round" />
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
      <Trunk x={34} y={104} width={12} height={34} />
      <path d="M40 50 L8 106 H72 Z" fill="#3fa05a" {...line} />
      <path d="M40 28 L14 78 H66 Z" fill="#56b866" {...line} />
      <path d="M40 4 L20 52 H60 Z" fill="#7fd27a" {...line} />
    </svg>
  )
}

export function Bush({ height = 34, color = 'green', className = '', style }) {
  const fill = color === 'pink' ? '#ff9ec0' : '#7ccb4f'
  return (
    <svg viewBox="0 0 90 46" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <path d="M4 44 C 2 24, 20 16, 30 22 C 34 6, 60 4, 64 20 C 80 16, 90 30, 86 44 Z" fill={fill} {...line} />
    </svg>
  )
}

export function Flower({ height = 26, color = '#ff9ec0', className = '', style }) {
  return (
    <svg viewBox="0 0 26 42" height={height} className={`brutal-shape ${className}`} style={style} aria-hidden="true" overflow="visible">
      <path d="M13 18 V41" stroke={ink} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d="M13 32 Q 20 26 23 30 Q 19 35 13 32 Z" fill="#7ccb4f" {...line} strokeWidth={2} />
      {[0, 72, 144, 216, 288].map((angle) => (
        <circle key={angle} cx="13" cy="5" r="5.5" fill={color} transform={`rotate(${angle} 13 12)`} {...line} strokeWidth={2} />
      ))}
      <circle cx="13" cy="12" r="4" fill="#ffd23f" {...line} strokeWidth={2} />
    </svg>
  )
}
