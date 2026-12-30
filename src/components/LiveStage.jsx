import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Gavel,
  Undo2,
  Shuffle,
  SkipForward,
  Ban,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Sparkles,
  AlertCircle,
  Volume2,
  Square,
  Flame,
  Download,
  Disc3,
} from 'lucide-react'
import { POSITIONS, TOURNAMENT, getPositionLabel } from '../config'
import { useLang } from '../context/LanguageContext'
import { downloadSoldPosterPNG } from '../lib/soldPoster'
import { BidMomentumBar, VerdictOverlay, PowerBidShockwave, RecordBidBanner, BiddingWarFaceOff } from './BroadcastEffects'
import CrowdPollWidget from './CrowdPollWidget'
import DjSoundboard from './DjSoundboard'
import { playPowerBidBoom, playRecordSiren, triggerHaptic } from '../lib/sound'

export default function LiveStage({
  players,
  teams,
  results,
  teamStats,
  currentPlayerId,
  basePrice,
  setBasePrice,
  currentBid,
  leadingTeamId,
  selectedTeamId,
  bidHistory,
  positionFilter,
  setPositionFilter,
  stampState,
  hammerCallStep,
  pollVotes = {},
  onOpenWheel,
  onPlayDjSfx,
  soundOn = true,
  onSelectPlayer,
  onSelectTeam,
  onRaiseBid,
  onUndoBid,
  onSell,
  onUnsold,
  onRandomPick,
  onNextPending,
  onAnnouncePlayer,
  onStartHammerCalls,
  onCancelHammerCalls,
}) {
  const { lang, tr } = useLang()
  const [exactBidInput, setExactBidInput] = useState('')
  const [bidWarning, setBidWarning] = useState('')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [pulseKey, setPulseKey] = useState(0)
  const [powerBidEvent, setPowerBidEvent] = useState(null)
  const [shakeKey, setShakeKey] = useState(0)
  const lastPowerKeyRef = useRef('')
  const lastRecordPlayerRef = useRef('')

  const maxSoldAmount = useMemo(() => {
    let max = 0
    for (const r of Object.values(results || {})) {
      if (r?.status === 'sold' && Number(r.amount) > max) max = Number(r.amount)
    }
    return max
  }, [results])

  const currentPlayer = players.find((p) => p.id === currentPlayerId) || null
  const leadingTeam = teams.find((t) => t.id === leadingTeamId) || null
  const targetTeamId = selectedTeamId || leadingTeamId
  const targetTeam = teams.find((t) => t.id === targetTeamId) || null

  const pendingPlayers = players.filter(
    (p) => !results[p.id] && (positionFilter === 'ALL' || p.position === positionFilter)
  )

  useEffect(() => {
    setPulseKey((k) => k + 1)
  }, [currentBid])

  // #1 Power Bid Shockwave detection (jump ≥ ₹2,000 in one shot!)
  useEffect(() => {
    if (!currentPlayerId || bidHistory.length === 0) return
    const latest = bidHistory[bidHistory.length - 1]
    const prevAmt = bidHistory.length >= 2 ? Number(bidHistory[bidHistory.length - 2].amount) : Number(basePrice || 0)
    const jump = Number(latest?.amount || 0) - prevAmt
    const eventKey = `${currentPlayerId}:${bidHistory.length}:${latest?.amount}`
    if (jump >= 2000 && eventKey !== lastPowerKeyRef.current) {
      lastPowerKeyRef.current = eventKey
      const team = teams.find((t) => t.id === latest.teamId)
      setPowerBidEvent({ id: eventKey, jump, teamName: team?.name || 'Team' })
      setShakeKey((k) => k + 1)
      playPowerBidBoom(soundOn)
      triggerHaptic([110, 40, 160])
      const tid = setTimeout(() => {
        setPowerBidEvent((cur) => (cur?.id === eventKey ? null : cur))
      }, 2400)
      return () => clearTimeout(tid)
    }
  }, [bidHistory, currentPlayerId, basePrice, teams, soundOn])

  // #3 New Auction Record Siren (once per player crossing previous night's record!)
  useEffect(() => {
    if (!currentPlayerId || !leadingTeamId || maxSoldAmount <= 0) return
    if (currentBid > maxSoldAmount && lastRecordPlayerRef.current !== currentPlayerId) {
      lastRecordPlayerRef.current = currentPlayerId
      playRecordSiren(soundOn)
      triggerHaptic([130, 50, 130, 50, 200])
    }
  }, [currentBid, maxSoldAmount, currentPlayerId, leadingTeamId, soundOn])

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  // Keyboard shortcuts for fast live auctioneer control!
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return
      if (!currentPlayer || stampState) return
      if (e.key === 'z' || e.key === 'Z') onUndoBid()
      if (e.key === 'n' || e.key === 'N') onNextPending()
      if (e.key === 'r' || e.key === 'R') onRandomPick()
      if (e.key === 'u' || e.key === 'U') onUnsold()
      if (e.key === 'a' || e.key === 'A') onAnnouncePlayer()
      if ((e.key === 'g' || e.key === 'G') && leadingTeamId) {
        if (hammerCallStep) onCancelHammerCalls()
        else onStartHammerCalls()
      }
      if (e.key === 'Enter' && leadingTeamId) onSell()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    currentPlayer,
    stampState,
    leadingTeamId,
    hammerCallStep,
    onUndoBid,
    onNextPending,
    onRandomPick,
    onUnsold,
    onSell,
    onAnnouncePlayer,
    onStartHammerCalls,
    onCancelHammerCalls,
  ])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }

  // Clicking a team card ONLY selects that team (does NOT auto-increase bid!)
  const handleTeamSelect = (team) => {
    if (!currentPlayer || stampState) return
    const stats = teamStats[team.id]
    if (!stats || stats.spotsLeft <= 0) return
    setBidWarning('')
    onSelectTeam(team.id)
  }

  const handleAddIncrement = (inc) => {
    if (!targetTeamId || stampState) return
    const stats = teamStats[targetTeamId]
    const nextAmount = currentBid + inc
    if (!stats || nextAmount > stats.maxSafeBid) {
      setBidWarning(
        tr(
          `ಈ ತಂಡದ ಗರಿಷ್ಠ ಸುರಕ್ಷಿತ ಬಿಡ್: ₹${(stats?.maxSafeBid || 0).toLocaleString('en-IN')}`,
          `Max safe bid for this team: ₹${(stats?.maxSafeBid || 0).toLocaleString('en-IN')}`
        )
      )
      return
    }
    setBidWarning('')
    onRaiseBid(targetTeamId, nextAmount)
  }

  const handleExactBidSubmit = (e) => {
    e.preventDefault()
    if (!targetTeamId || stampState) {
      setBidWarning(tr('ಮೊದಲು ಕೆಳಗಿನಿಂದ ತಂಡವನ್ನು ಆಯ್ಕೆಮಾಡಿ.', 'Please select a team card below first.'))
      return
    }
    const val = Number(exactBidInput)
    if (!val || val < basePrice) {
      setBidWarning(
        tr(
          `ಕನಿಷ್ಠ ಬಿಡ್ ಮೊತ್ತ ₹${basePrice.toLocaleString('en-IN')} ಆಗಿರಬೇಕು.`,
          `Bid amount must be at least ₹${basePrice.toLocaleString('en-IN')}.`
        )
      )
      return
    }
    const stats = teamStats[targetTeamId]
    if (stats && val > stats.maxSafeBid) {
      setBidWarning(
        tr(
          `ಈ ತಂಡದ ಗರಿಷ್ಠ ಸುರಕ್ಷಿತ ಬಿಡ್: ₹${stats.maxSafeBid.toLocaleString('en-IN')}`,
          `Max safe bid for this team: ₹${stats.maxSafeBid.toLocaleString('en-IN')}`
        )
      )
      return
    }
    setBidWarning('')
    onRaiseBid(targetTeamId, val)
    setExactBidInput('')
  }

  const currentResult = currentPlayer ? results[currentPlayer.id] : null

  // Detect live "BIDDING WAR!" when 2+ teams battle with 3+ bids!
  const uniqueBiddingTeams = Array.from(new Set(bidHistory.map((b) => b.teamId)))
    .map((id) => teams.find((t) => t.id === id))
    .filter(Boolean)
  const isBiddingWar = uniqueBiddingTeams.length >= 2 && bidHistory.length >= 3

  const callLabel =
    hammerCallStep === 1
      ? tr('ಒಂದು… (Going Once)', 'GOING ONCE! (1)')
      : hammerCallStep === 2
      ? tr('ಎರಡು… (Going Twice)', 'GOING TWICE! (2)')
      : hammerCallStep === 3
      ? tr('ಮೂರು… ಕೊನೆಯ ಕರೆ!', 'FINAL CALL! (3)')
      : ''

  return (
    <div className="space-y-4">
      {/* Top Auction Control Strip */}
      <div className="glass-panel rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#040e29] border border-white/15 text-xs sm:text-sm font-bold text-white outline-none focus:border-amber-400"
          >
            <option value="ALL">{tr('ಎಲ್ಲಾ ಸ್ಥಾನಗಳು', 'All Positions')}</option>
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {tr(p.short, p.shortEn)}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#040e29] border border-white/15 text-xs">
            <span className="text-slate-400 font-semibold">{tr('ಮೂಲ ಬೆಲೆ:', 'Base:')}</span>
            {[500, 1000, 2000, 5000].map((bp) => (
              <button
                key={bp}
                type="button"
                onClick={() => setBasePrice(bp)}
                className={`px-2 py-0.5 rounded-lg font-extrabold cursor-pointer transition-colors ${
                  basePrice === bp
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                ₹{bp.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-blue-500/15 border border-blue-400/30 text-xs font-extrabold text-blue-200">
            {tr(`ಬಾಕಿ ಆಟಗಾರರು: ${pendingPlayers.length}`, `Remaining: ${pendingPlayers.length}`)}
          </span>

          <button
            type="button"
            onClick={onAnnouncePlayer}
            disabled={!currentPlayer}
            title={tr('ಆಟಗಾರರ ಹೆಸರು ಮತ್ತೆ ಅನೌನ್ಸ್ ಮಾಡಿ (A)', 'Announce Player Again (A)')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/18 hover:bg-amber-400/30 border border-amber-400/45 text-xs font-extrabold text-amber-200 cursor-pointer disabled:opacity-40"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{tr('ಅನೌನ್ಸ್ (A)', 'Announce')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenWheel}
            disabled={pendingPlayers.length === 0}
            className="btn-gold inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer disabled:opacity-40 shadow"
          >
            <Disc3 className="w-3.5 h-3.5" />
            <span>{tr('ಚಕ್ರ ತಿರುಗಿಸಿ', 'Spin Wheel')}</span>
          </button>

          <button
            type="button"
            onClick={onRandomPick}
            disabled={pendingPlayers.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600/80 hover:bg-purple-500 text-xs font-extrabold text-white cursor-pointer disabled:opacity-40"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{tr('ಯಾದೃಚ್ಛಿಕ', 'Random')}</span>
          </button>

          <button
            type="button"
            onClick={onNextPending}
            disabled={pendingPlayers.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer disabled:opacity-40"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>{tr('ಮುಂದಿನ', 'Next')}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={tr('ಪೂರ್ಣ ಪರದೆ', 'Fullscreen Projector Mode')}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* #1 Power Bid Shockwave Overlay */}
      <PowerBidShockwave powerBidEvent={powerBidEvent} />

      {/* #5 Stage DJ Hype Soundboard */}
      <DjSoundboard onPlaySfx={onPlayDjSfx} />

      {/* Main Broadcast Stage */}
      {!currentPlayer ? (
        <div className="glass-gold rounded-3xl p-12 sm:p-16 text-center">
          <Sparkles className="w-14 h-14 text-amber-300 mx-auto mb-4" />
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-gold-gradient mb-3">
            {players.length === 0
              ? tr('ಆಟಗಾರರ ಪಟ್ಟಿಯನ್ನು ಲೋಡ್ ಮಾಡಿ!', 'Load Players to Start the Auction!')
              : tr('ಎಲ್ಲಾ ಆಟಗಾರರ ಬಿಡ್ಡಿಂಗ್ ಮುಗಿದಿದೆ!', 'All Players Completed!')}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-lg mx-auto">
            {players.length === 0
              ? tr(
                  'ಮೇಲಿನ "ಆಟಗಾರರ ಲೋಡ್" ಬಟನ್ ಒತ್ತಿ ನಿಮ್ಮ Supabase ದೃಢೀಕೃತ ಆಟಗಾರರನ್ನು ಅಥವಾ 12 ಡೆಮೋ ಆಟಗಾರರನ್ನು ಲೋಡ್ ಮಾಡಿ.',
                  'Click "Load Players" in the header to sync real Approved players from Supabase or load 12 practice players.'
                )
              : tr(
                  '"ಫಲಿತಾಂಶ" ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಅಂತಿಮ ತಂಡದ ಪಟ್ಟಿ ನೋಡಿ ಅಥವಾ "ಆಟಗಾರರು" ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಹರಾಜಾಗದವರನ್ನು ಮತ್ತೆ ಬಿಡ್ಡಿಂಗ್‌ಗೆ ತನ್ನಿ.',
                  'Check the Results tab for final team sheets, or re-auction unsold players from the Players tab.'
                )}
          </p>
        </div>
      ) : (
        <div
          key={shakeKey > 0 ? `stage-shake-${shakeKey}` : 'stage-steady'}
          className={`relative overflow-hidden glass-gold rounded-[2rem] p-5 sm:p-8 court-grid transition-all ${
            shakeKey > 0 ? 'animate-power-shake' : ''
          } ${
            hammerCallStep === 3
              ? 'ring-4 ring-rose-500 animate-final-call'
              : hammerCallStep === 2
              ? 'ring-4 ring-orange-400/80'
              : hammerCallStep === 1
              ? 'ring-4 ring-amber-400/75'
              : isBiddingWar
              ? 'ring-2 ring-amber-400/55'
              : ''
          }`}
        >
          {/* Ambient glow behind leading team */}
          {leadingTeam && (
            <div
              className="pointer-events-none absolute -top-20 right-0 w-[420px] h-[420px] rounded-full blur-[120px] opacity-30 transition-colors duration-500"
              style={{ backgroundColor: leadingTeam.color }}
            />
          )}

          {/* #3 NEW AUCTION RECORD BREAKING-NEWS SIREN */}
          {!stampState && (
            <RecordBidBanner
              currentBid={currentBid}
              maxSoldAmount={maxSoldAmount}
              leadingTeam={leadingTeam}
              visible={Boolean(leadingTeamId)}
            />
          )}

          {/* #2 LIVE BIDDING WAR DUEL FACE-OFF (Side-by-side VS + Remaining Purses!) */}
          {isBiddingWar && !hammerCallStep && !stampState && (
            <BiddingWarFaceOff
              bidHistory={bidHistory}
              teams={teams}
              teamStats={teamStats}
            />
          )}

          {/* LIVE 3-CALL IPL HAMMER BANNER */}
          {hammerCallStep && !stampState && (
            <div
              className={`relative z-20 mb-5 rounded-2xl border-2 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 animate-pop ${
                hammerCallStep === 3
                  ? 'bg-rose-600/35 border-rose-400 text-rose-100'
                  : hammerCallStep === 2
                  ? 'bg-orange-500/30 border-orange-400 text-orange-100'
                  : 'bg-amber-400/25 border-amber-400 text-amber-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <Gavel
                  key={hammerCallStep}
                  className="w-9 h-9 text-amber-300 animate-gavel-slam shrink-0"
                />
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-display text-xl font-black border-2 transition-all ${
                        hammerCallStep >= n
                          ? n === 3
                            ? 'bg-rose-500 border-white text-white scale-110 animate-pulse'
                            : 'bg-amber-400 border-white text-slate-950 scale-105'
                          : 'bg-black/30 border-white/25 text-white/40'
                      }`}
                    >
                      {n}
                    </span>
                  ))}
                </div>
                <span className="font-display text-xl sm:text-2xl font-black tracking-wide">
                  {callLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={onCancelHammerCalls}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-black/40 hover:bg-black/60 border border-white/25 text-xs font-extrabold text-white cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>{tr('ಕರೆ ನಿಲ್ಲಿಸಿ', 'Stop Call')}</span>
              </button>
            </div>
          )}

          {/* Full-Screen Broadcast SOLD / UNSOLD Victory Card */}
          <VerdictOverlay
            stampState={stampState}
            player={currentPlayer}
            team={leadingTeam}
            basePrice={basePrice}
          />

          <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
            {/* LEFT: Giant Player Spotlight Card */}
            <div className="lg:col-span-5 flex flex-col items-center text-center">
              <div className="relative mb-6">
                <div className="w-52 h-56 sm:w-64 sm:h-72 rounded-3xl overflow-hidden border-4 border-amber-400 shadow-[0_22px_55px_rgba(0,0,0,0.65)] bg-blue-950 flex items-center justify-center">
                  {currentPlayer.photo_url ? (
                    <img
                      src={currentPlayer.photo_url}
                      alt={currentPlayer.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-8xl font-extrabold text-amber-300">
                      {String(currentPlayer.full_name || 'P').charAt(0)}
                    </span>
                  )}
                </div>
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xl tracking-wide shadow-xl whitespace-nowrap">
                  {currentPlayer.reg_code}
                </div>
              </div>

              <span className="px-4 py-1.5 rounded-full bg-blue-600/85 border border-blue-400/60 text-white text-sm sm:text-base font-extrabold mb-2">
                {getPositionLabel(currentPlayer.position, lang)}
              </span>

              <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-white leading-tight break-words max-w-full">
                {currentPlayer.full_name}
              </h2>

              <p className="text-base sm:text-lg font-bold text-blue-200 mt-1">
                {currentPlayer.village} • {tr(`ವಯಸ್ಸು: ${currentPlayer.age}`, `Age: ${currentPlayer.age}`)}
              </p>

              {currentResult && !stampState && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <div
                    className={`px-4 py-1.5 rounded-full text-xs font-extrabold border ${
                      currentResult.status === 'sold'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                    }`}
                  >
                    {currentResult.status === 'sold'
                      ? tr(`ಈಗಾಗಲೇ ಮಾರಾಟವಾಗಿದೆ: ₹${currentResult.amount}`, `Already SOLD for ₹${currentResult.amount}`)
                      : tr('ಹರಾಜಾಗಲಿಲ್ಲ (₹100/- ಮರುಪಾವತಿ)', 'Previously UNSOLD (₹100 refund)')}
                  </div>
                  {currentResult.status === 'sold' && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadSoldPosterPNG({
                          player: currentPlayer,
                          team: teams.find((t) => t.id === currentResult.teamId),
                          amount: currentResult.amount,
                          tournament: TOURNAMENT,
                          lang,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer hover:brightness-110"
                    >
                      <Download className="w-3 h-3" />
                      <span>{tr('SOLD ಪೋಸ್ಟರ್', 'SOLD Graphic')}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT: Live Bidding Console */}
            <div className="lg:col-span-7 space-y-5">
              {/* Current Bid Display */}
              <div className="rounded-3xl bg-[#040d28]/90 border-2 border-amber-400/45 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-left">
                  <div className="text-xs font-bold text-amber-200 uppercase tracking-wider mb-1">
                    {leadingTeam
                      ? tr('ಪ್ರಸ್ತುತ ಅತ್ಯಧಿಕ ಬಿಡ್', 'CURRENT HIGHEST BID')
                      : tr('ಆರಂಭಿಕ / ಮೂಲ ಬೆಲೆ', 'BASE STARTING BID')}
                  </div>
                  <div
                    key={pulseKey}
                    className="font-display text-5xl sm:text-7xl font-black text-amber-300 leading-none animate-bid-pulse tabular-nums"
                  >
                    ₹{currentBid.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="text-center sm:text-right">
                  <div className="text-xs font-bold text-slate-400 mb-1.5">
                    {tr('ಮುನ್ನಡೆಯಲ್ಲಿರುವ ತಂಡ', 'LEADING TEAM')}
                  </div>
                  {leadingTeam ? (
                    <div
                      className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl border-2 font-extrabold text-lg sm:text-xl text-white shadow-lg"
                      style={{
                        borderColor: leadingTeam.color,
                        backgroundColor: `${leadingTeam.color}28`,
                      }}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0"
                        style={{ backgroundColor: leadingTeam.color }}
                      />
                      <span>{leadingTeam.name}</span>
                    </div>
                  ) : (
                    <div className="px-4 py-2 rounded-2xl bg-white/6 border border-white/15 text-sm font-bold text-slate-300">
                      {tr('ಇನ್ನೂ ಬಿಡ್ ಬಂದಿಲ್ಲ', 'Waiting for first bid')}
                    </div>
                  )}
                </div>
              </div>

              {/* Live Bid Momentum & Escalation Multiplier Bar */}
              <BidMomentumBar
                bidHistory={bidHistory}
                teams={teams}
                basePrice={basePrice}
                currentBid={currentBid}
              />

              {/* #3 Live Crowd Price Prediction Poll Totals (Read-only on Operator stage) */}
              <CrowdPollWidget
                playerId={currentPlayer?.id}
                votesByBucket={pollVotes[currentPlayer?.id] || {}}
                soldAmount={
                  stampState?.type === 'sold'
                    ? stampState.amount
                    : currentResult?.status === 'sold'
                    ? currentResult.amount
                    : null
                }
                canVote={false}
              />

              {/* Manual Increment Buttons + Exact Bid Amount Text Field */}
              <div className="space-y-2.5 no-print">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-400 mr-1">
                    {targetTeam
                      ? tr(`${targetTeam.name} ಗೆ ಮೊತ್ತ:`, `Bid for ${targetTeam.name}:`)
                      : tr('ಮೊತ್ತ ಹೆಚ್ಚಿಸಿ:', 'Increase Bid:')}
                  </span>
                  {[500, 1000, 2000, 5000].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      disabled={!targetTeamId}
                      onClick={() => handleAddIncrement(inc)}
                      className="px-3.5 py-2 rounded-xl bg-amber-400/18 hover:bg-amber-400/35 border border-amber-400/45 text-amber-200 font-extrabold text-sm cursor-pointer disabled:opacity-35"
                    >
                      +₹{inc.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleExactBidSubmit} className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={basePrice}
                    step={50}
                    value={exactBidInput}
                    onChange={(e) => {
                      setExactBidInput(e.target.value)
                      if (bidWarning) setBidWarning('')
                    }}
                    placeholder={tr(
                      'ನಿಖರ ಬಿಡ್ ಮೊತ್ತ ಟೈಪ್ ಮಾಡಿ (ಉದಾ: 5000)',
                      'Enter exact bid amount (e.g. 5000)'
                    )}
                    className="flex-1 min-w-[200px] px-4 py-2.5 rounded-xl bg-[#040e29] border border-amber-400/35 focus:border-amber-400 text-sm font-bold text-white outline-none placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={!targetTeamId || !exactBidInput}
                    className="btn-gold px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-35"
                  >
                    {tr('ಮೊತ್ತ ನಿಗದಿಪಡಿಸಿ', 'Set Bid Amount')}
                  </button>
                </form>

                {bidWarning && (
                  <p className="text-xs text-rose-300 font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{bidWarning}</span>
                  </p>
                )}
              </div>

              {/* Recent bid mini history */}
              {bidHistory.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
                  <span className="text-[11px] font-bold text-slate-400 shrink-0">
                    {tr('ಇತ್ತೀಚಿನ ಬಿಡ್:', 'Bid log:')}
                  </span>
                  {bidHistory
                    .slice(-5)
                    .reverse()
                    .map((b, i) => {
                      const t = teams.find((tm) => tm.id === b.teamId)
                      return (
                        <span
                          key={`${b.amount}-${i}`}
                          className="px-2.5 py-1 rounded-lg bg-white/6 border border-white/12 text-[11px] font-bold text-slate-200 whitespace-nowrap flex items-center gap-1.5"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: t?.color || '#facc15' }}
                          />
                          {t?.name}: ₹{b.amount}
                        </span>
                      )
                    })}
                </div>
              )}

              {/* Big Dramatic IPL Action Bar: UNDO | 1-2-3 HAMMER CALL | UNSOLD | SOLD */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 no-print">
                <button
                  type="button"
                  disabled={bidHistory.length === 0 || Boolean(stampState)}
                  onClick={onUndoBid}
                  className="py-3.5 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/20 font-extrabold text-xs sm:text-sm text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-35"
                >
                  <Undo2 className="w-4 h-4" />
                  <span>{tr('ಹಿಂದೆ (Z)', 'Undo')}</span>
                </button>

                <button
                  type="button"
                  disabled={!leadingTeamId || Boolean(stampState)}
                  onClick={hammerCallStep ? onCancelHammerCalls : onStartHammerCalls}
                  className={`py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-35 ${
                    hammerCallStep
                      ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 animate-pulse'
                      : 'btn-gold'
                  }`}
                >
                  <Gavel className="w-4 h-4" />
                  <span>
                    {hammerCallStep
                      ? tr('ನಿಲ್ಲಿಸಿ', 'Stop')
                      : tr('1-2-3 ಕರೆ (G)', '1-2-3 Call')}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(stampState)}
                  onClick={onUnsold}
                  className="py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 border border-rose-400/50 font-extrabold text-xs sm:text-sm text-white flex items-center justify-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-40"
                >
                  <Ban className="w-4 h-4" />
                  <span>{tr('ಹರಾಜಾಗಲಿಲ್ಲ', 'UNSOLD')}</span>
                </button>

                <button
                  type="button"
                  disabled={!leadingTeamId || Boolean(stampState)}
                  onClick={onSell}
                  className="py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 font-black text-sm sm:text-base text-slate-950 flex items-center justify-center gap-1.5 shadow-[0_12px_32px_rgba(16,185,129,0.45)] cursor-pointer disabled:opacity-35"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{tr('ಮಾರಾಟ!', 'SOLD!')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 1-Click Team Bid Pads Dock */}
          <div className="relative z-10 mt-6 pt-5 border-t border-white/12 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                <Gavel className="w-4 h-4" />
                <span>
                  {tr(
                    'ಮೊದಲು ತಂಡವನ್ನು ಆಯ್ಕೆಮಾಡಿ (ಮೊತ್ತ ತಾನಾಗಿಯೇ ಹೆಚ್ಚಾಗುವುದಿಲ್ಲ — ಮೇಲಿನ ಬಟನ್/ಬಾಕ್ಸ್ ಬಳಸಿ):',
                    'Click a team to select it (amount will NOT auto-increase — use buttons or box above):'
                  )}
                </span>
              </div>
              <span className="hidden lg:inline text-[11px] text-slate-400 font-semibold">
                {tr(
                  'A = ಅನೌನ್ಸ್ • G = 1-2-3 ಕರೆ • Enter = ಮಾರಾಟ • U = ಹರಾಜಾಗಲಿಲ್ಲ • Z = ಹಿಂದೆ',
                  'A = Announce • G = 1-2-3 Call • Enter = SOLD • U = Unsold • Z = Undo'
                )}
              </span>
            </div>

            {teams.length === 0 ? (
              <div className="rounded-2xl bg-rose-500/15 border border-rose-400/35 p-4 text-center text-sm text-rose-200 flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{tr('ಮೊದಲು "ತಂಡಗಳು" ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತಂಡಗಳನ್ನು ಸೇರಿಸಿ.', 'Add teams in the Teams tab first.')}</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {teams.map((team) => {
                  const st = teamStats[team.id] || {
                    remainingPurse: team.purse,
                    boughtCount: 0,
                    spotsLeft: team.maxPlayers,
                    maxSafeBid: team.purse,
                  }
                  const isLeading = leadingTeamId === team.id
                  const isSelected = selectedTeamId === team.id && !isLeading
                  const isFull = st.spotsLeft <= 0

                  return (
                    <button
                      key={team.id}
                      type="button"
                      disabled={isFull || Boolean(stampState)}
                      onClick={() => handleTeamSelect(team)}
                      className={`text-left p-3 rounded-2xl border-2 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        isLeading || isSelected ? 'scale-[1.03] shadow-xl' : 'hover:-translate-y-0.5'
                      }`}
                      style={{
                        borderColor: isLeading
                          ? team.color
                          : isSelected
                          ? '#facc15'
                          : 'rgba(255,255,255,0.14)',
                        backgroundColor: isLeading
                          ? `${team.color}2e`
                          : isSelected
                          ? 'rgba(250, 204, 21, 0.14)'
                          : 'rgba(4,14,41,0.88)',
                      }}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: team.color }}
                        />
                        <span className="font-extrabold text-xs sm:text-sm text-white truncate">
                          {team.name}
                        </span>
                      </div>

                      <div className="font-display text-lg font-extrabold text-amber-300 leading-tight">
                        ₹{st.remainingPurse.toLocaleString('en-IN')}
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-300 mt-1">
                        <span>
                          {st.boughtCount}/{team.maxPlayers}
                        </span>
                        <span
                          className={
                            isLeading
                              ? 'text-emerald-300 font-extrabold'
                              : isSelected
                              ? 'text-amber-300 font-extrabold'
                              : ''
                          }
                        >
                          {isFull
                            ? tr('ಪೂರ್ಣ', 'FULL')
                            : isLeading
                            ? tr('ಮುನ್ನಡೆ ✓', 'LEADING ✓')
                            : isSelected
                            ? tr('ಮೊತ್ತ ಒತ್ತಿ →', 'SET AMOUNT →')
                            : tr('ಆಯ್ಕೆಮಾಡಿ', 'Select')}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Pending Strip */}
      {pendingPlayers.length > 0 && (
        <div className="glass-panel rounded-2xl p-3.5 no-print">
          <div className="text-[11px] font-bold text-slate-400 mb-2">
            {tr('ಮುಂದಿನ ಆಟಗಾರರು (ಕ್ಲಿಕ್ ಮಾಡಿ ವೇದಿಕೆಗೆ ತನ್ನಿ):', 'Up Next (click to put on stage):')}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {pendingPlayers.slice(0, 14).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPlayer(p.id)}
                className={`shrink-0 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                  p.id === currentPlayerId
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-[#040e29] border-white/12 hover:border-amber-400/45 text-white'
                }`}
              >
                <div className="text-[10px] font-black text-amber-300">{p.reg_code}</div>
                <div className="text-xs font-bold truncate max-w-[120px]">{p.full_name}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
