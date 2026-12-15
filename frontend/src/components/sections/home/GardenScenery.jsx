import { useEffect, useRef, useState } from 'react'
import {
  BlossomTree, Bush, Butterfly, Flower, Mushroom, PineTree, Rock, RoundTree, Signpost, Squirrel,
} from './SoftScenery'
import './HomeCourses.css'

// Đồi cỏ cao GRASS_HEIGHT px; mặt cỏ được mô tả bằng hàm groundY(p) (p = 0..1 theo chiều ngang),
// dùng chung để vẽ đồi và để "cắm" cây/hoa/sóc đúng xuống mặt đất ở mọi vị trí.
const GRASS_HEIGHT = 34
const groundY = (p) => 18 - 7 * Math.sin(2 * Math.PI * 1.6 * p + 0.4)
const groundBottom = (p, sink = 4) => GRASS_HEIGHT - groundY(p) - sink

function hillPath(offset = 0, closed = true) {
  const points = Array.from({ length: 145 }, (_, index) => {
    const p = index / 144
    return `${(p * 1440).toFixed(1)} ${(groundY(p) + offset).toFixed(2)}`
  })
  return `M${points.join(' L')}${closed ? ' V36 H0 Z' : ''}`
}

const HILL = hillPath()
const HILL_SHADE = hillPath(9, false)

// x: vị trí tâm (%); sway: đung đưa; sink: độ lún xuống cỏ (px).
const scenery = [
  { Shape: PineTree, height: 92, x: 5, sway: true, delay: -0.4 },
  { Shape: BlossomTree, height: 118, x: 12, sway: true, delay: -1.6 },
  { Shape: Flower, height: 26, props: { color: '#ff9ec0' }, x: 18.5, sway: true, delay: -0.9 },
  { Shape: Bush, height: 30, x: 23, sink: 6 },
  { Shape: Mushroom, height: 22, x: 27 },
  { Shape: Flower, height: 22, props: { color: '#ffffff' }, x: 30, sway: true, delay: -2.1 },
  { Shape: RoundTree, height: 108, x: 37, sway: true, delay: -1.1, className: 'hidden sm:block' },
  { Shape: Signpost, height: 54, x: 44, className: 'hidden md:block' },
  { Shape: Flower, height: 26, props: { color: '#ffc83d' }, x: 49, sway: true, delay: -0.3 },
  { Shape: Bush, height: 28, props: { color: 'pink' }, x: 53, sink: 6 },
  { Shape: Rock, height: 16, x: 57.5 },
  { Shape: Flower, height: 22, props: { color: '#ff9ec0' }, x: 60, sway: true, delay: -1.8 },
  { Shape: PineTree, height: 104, x: 65, sway: true, delay: -2.4, className: 'hidden sm:block' },
  { Shape: Flower, height: 24, props: { color: '#ffffff' }, x: 71, sway: true, delay: -0.7 },
  { Shape: RoundTree, height: 104, x: 77, sway: true, delay: -1.3, className: 'hidden md:block' },
  { Shape: Mushroom, height: 18, x: 82 },
  { Shape: Flower, height: 26, props: { color: '#ffc83d' }, x: 86, sway: true, delay: -2.0 },
  { Shape: BlossomTree, height: 118, x: 93, sway: true, delay: -0.6, className: 'hidden md:block' },
]

const butterflies = [
  { x: 20, bottom: 70, color: '#ffc83d', delay: 0 },
  { x: 58, bottom: 82, color: '#ff9ec0', delay: -3 },
  { x: 84, bottom: 64, color: '#9bd7ff', delay: -6, className: 'hidden sm:block' },
]

// Mỗi con sóc: thời gian một vòng, tỉ lệ thời gian đang chạy (phần còn lại nấp ngoài màn hình), hướng chạy.
const squirrels = [
  { cycle: 26000, running: 0.36, delay: 2000, reverse: false, height: 36 },
  { cycle: 34000, running: 0.3, delay: 13000, reverse: true, height: 32 },
  { cycle: 41000, running: 0.26, delay: 24000, reverse: false, height: 28 },
]

function RunningSquirrel({ cycle, running, delay, reverse, height }) {
  const ref = useRef(null)
  useEffect(() => {
    const element = ref.current
    if (!element?.animate) return undefined
    const steps = 24
    const frames = Array.from({ length: steps + 1 }, (_, index) => {
      const t = index / steps
      const p = reverse ? 1.06 - t * 1.12 : -0.06 + t * 1.12
      const clamped = Math.min(1, Math.max(0, p))
      return { left: `${p * 100}%`, bottom: `${groundBottom(clamped, 2)}px`, offset: t * running }
    })
    frames.push({ ...frames[frames.length - 1], offset: 1 })
    const animation = element.animate(frames, { duration: cycle, delay, iterations: Infinity, fill: 'both' })
    return () => animation.cancel()
  }, [cycle, running, delay, reverse])

  return (
    <div ref={ref} className="garden-squirrel absolute" style={{ left: reverse ? '106%' : '-6%' }}>
      <div style={{ transform: reverse ? 'scaleX(-1)' : undefined }}>
        <Squirrel height={height} className="garden-squirrel__hop" />
      </div>
    </div>
  )
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return undefined
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

// className: thêm nền trời (vd. 'pixel-footer__sky'); withSoil: kèm một dải đất bên dưới cỏ.
function GardenScenery({ className = '', withSoil = false }) {
  const reducedMotion = usePrefersReducedMotion()
  return (
    <div aria-hidden="true">
      <div className={`relative h-[140px] overflow-hidden sm:h-[170px] ${className}`}>
        {butterflies.map((butterfly) => (
          <div
            key={butterfly.x}
            className={`garden-butterfly absolute ${butterfly.className || ''}`}
            style={{ left: `${butterfly.x}%`, bottom: butterfly.bottom, animationDelay: `${butterfly.delay}s` }}
          >
            <Butterfly size={28} color={butterfly.color} />
          </div>
        ))}

        {scenery.map(({ Shape, height, props, x, sway, delay, sink, className: shapeClass }) => (
          <div
            key={`${x}-${Shape.name}`}
            className={`absolute -translate-x-1/2 ${shapeClass || ''}`}
            style={{ left: `${x}%`, bottom: groundBottom(x / 100, sink) }}
          >
            <Shape
              height={height}
              {...props}
              className={`block ${sway ? 'pixel-sway' : ''}`}
              style={{ animationDelay: `${delay || 0}s` }}
            />
          </div>
        ))}

        {!reducedMotion && squirrels.map((squirrel) => <RunningSquirrel key={squirrel.cycle} {...squirrel} />)}

        {/* Đồi cỏ uốn lượn: vẽ sau cùng để gốc cây và chân sóc lún nhẹ vào cỏ */}
        <svg className="absolute inset-x-0 bottom-0 w-full" style={{ height: GRASS_HEIGHT }} viewBox={`0 0 1440 ${GRASS_HEIGHT}`} preserveAspectRatio="none">
          <path d={HILL} fill="#7ccb4f" stroke="#141414" strokeWidth="4" vectorEffect="non-scaling-stroke" />
          <path d={HILL_SHADE} fill="none" stroke="#5fb043" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      {withSoil && <div className="pixel-footer__soil h-10" />}
    </div>
  )
}

export default GardenScenery
