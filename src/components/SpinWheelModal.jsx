import { useEffect, useMemo, useRef, useState } from 'react'
import { X, Sparkles, Play, CheckCircle2, Disc3 } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { getPositionLabel } from '../config'
import { playWheelTick, playWheelWin } from '../lib/sound'

const SLICE_COLORS = [
  '#f59e0b',
  '#2563eb',
  '#10b981',
  '#e11d48',
  '#7c3aed',
  '#0891b2',
  '#ea580c',
  '#4f46e5',
]

/**
 * #1 Spin-the-Wheel Player Picker
 * Synchronized live across Operator Projector & all public Viewer phones!
 */
export default function SpinWheelModal({
  open,
  onClose,
  allPlayers = [],
  pendingPlayers = [],
  isOperator = false,
  soundOn = true,
  spinCommand = null,
  onTriggerSpin,
  onPickWinner,
}) {
  const { lang, tr } = useLang()
  const canvasRef = useRef(null)
  const rafRef = useRef(null)
  const lastSliceIdxRef = useRef(-1)
  const lastSpinTsRef = useRef(0)

  const [spinning, setSpinning] = useState(false)
  const [angle, setAngle] = useState(0)
  const [winner, setWinner] = useState(null)
  const [activeSliceIds, setActiveSliceIds] = useState([])

  // Determine which players appear on the wheel (max 16 slices for crisp readability)
  const wheelPlayers = useMemo(() => {
    if (activeSliceIds.length > 0) {
      const byId = Object.fromEntries(allPlayers.map((p) => [p.id, p]))
      const list = activeSliceIds.map((id) => byId[id]).filter(Boolean)
      if (list.length > 0) return list
    }
    return pendingPlayers.slice(0, 16)
  }, [activeSliceIds, allPlayers, pendingPlayers])

  // Reset wheel slice preview when modal opens cleanly
  useEffect(() => {
    if (open && !spinning && !spinCommand) {
      setWinner(null)
      setActiveSliceIds(pendingPlayers.slice(0, 16).map((p) => p.id))
    }
  }, [open])

  // Draw glowing golden wheel onto Canvas whenever angle or slice list updates
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || wheelPlayers.length === 0) return
    const ctx = canvas.getContext('2d')
    const size = canvas.width
    const cx = size / 2
    const cy = size / 2
    const radius = cx - 22

    ctx.clearRect(0, 0, size, size)

    // Outer stadium gold ring glow
    ctx.save()
    const ringGrad = ctx.createLinearGradient(0, 0, size, size)
    ringGrad.addColorStop(0, '#fde047')
    ringGrad.addColorStop(0.5, '#f59e0b')
    ringGrad.addColorStop(1, '#b45309')
    ctx.beginPath()
    ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2)
    ctx.fillStyle = ringGrad
    ctx.shadowColor = 'rgba(250, 204, 21, 0.5)'
    ctx.shadowBlur = 22
    ctx.fill()
    ctx.restore()

    // Draw slices
    const count = wheelPlayers.length
    const step = (Math.PI * 2) / count

    for (let i = 0; i < count; i++) {
      const p = wheelPlayers[i]
      const start = angle + i * step
      const end = start + step

      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.arc(cx, cy, radius, start, end)
      ctx.closePath()
      ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length]
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'
      ctx.lineWidth = 2.5
      ctx.stroke()

      // Label inside slice
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(start + step / 2)
      ctx.textAlign = 'right'
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = 'rgba(0,0,0,0.65)'
      ctx.shadowBlur = 4
      const code = p.reg_code || `P${i + 1}`
      ctx.font = count > 12 ? '900 17px system-ui, sans-serif' : '900 20px system-ui, sans-serif'
      ctx.fillText(code, radius - 22, 6)
      ctx.font = '700 13px "Noto Sans Kannada", sans-serif'
      const shortName = String(p.full_name || '').slice(0, 11)
      ctx.fillStyle = 'rgba(255,255,255,0.92)'
      ctx.fillText(shortName, radius - 22, 22)
      ctx.restore()
    }

    // Center decorative studs around outer rim
    for (let i = 0; i < Math.max(count, 12); i++) {
      const a = angle + (i * Math.PI * 2) / Math.max(count, 12)
      const sx = cx + Math.cos(a) * (radius + 6)
      const sy = cy + Math.sin(a) * (radius + 6)
      ctx.beginPath()
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2)
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#0b1433'
      ctx.fill()
    }

    // Center hub button circle
    ctx.beginPath()
    ctx.arc(cx, cy, 42, 0, Math.PI * 2)
    ctx.fillStyle = '#040c24'
    ctx.fill()
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 5
    ctx.stroke()

    ctx.fillStyle = '#fde047'
    ctx.font = '900 16px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('KT27', cx, cy + 6)
  }, [angle, wheelPlayers])

  // Animate synchronized spin whenever `spinCommand` updates
  useEffect(() => {
    if (!spinCommand?.ts || spinCommand.ts === lastSpinTsRef.current) return
    lastSpinTsRef.current = spinCommand.ts

    const { sliceIds, winnerId, targetAngle } = spinCommand
    if (!Array.isArray(sliceIds) || sliceIds.length === 0) return

    setActiveSliceIds(sliceIds)
    setWinner(null)
    setSpinning(true)

    const startAngle = angle % (Math.PI * 2)
    const finalAngle = targetAngle
    const duration = 4300
    const startTime = performance.now()
    const count = sliceIds.length
    const step = (Math.PI * 2) / count
    lastSliceIdxRef.current = -1

    // Smooth quintic ease-out for dramatic IPL wheel deceleration
    const easeOut = (t) => 1 - Math.pow(1 - t, 4.2)

    const frame = (now) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / duration)
      const current = startAngle + (finalAngle - startAngle) * easeOut(t)
      setAngle(current)

      // Determine slice currently under TOP pointer (-Math.PI / 2)
      const pointerRel = ((-Math.PI / 2 - current) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)
      const sliceIdx = Math.floor(pointerRel / step) % count
      if (sliceIdx !== lastSliceIdxRef.current) {
        lastSliceIdxRef.current = sliceIdx
        if (t < 0.99) playWheelTick(soundOn)
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame)
      } else {
        setSpinning(false)
        const winObj = allPlayers.find((p) => p.id === winnerId) || null
        setWinner(winObj)
        playWheelWin(soundOn)
      }
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(frame)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [spinCommand, soundOn, allPlayers])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  if (!open) return null

  const handleOperatorSpin = () => {
    if (!isOperator || spinning || pendingPlayers.length === 0) return
    // Shuffle up to 16 pending players so every spin feels fair & exciting
    const pool = [...pendingPlayers].sort(() => Math.random() - 0.5).slice(0, 16)
    const winnerIndex = Math.floor(Math.random() * pool.length)
    const winnerPlayer = pool[winnerIndex]
    const count = pool.length
    const step = (Math.PI * 2) / count
    // Align center of winner slice to TOP pointer (-Math.PI/2)
    const centerOfWinnerSlice = winnerIndex * step + step / 2
    const jitter = (Math.random() - 0.5) * step * 0.55
    const desiredMod = ((-Math.PI / 2 - centerOfWinnerSlice + jitter) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)
    const extraSpins = 7 * Math.PI * 2
    const currentMod = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
    const targetAngle = angle - currentMod + extraSpins + desiredMod

    onTriggerSpin?.({
      ts: Date.now(),
      sliceIds: pool.map((p) => p.id),
      winnerId: winnerPlayer.id,
      targetAngle,
    })
  }

  return (
    <div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="relative w-full max-w-xl glass-gold rounded-[2rem] p-5 sm:p-7 text-center animate-pop border-2 border-amber-400/55 shadow-[0_25px_80px_rgba(0,0,0,0.75)]">
        <button
          type="button"
          onClick={onClose}
          disabled={spinning && isOperator}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer disabled:opacity-40"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/18 border border-amber-400/45 text-amber-200 text-xs font-black mb-2">
          <Disc3 className={`w-3.5 h-3.5 ${spinning ? 'animate-spin' : ''}`} />
          <span>{isOperator ? tr('ಲೈವ್ ಚಕ್ರ ಆಯ್ಕೆ', 'LIVE WHEEL PICKER') : tr('ಲೈವ್ ಸ್ಪಿನ್ ವೀಕ್ಷಿಸಿ', 'LIVE WHEEL SPIN')}</span>
        </div>

        <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-gold-gradient mb-3">
          {tr('ಚಕ್ರ ತಿರುಗಿಸಿ ಆಟಗಾರರನ್ನು ಆಯ್ಕೆಮಾಡಿ!', 'Spin the Wheel — Next Player!')}
        </h3>

        {/* Wheel + Top Golden Pointer */}
        <div className="relative mx-auto w-[300px] h-[300px] sm:w-[370px] sm:h-[370px] my-3 flex items-center justify-center">
          {/* Top Pointer Triangle */}
          <div
            className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0"
            style={{
              borderLeft: '16px solid transparent',
              borderRight: '16px solid transparent',
              borderTop: '30px solid #fef08a',
              filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.7))',
            }}
          />
          {wheelPlayers.length > 0 ? (
            <canvas
              ref={canvasRef}
              width={460}
              height={460}
              className="w-full h-full drop-shadow-[0_14px_38px_rgba(0,0,0,0.65)]"
            />
          ) : (
            <div className="text-sm text-slate-300 font-bold">
              {tr('ಬಾಕಿ ಆಟಗಾರರು ಇಲ್ಲ.', 'No pending players remaining.')}
            </div>
          )}
        </div>

        {/* Locked Winner Reveal */}
        {winner && !spinning && (
          <div className="mb-4 rounded-2xl bg-emerald-500/20 border-2 border-emerald-400 px-4 py-3 flex items-center justify-center gap-3 animate-pop">
            {winner.photo_url ? (
              <img
                src={winner.photo_url}
                alt={winner.full_name}
                className="w-12 h-12 rounded-xl object-cover border-2 border-amber-300 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 font-black text-xl flex items-center justify-center shrink-0">
                {String(winner.full_name || 'P').charAt(0)}
              </div>
            )}
            <div className="text-left min-w-0">
              <div className="text-[10px] font-black text-emerald-300 tracking-wider uppercase flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>{winner.reg_code} • {tr('ಆಯ್ಕೆಯಾದರು!', 'SELECTED!')}</span>
              </div>
              <div className="font-display text-xl font-extrabold text-white truncate">
                {winner.full_name}
              </div>
              <div className="text-[11px] font-bold text-amber-200">
                {getPositionLabel(winner.position, lang)} • {winner.village}
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {isOperator ? (
            <>
              <button
                type="button"
                disabled={spinning || pendingPlayers.length === 0}
                onClick={handleOperatorSpin}
                className="btn-gold inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm sm:text-base font-black cursor-pointer disabled:opacity-40 shadow-xl"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {spinning
                    ? tr('ತಿರುಗುತ್ತಿದೆ...', 'Spinning...')
                    : winner
                    ? tr('ಮತ್ತೊಮ್ಮೆ ತಿರುಗಿಸಿ', 'Spin Again')
                    : tr('ಚಕ್ರ ತಿರುಗಿಸಿ!', 'SPIN NOW!')}
                </span>
              </button>

              {winner && !spinning && (
                <button
                  type="button"
                  onClick={() => {
                    onPickWinner?.(winner.id)
                    onClose()
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm cursor-pointer shadow-xl"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{tr('ವೇದಿಕೆಗೆ ಕರೆತನ್ನಿ', 'Send to Stage')}</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-extrabold text-white cursor-pointer"
            >
              {spinning ? tr('ಫಲಿತಾಂಶಕ್ಕಾಗಿ ಕಾಯಿರಿ...', 'Watch it land...') : tr('ಮುಚ್ಚಿ', 'Close')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
