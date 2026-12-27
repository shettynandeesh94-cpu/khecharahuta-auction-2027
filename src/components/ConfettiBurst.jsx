import { useMemo } from 'react'

const COLORS = ['#facc15', '#fde047', '#f59e0b', '#3b82f6', '#ffffff', '#10b981', '#f43f5e']

export default function ConfettiBurst({ triggerKey }) {
  const pieces = useMemo(() => {
    if (!triggerKey) return []
    return Array.from({ length: 48 }).map((_, i) => ({
      id: `${triggerKey}-${i}`,
      left: `${Math.random() * 100}%`,
      color: COLORS[i % COLORS.length],
      delay: `${Math.random() * 0.35}s`,
      duration: `${1.8 + Math.random() * 1.4}s`,
      rotate: `${Math.random() * 360}deg`,
      size: 7 + Math.round(Math.random() * 7),
    }))
  }, [triggerKey])

  if (!triggerKey) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[120] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            backgroundColor: p.color,
            width: `${p.size}px`,
            height: `${Math.round(p.size * 1.6)}px`,
            animationDelay: p.delay,
            animationDuration: p.duration,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}
    </div>
  )
}
