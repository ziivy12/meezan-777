import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

/**
 * Living architectural light-mode backdrop for Meezan 777:
 * Subtle topographic financial waves, compass rings, and soft editorial light washes
 * that react gently to pointer movement without distracting from numbers.
 */
export function HorizonBackdrop() {
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 18
      const ny = (e.clientY / window.innerHeight - 0.5) * 12
      setOffset({ x: nx, y: ny })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden horizon-grid-bg no-print"
    >
      {/* Top architectural contour waves */}
      <motion.svg
        viewBox="0 0 1440 520"
        fill="none"
        preserveAspectRatio="none"
        animate={{ x: offset.x * 0.4, y: offset.y * 0.4 }}
        transition={{ type: 'spring', stiffness: 40, damping: 24 }}
        className="absolute top-0 inset-x-0 w-full h-[460px] opacity-80"
      >
        <defs>
          <linearGradient id="mz-wave-a" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0f7f6b" stopOpacity="0.14" />
            <stop offset="50%" stopColor="#1b9680" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#d95a34" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="mz-wave-b" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0d6e5d" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#0d6e5d" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 145C230 95 410 225 710 175C1010 125 1190 55 1440 125V0H0V145Z"
          fill="url(#mz-wave-b)"
        />
        <path
          d="M-40 250C260 170 460 320 780 230C1060 150 1240 240 1480 175"
          stroke="url(#mz-wave-a)"
          strokeWidth="2"
        />
        <path
          d="M-40 305C280 230 490 365 810 275C1080 200 1260 285 1480 225"
          stroke="url(#mz-wave-a)"
          strokeWidth="1.25"
          strokeDasharray="6 8"
        />
        <path
          d="M-40 365C310 295 540 410 850 325C1120 255 1290 320 1480 275"
          stroke="#0f7f6b"
          strokeOpacity="0.07"
          strokeWidth="1"
        />
      </motion.svg>

      {/* Architectural compass coin rings (top-end corner) */}
      <motion.svg
        viewBox="0 0 360 360"
        fill="none"
        animate={{ x: -offset.x * 0.7, y: -offset.y * 0.7 }}
        transition={{ type: 'spring', stiffness: 45, damping: 25 }}
        className="absolute -top-12 -end-16 w-[320px] sm:w-[420px] h-auto opacity-75 animate-drift-gentle"
      >
        <circle cx="180" cy="180" r="145" stroke="#0d6e5d" strokeOpacity="0.11" strokeWidth="1.2" />
        <circle
          cx="180"
          cy="180"
          r="112"
          stroke="#0d6e5d"
          strokeOpacity="0.14"
          strokeWidth="1"
          strokeDasharray="5 7"
        />
        <circle cx="180" cy="180" r="76" stroke="#d95a34" strokeOpacity="0.15" strokeWidth="1.2" />
        <circle cx="180" cy="35" r="4" fill="#0f7f6b" fillOpacity="0.35" />
        <circle cx="292" cy="180" r="3.5" fill="#d95a34" fillOpacity="0.4" />
        <line x1="180" y1="20" x2="180" y2="340" stroke="#0d6e5d" strokeOpacity="0.06" />
        <line x1="20" y1="180" x2="340" y2="180" stroke="#0d6e5d" strokeOpacity="0.06" />
      </motion.svg>

      {/* Bottom subtle rising wealth bars silhouette */}
      <svg
        viewBox="0 0 600 220"
        fill="none"
        className="absolute bottom-0 start-0 w-[340px] sm:w-[520px] h-auto opacity-55"
      >
        <rect x="24" y="150" width="38" height="70" rx="8" fill="#0f7f6b" fillOpacity="0.07" />
        <rect x="78" y="120" width="38" height="100" rx="8" fill="#0f7f6b" fillOpacity="0.085" />
        <rect x="132" y="92" width="38" height="128" rx="8" fill="#0f7f6b" fillOpacity="0.1" />
        <rect x="186" y="64" width="38" height="156" rx="8" fill="#0f7f6b" fillOpacity="0.12" />
        <rect x="240" y="34" width="38" height="186" rx="8" fill="#d95a34" fillOpacity="0.09" />
      </svg>
    </div>
  )
}

/**
 * Restrained Horizon 3D Tilt Card (<= 4.5deg ceiling, subtle surface sheen).
 */
export function TiltCard({
  children,
  className = '',
  maxTilt = 4,
}: {
  children: React.ReactNode
  className?: string
  maxTilt?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })
  const capped = Math.min(5, Math.max(0, maxTilt))

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    setTilt({
      rx: (0.5 - py) * capped * 2,
      ry: (px - 0.5) * capped * 2,
      gx: px * 100,
      gy: py * 100,
      active: true,
    })
  }

  function onLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{
        transform: tilt.active
          ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale3d(1.006, 1.006, 1)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
        transition: tilt.active ? 'transform 0.08s ease-out' : 'transform 0.28s ease-out',
      }}
      className={`relative overflow-hidden ${className}`}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(15, 127, 107, 0.08), transparent 65%)`,
        }}
      />
    </div>
  )
}

/**
 * Smoothly ticks OMR numbers up/down when expenses, presets, or goals change.
 */
export function AnimatedNumber({
  value,
  decimals = 3,
  prefix = '',
  suffix = '',
  className = '',
}: {
  value: number
  decimals?: 0 | 1 | 2 | 3
  prefix?: string
  suffix?: string
  className?: string
}) {
  const [display, setDisplay] = useState(value)
  const prevRef = useRef(value)

  useEffect(() => {
    const startVal = prevRef.current
    const diff = value - startVal
    if (Math.abs(diff) < 0.0005) {
      setDisplay(value)
      prevRef.current = value
      return
    }
    const duration = 360
    const startTime = performance.now()
    let rafId = 0

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const current = startVal + diff * eased
      setDisplay(current)
      if (t < 1) {
        rafId = requestAnimationFrame(step)
      } else {
        prevRef.current = value
      }
    }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [value])

  const formatted = display.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return (
    <span className={`font-latin ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

/**
 * Crisp geometric celebration micro-burst on wins (goal deposit / resisted buy).
 */
export function CelebrationBurst({ burstKey }: { burstKey: number }) {
  if (burstKey === 0) return null
  const particles = [
    { x: -75, y: -60, c: '#0f7f6b', s: 8 },
    { x: 75, y: -55, c: '#d95a34', s: 8 },
    { x: -45, y: -90, c: '#1b9680', s: 6 },
    { x: 45, y: -88, c: '#ee795c', s: 7 },
    { x: 0, y: -102, c: '#0d6e5d', s: 9 },
    { x: -95, y: -15, c: '#3eb59e', s: 6 },
    { x: 95, y: -15, c: '#f6a490', s: 6 },
    { x: -30, y: -42, c: '#d95a34', s: 5 },
    { x: 30, y: -42, c: '#0f7f6b', s: 5 },
  ]
  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center"
    >
      <div className="relative">
        {particles.map((p, idx) => (
          <motion.span
            key={idx}
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: p.x, y: p.y, scale: 1, opacity: 0, rotate: idx * 35 }}
            transition={{ duration: 0.72, ease: 'easeOut' }}
            style={{
              width: p.s,
              height: p.s,
              backgroundColor: p.c,
            }}
            className="absolute rounded-sm"
          />
        ))}
      </div>
    </div>
  )
}
