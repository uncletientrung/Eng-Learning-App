import { useMemo } from 'react'
import { encode } from 'uqr'

const INK = '#141a7a'
const ACCENT = '#e4002b'
const EYE = 7 // Ba ô định vị của mã QR luôn rộng 7 ô vuông.
const LOGO = 0.19 // Logo che khoảng 4% diện tích, mức tự sửa lỗi M chịu được 15%.

function buildQr(value) {
  const { data, size } = encode(value, { ecc: 'M', border: 0 })
  const logo = Math.round(size * LOGO) | 1 // Số lẻ để logo nằm đúng tâm.
  const logoStart = (size - logo) / 2
  const inLogo = (position) => position >= logoStart && position < logoStart + logo
  const inEye = (x, y) => (y < EYE && (x < EYE || x >= size - EYE)) || (x < EYE && y >= size - EYE)

  let dots = ''
  data.forEach((row, y) => row.forEach((dark, x) => {
    if (dark && !inEye(x, y) && !(inLogo(x) && inLogo(y))) {
      dots += `M${x + 0.04} ${y + 0.5}a.46 .46 0 1 0 .92 0a.46 .46 0 1 0 -.92 0`
    }
  }))
  return { size, dots, logo, logoStart }
}

/** Mã QR chấm tròn, ô định vị bo góc, có logo ở giữa. */
export default function PaymentQr({ value, title }) {
  const { size, dots, logo, logoStart } = useMemo(() => buildQr(value), [value])
  const end = size - EYE
  return (
    <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={title} className="block h-auto w-full">
      <rect x="-2" y="-2" width={size + 4} height={size + 4} fill="#fff" />
      <path d={dots} fill={INK} />
      {[[0, 0], [end, 0], [0, end]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width="6" height="6" rx="1.9" fill="none" stroke={INK} strokeWidth="1" />
          <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.9" fill={ACCENT} />
        </g>
      ))}
      <svg x={logoStart + 0.4} y={logoStart + 0.4} width={logo - 0.8} height={logo - 0.8} viewBox="0 0 40 40">
        <rect width="40" height="40" rx="11" fill={INK} />
        <text x="20" y="21" textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize="18" fontWeight="900" fontFamily="inherit">MB</text>
      </svg>
    </svg>
  )
}
