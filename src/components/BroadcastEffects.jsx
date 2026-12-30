import { useEffect, useState } from 'react'
import { Flame, Sparkles, TrendingUp, Zap, Trophy } from 'lucide-react'
import { TOURNAMENT, getPositionLabel } from '../config'
import { useLang } from '../context/LanguageContext'

/**
 * Dramatic 2-second TV-Broadcast Player Walk-Out Reveal whenever a new player hits the stage!
 */
export function PlayerWalkoutSplash({ player, basePrice }) {
  const { lang, tr } = useLang()
  const [visibleKey, setVisibleKey] = useState('')

  useEffect(() => {
    if (!player?.id) return
    const key = `${player.id}-${Date.now()}`
    setVisibleKey(key)
    const id = setTimeout(() => {
      setVisibleKey((prev) => (prev === key ? '' : prev))
    }, 2200)
    return () => clearTimeout(id)
  }, [player?.id])

  if (!player || !visibleKey) return null

  return (
    <div
      key={visibleKey}
      className="pointer-events-none fixed inset-0 z-[108] flex items-center justify-center p-4 bg-[#020718]/78 backdrop-blur-sm animate-walkout"
    >
      <div className="relative overflow-hidden max-w-2xl w-full rounded-[2.2rem] bg-gradient-to-br from-[#12358c] via-[#071845] to-[#020718] border-2 border-amber-400 p-7 sm:p-10 text-center shadow-[0_30px_120px_rgba(250,204,21,0.38)]">
        <div className="pointer-events-none absolute -inset-24 sunburst-rays opacity-35" />

        <div className="relative z-10 flex flex-col items-center">
          <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs tracking-widest uppercase mb-4 shadow-lg">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{tr('ಮುಂದಿನ ಆಟಗಾರ', 'NEXT ON THE BLOCK')}</span>
          </div>

          <div className="w-40 h-44 sm:w-52 sm:h-56 rounded-3xl overflow-hidden border-4 border-amber-400 shadow-2xl bg-blue-950 flex items-center justify-center mb-4">
            {player.photo_url ? (
              <img src={player.photo_url} alt={player.full_name} className="w-full h-full object-cover" />
            ) : (
              <span className="font-display text-7xl font-black text-amber-300">
                {String(player.full_name || 'P').charAt(0)}
              </span>
            )}
          </div>

          <div className="px-4 py-1 rounded-xl bg-amber-400/20 border border-amber-400/60 text-amber-200 font-black text-base mb-2">
            {player.reg_code} • {getPositionLabel(player.position, lang)}
          </div>

          <h2 className="font-display text-4xl sm:text-6xl font-black text-white leading-tight drop-shadow-xl">
            {player.full_name}
          </h2>

          <p className="text-base sm:text-xl font-bold text-blue-200 mt-1">
            {player.village} • {tr(`ಮೂಲ ಬೆಲೆ: ₹${Number(basePrice || 1000).toLocaleString('en-IN')}`, `Base Price: ₹${Number(basePrice || 1000).toLocaleString('en-IN')}`)}
          </p>
        </div>
      </div>
    </div>
  )
}

/**
 * Live Bid Momentum & Multiplier Bar (e.g. "6.5× BASE PRICE!")
 */
export function BidMomentumBar({ bidHistory = [], teams = [], basePrice = 1000, currentBid = 1000 }) {
  const { tr } = useLang()
  const multiplier = Math.max(1, currentBid / Math.max(1, basePrice))
  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]))
  const isHot = multiplier >= 3
  const fillPct = Math.min(100, Math.round((multiplier / 10) * 100))

  if (bidHistory.length === 0) return null

  return (
    <div className="rounded-2xl bg-[#040d28]/80 border border-white/12 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-extrabold text-slate-300 inline-flex items-center gap-1.5">
          {isHot ? (
            <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
          ) : (
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          )}
          <span>{tr('ಬಿಡ್ ವೇಗ / ಏರಿಕೆ', 'Bid Momentum')}</span>
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-full font-black text-[11px] ${
            isHot
              ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow'
              : 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
          }`}
        >
          {multiplier.toFixed(multiplier % 1 === 0 ? 0 : 1)}× {tr('ಮೂಲ ಬೆಲೆ', 'BASE')}
        </span>
      </div>

      {/* Glowing thermometer bar */}
      <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.max(8, fillPct)}%`,
            background: isHot
              ? 'linear-gradient(90deg, #facc15, #f97316, #ef4444)'
              : 'linear-gradient(90deg, #3b82f6, #10b981, #facc15)',
          }}
        />
      </div>

      {/* Colored mini step bars showing exact bid climb sequence */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {bidHistory.slice(-14).map((b, i) => {
          const team = teamMap[b.teamId]
          return (
            <div
              key={`${b.amount}-${i}`}
              title={`${team?.name || 'Team'}: ₹${Number(b.amount).toLocaleString('en-IN')}`}
              className="h-5 min-w-[20px] flex-1 rounded-md flex items-center justify-center text-[9px] font-black text-slate-950 transition-transform hover:scale-105"
              style={{
                backgroundColor: team?.color || '#facc15',
                opacity: i === bidHistory.slice(-14).length - 1 ? 1 : 0.72,
              }}
            >
              {Math.round(b.amount / 1000) >= 1 ? `${(b.amount / 1000).toFixed(b.amount % 1000 === 0 ? 0 : 1)}k` : b.amount}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Full-Screen TV Broadcast Victory Card for SOLD / UNSOLD
 */
export function VerdictOverlay({ stampState, player, team, basePrice = 1000 }) {
  const { tr } = useLang()
  if (!stampState) return null

  const isSold = stampState.type === 'sold'
  const teamColor = team?.color || '#10b981'
  const amount = Number(stampState.amount || 0)
  const mult = Math.max(1, amount / Math.max(1, basePrice))

  return (
    <div
      className="absolute inset-0 z-30 backdrop-blur-[4px] flex items-center justify-center p-4 pointer-events-none"
      style={{
        background: isSold
          ? `radial-gradient(circle at center, ${teamColor}66 0%, rgba(2,6,23,0.9) 75%)`
          : 'radial-gradient(circle at center, rgba(225,29,72,0.45) 0%, rgba(2,6,23,0.92) 75%)',
      }}
    >
      {isSold && <div className="pointer-events-none absolute -inset-40 sunburst-rays opacity-30" />}

      <div
        className={`relative z-10 animate-stamp px-8 sm:px-12 py-6 sm:py-8 rounded-[2.2rem] border-[5px] text-center shadow-2xl max-w-lg w-full ${
          isSold
            ? 'border-amber-300 bg-[#051535]/95'
            : 'border-rose-400 bg-[#2a0a16]/95'
        }`}
        style={isSold ? { boxShadow: `0 0 80px ${teamColor}88` } : undefined}
      >
        <div className="text-[11px] font-black tracking-[0.2em] uppercase text-amber-300 mb-1">
          {tr(TOURNAMENT.title, TOURNAMENT.titleEn)} {TOURNAMENT.year}
        </div>

        <div
          className={`font-display text-5xl sm:text-7xl font-black tracking-wide leading-none ${
            isSold ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {isSold ? tr('ಮಾರಾಟ!', 'SOLD!') : tr('ಹರಾಜಾಗಲಿಲ್ಲ', 'UNSOLD')}
        </div>

        {player?.full_name && (
          <div className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-2">
            {player.full_name}
          </div>
        )}

        {isSold && (
          <div className="mt-3 pt-3 border-t border-white/15 space-y-1.5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-extrabold text-base sm:text-xl text-white border" style={{ borderColor: teamColor, backgroundColor: `${teamColor}33` }}>
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: teamColor }} />
              <span>{stampState.teamName}</span>
            </div>
            <div className="font-display text-4xl sm:text-5xl font-black text-amber-300">
              ₹{amount.toLocaleString('en-IN')}
            </div>
            {mult >= 2 && (
              <div className="inline-block px-3 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black">
                {mult.toFixed(mult % 1 === 0 ? 0 : 1)}× {tr('ಮೂಲ ಬೆಲೆ!', 'BASE PRICE!')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * #1 Power Bid Shockwave Overlay!
 * Fires whenever a bid jumps ≥ ₹2,000 over the previous bid in one single shot!
 */
export function PowerBidShockwave({ powerBidEvent }) {
  const { tr } = useLang()
  if (!powerBidEvent?.id) return null

  return (
    <>
      <div
        key={`ring-${powerBidEvent.id}`}
        className="animate-shockwave"
        aria-hidden="true"
      />
      <div
        key={`toast-${powerBidEvent.id}`}
        className="pointer-events-none fixed top-20 left-1/2 z-[114] w-[92%] max-w-md animate-flash-toast"
      >
        <div
          className="rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-300 to-orange-500 p-[2px] shadow-[0_14px_50px_rgba(250,204,21,0.55)]"
        >
          <div className="rounded-2xl bg-[#040d28]/95 px-5 py-3 flex items-center justify-center gap-3 text-center">
            <Zap className="w-7 h-7 text-amber-300 fill-amber-300 shrink-0 animate-pulse" />
            <div>
              <div className="text-[10px] font-black tracking-[0.22em] text-amber-300 uppercase">
                {tr('ಪವರ್ ಬಿಡ್!', 'POWER BID!')}
              </div>
              <div className="font-display text-lg sm:text-2xl font-black text-white leading-tight">
                +₹{Number(powerBidEvent.jump).toLocaleString('en-IN')}{' '}
                <span className="text-amber-300">{tr('ಏರಿಕೆ', 'BY')}</span>{' '}
                {powerBidEvent.teamName}
              </div>
            </div>
            <Zap className="w-7 h-7 text-amber-300 fill-amber-300 shrink-0 animate-pulse" />
          </div>
        </div>
      </div>
    </>
  )
}

/**
 * #3 New Auction Record Breaking-News Siren Banner!
 * Fires whenever currentBid strictly beats the highest SOLD price of the entire night!
 */
export function RecordBidBanner({ currentBid, maxSoldAmount, leadingTeam, visible }) {
  const { tr } = useLang()
  if (!visible || !maxSoldAmount || currentBid <= maxSoldAmount) return null

  return (
    <div className="relative z-20 mb-4 rounded-2xl bg-gradient-to-r from-amber-500/35 via-yellow-300/30 to-amber-500/35 border-2 border-amber-300 px-4 py-2.5 flex flex-wrap items-center justify-center gap-2.5 animate-record-glow">
      <Trophy className="w-5 h-5 text-amber-200 animate-bounce shrink-0" />
      <span className="font-display text-sm sm:text-lg font-black tracking-wide text-amber-100 uppercase">
        {tr('ಹೊಸ ದಾಖಲೆಯ ಬಿಡ್!', 'NEW AUCTION RECORD!')}
      </span>
      <span className="px-3 py-0.5 rounded-full bg-amber-300 text-slate-950 font-black text-xs sm:text-sm tabular-nums">
        ₹{Number(currentBid).toLocaleString('en-IN')}
      </span>
      {leadingTeam && (
        <span className="text-xs font-extrabold text-white">
          ({leadingTeam.name})
        </span>
      )}
    </div>
  )
}

/**
 * #2 Live "BIDDING WAR DUEL" Side-by-Side VS Face-Off Bar!
 * Shows the last 2 battling teams, their colors, remaining purses, and live bid count!
 */
export function BiddingWarFaceOff({ bidHistory = [], teams = [], teamStats = {} }) {
  const { tr } = useLang()
  if (bidHistory.length < 3) return null

  // Pick the 2 most recent distinct battling teams
  const seen = []
  for (let i = bidHistory.length - 1; i >= 0; i--) {
    const id = bidHistory[i].teamId
    if (id && !seen.includes(id)) seen.push(id)
    if (seen.length === 2) break
  }
  if (seen.length < 2) return null

  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]))
  const teamA = teamMap[seen[0]]
  const teamB = teamMap[seen[1]]
  if (!teamA || !teamB) return null

  const purseA = Number(teamStats[teamA.id]?.remainingPurse ?? teamA.purse ?? 0)
  const purseB = Number(teamStats[teamB.id]?.remainingPurse ?? teamB.purse ?? 0)
  const totalPurse = Math.max(1, purseA + purseB)
  const pctA = Math.round((purseA / totalPurse) * 100)

  return (
    <div className="relative z-20 mb-4 rounded-2xl bg-gradient-to-r from-[#040d28]/95 via-orange-950/55 to-[#040d28]/95 border-2 border-amber-400/65 p-3 sm:p-4 animate-pop shadow-xl">
      <div className="flex items-center justify-center gap-2 text-[10px] sm:text-xs font-black tracking-[0.2em] text-amber-300 uppercase mb-2.5">
        <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
        <span>
          {tr('ಬಿಡ್ಡಿಂಗ್ ಯುದ್ಧ!', 'BIDDING WAR FACE-OFF!')} • {bidHistory.length}{' '}
          {tr('ಬಿಡ್‌ಗಳು', 'BIDS')}
        </span>
        <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
      </div>

      <div className="grid grid-cols-11 items-center gap-2">
        {/* Team A */}
        <div
          className="col-span-5 rounded-xl border-2 px-3 py-2 text-left min-w-0"
          style={{ borderColor: teamA.color, backgroundColor: `${teamA.color}28` }}
        >
          <div className="text-xs sm:text-sm font-black text-white truncate">{teamA.name}</div>
          <div className="text-[10px] sm:text-xs font-extrabold text-amber-200 tabular-nums">
            {tr('ಪರ್ಸ್:', 'Purse:')} ₹{purseA.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Center VS Badge */}
        <div className="col-span-1 flex items-center justify-center">
          <span className="px-2 py-1 rounded-full bg-amber-400 text-slate-950 font-display text-xs sm:text-sm font-black shadow-lg">
            VS
          </span>
        </div>

        {/* Team B */}
        <div
          className="col-span-5 rounded-xl border-2 px-3 py-2 text-right min-w-0"
          style={{ borderColor: teamB.color, backgroundColor: `${teamB.color}28` }}
        >
          <div className="text-xs sm:text-sm font-black text-white truncate">{teamB.name}</div>
          <div className="text-[10px] sm:text-xs font-extrabold text-amber-200 tabular-nums">
            {tr('ಪರ್ಸ್:', 'Purse:')} ₹{purseB.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Live Purse Tug-of-War Comparison Bar */}
      <div className="mt-2.5 h-2 rounded-full overflow-hidden flex bg-white/10">
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${pctA}%`, backgroundColor: teamA.color }}
        />
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${100 - pctA}%`, backgroundColor: teamB.color }}
        />
      </div>
    </div>
  )
}
