import { useEffect, useMemo, useRef, useState } from 'react'
import { Gavel, Users, Trophy, Lock, Languages, Volume2, VolumeX, Radio, Wifi, Eye, Flame, Hand, Film } from 'lucide-react'
import { TOURNAMENT, getPositionLabel } from '../config'
import { useLang } from '../context/LanguageContext'
import { buildAnnouncementText, speakAuctionLine, stopSpeaking } from '../lib/voice'
import { playBidSound, playSoldSound, playUnsoldSound, playGavelTap, playPowerBidBoom, playRecordSiren, triggerHaptic } from '../lib/sound'
import ConfettiBurst from './ConfettiBurst'
import LiveTicker from './LiveTicker'
import { ReactionBar } from './FloatingReactions'
import { BidMomentumBar, PlayerWalkoutSplash, VerdictOverlay, PowerBidShockwave, RecordBidBanner, BiddingWarFaceOff } from './BroadcastEffects'
import OwnerPaddleModal from './OwnerPaddleModal'
import CrowdPollWidget from './CrowdPollWidget'
import SpinWheelModal from './SpinWheelModal'
import HighlightReelModal from './HighlightReelModal'

const VOTER_ID_KEY = 'khecharahuta_viewer_id_v1'
const MY_VOTES_KEY = 'khecharahuta_viewer_poll_votes_v1'

function getOrCreateVoterId() {
  try {
    let id = localStorage.getItem(VOTER_ID_KEY)
    if (!id) {
      id = `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      localStorage.setItem(VOTER_ID_KEY, id)
    }
    return id
  } catch {
    return `v-${Date.now()}`
  }
}

function loadMyPollVotes() {
  try {
    const raw = localStorage.getItem(MY_VOTES_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export default function ViewerBroadcast({
  liveState,
  updatedAt,
  viewerCount = 0,
  onOpenOperatorLogin,
  onSendReaction,
  onSendPaddleBid,
  pollVotes = {},
  onSendPollVote,
  onViewerAudioChange,
  spinOpen = false,
  spinCommand = null,
  onCloseSpin,
  loading,
}) {
  const { lang, setLang, tr } = useLang()
  const [tab, setTab] = useState('live') // 'live' | 'teams' | 'results'
  const [audioOn, setAudioOn] = useState(false) // viewers tap once to enable sound cleanly
  const [confettiKey, setConfettiKey] = useState(0)
  const [pulseKey, setPulseKey] = useState(0)
  const [powerBidEvent, setPowerBidEvent] = useState(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [paddleOpen, setPaddleOpen] = useState(false)
  const [reelOpen, setReelOpen] = useState(false)
  const [myPollVotes, setMyPollVotes] = useState(() => loadMyPollVotes())
  const voterIdRef = useRef('')
  const lastEventIdRef = useRef('')
  const lastPowerKeyRef = useRef('')
  const lastRecordPlayerRef = useRef('')

  useEffect(() => {
    onViewerAudioChange?.(audioOn)
  }, [audioOn, onViewerAudioChange])

  useEffect(() => {
    voterIdRef.current = getOrCreateVoterId()
  }, [])

  const handleCastPollVote = (bucketId) => {
    if (!currentPlayerId || myPollVotes[currentPlayerId]) return
    const next = { ...myPollVotes, [currentPlayerId]: bucketId }
    setMyPollVotes(next)
    try {
      localStorage.setItem(MY_VOTES_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
    onSendPollVote?.(currentPlayerId, bucketId, voterIdRef.current || getOrCreateVoterId())
  }

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const auctionTargetMs = new Date(TOURNAMENT.auctionDateISO || '2027-01-11T17:00:00+05:30').getTime()
  const countdownDiff = Math.max(0, auctionTargetMs - nowMs)
  const cdDays = Math.floor(countdownDiff / (1000 * 60 * 60 * 24))
  const cdHours = Math.floor((countdownDiff / (1000 * 60 * 60)) % 24)
  const cdMinutes = Math.floor((countdownDiff / (1000 * 60)) % 60)
  const cdSeconds = Math.floor((countdownDiff / 1000) % 60)
  const pad2 = (n) => String(n).padStart(2, '0')

  const players = liveState?.players || []
  const teams = liveState?.teams || []
  const results = liveState?.results || {}
  const basePrice = liveState?.basePrice || 1000
  const currentPlayerId = liveState?.currentPlayerId || null
  const currentBid = liveState?.currentBid ?? basePrice
  const leadingTeamId = liveState?.leadingTeamId || null
  const bidHistory = liveState?.bidHistory || []
  const stampState = liveState?.stampState || null
  const hammerCallStep = liveState?.hammerCallStep || null
  const lastEvent = liveState?.lastEvent || null

  const currentPlayer = players.find((p) => p.id === currentPlayerId) || null
  const isTimerBroadcast = !liveState || liveState?.broadcastMode === 'timer' || !currentPlayer
  const showTickerDeals = Boolean(!isTimerBroadcast && liveState?.showDealNews !== false)
  const leadingTeam = teams.find((t) => t.id === leadingTeamId) || null
  const teamMap = useMemo(() => Object.fromEntries(teams.map((t) => [t.id, t])), [teams])
  const uniqueBiddingTeams = Array.from(new Set(bidHistory.map((b) => b.teamId)))
    .map((id) => teamMap[id])
    .filter(Boolean)
  const isBiddingWar = uniqueBiddingTeams.length >= 2 && bidHistory.length >= 3

  const teamStats = useMemo(() => {
    const map = {}
    for (const team of teams) {
      const bought = Object.values(results).filter((r) => r.status === 'sold' && r.teamId === team.id)
      const spent = bought.reduce((sum, r) => sum + Number(r.amount || 0), 0)
      map[team.id] = {
        boughtCount: bought.length,
        spent,
        remainingPurse: Math.max(0, Number(team.purse) - spent),
      }
    }
    return map
  }, [teams, results])

  const soldEntries = useMemo(
    () =>
      players
        .filter((p) => results[p.id]?.status === 'sold')
        .map((p) => ({
          ...p,
          amount: results[p.id].amount,
          team: teamMap[results[p.id].teamId],
        }))
        .sort((a, b) => b.amount - a.amount),
    [players, results, teamMap]
  )

  const unsoldPlayers = useMemo(
    () => players.filter((p) => results[p.id]?.status === 'unsold'),
    [players, results]
  )

  const maxSoldAmount = useMemo(() => {
    let max = 0
    for (const r of Object.values(results || {})) {
      if (r?.status === 'sold' && Number(r.amount) > max) max = Number(r.amount)
    }
    return max
  }, [results])

  useEffect(() => {
    setPulseKey((k) => k + 1)
  }, [currentBid])

  // #1 Power Bid Shockwave on ALL Viewer phones!
  useEffect(() => {
    if (!currentPlayerId || bidHistory.length === 0) return
    const latest = bidHistory[bidHistory.length - 1]
    const prevAmt = bidHistory.length >= 2 ? Number(bidHistory[bidHistory.length - 2].amount) : Number(basePrice || 0)
    const jump = Number(latest?.amount || 0) - prevAmt
    const eventKey = `${currentPlayerId}:${bidHistory.length}:${latest?.amount}`
    if (jump >= 2000 && eventKey !== lastPowerKeyRef.current) {
      lastPowerKeyRef.current = eventKey
      const team = teamMap[latest.teamId]
      setPowerBidEvent({ id: eventKey, jump, teamName: team?.name || 'Team' })
      setShakeKey((k) => k + 1)
      if (audioOn) playPowerBidBoom(true)
      triggerHaptic([110, 40, 160])
      const tid = setTimeout(() => {
        setPowerBidEvent((cur) => (cur?.id === eventKey ? null : cur))
      }, 2400)
      return () => clearTimeout(tid)
    }
  }, [bidHistory, currentPlayerId, basePrice, teamMap, audioOn])

  // #3 New Auction Record Siren on ALL Viewer phones!
  useEffect(() => {
    if (!currentPlayerId || !leadingTeamId || maxSoldAmount <= 0) return
    if (Number(currentBid) > maxSoldAmount && lastRecordPlayerRef.current !== currentPlayerId) {
      lastRecordPlayerRef.current = currentPlayerId
      if (audioOn) playRecordSiren(true)
      triggerHaptic([130, 50, 130, 50, 200])
    }
  }, [currentBid, maxSoldAmount, currentPlayerId, leadingTeamId, audioOn])

  // Trigger confetti, haptics & optional audio on viewer phones whenever a new live event arrives!
  useEffect(() => {
    if (!lastEvent?.id || lastEvent.id === lastEventIdRef.current) return
    lastEventIdRef.current = lastEvent.id

    if (lastEvent.type === 'sold') {
      setConfettiKey(Date.now())
      triggerHaptic([140, 60, 140, 60, 260])
      if (audioOn) playSoldSound(true)
    } else if (lastEvent.type === 'unsold') {
      if (audioOn) playUnsoldSound(true)
    } else if (lastEvent.type === 'bid') {
      triggerHaptic([45])
      if (audioOn) playBidSound(true)
    } else if (lastEvent.type === 'call') {
      const step = lastEvent.payload?.step || 1
      triggerHaptic(step === 1 ? [80] : step === 2 ? [90, 60, 90] : [120, 60, 120, 60, 180])
      if (audioOn) playGavelTap(true, step)
    }

    if (audioOn && lastEvent.type && lastEvent.payload) {
      const text = buildAnnouncementText(lastEvent.type, lastEvent.payload, 'en')
      if (text) {
        speakAuctionLine({
          text,
          lang: 'en',
          enabled: true,
          rate: lastEvent.type === 'call' ? 0.82 : 1.0,
          interrupt: true,
        })
      }
    }
  }, [lastEvent, audioOn])

  const callLabel =
    hammerCallStep === 1
      ? tr('ಒಂದು… (Going Once)', 'GOING ONCE! (1)')
      : hammerCallStep === 2
      ? tr('ಎರಡು… (Going Twice)', 'GOING TWICE! (2)')
      : hammerCallStep === 3
      ? tr('ಮೂರು… ಕೊನೆಯ ಕರೆ!', 'FINAL CALL! (3)')
      : ''

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Sweeping Stadium Floodlight Beams */}
      <div className="stadium-beam-left" aria-hidden="true" />
      <div className="stadium-beam-right" aria-hidden="true" />
      <ConfettiBurst triggerKey={confettiKey} />
      <PowerBidShockwave powerBidEvent={powerBidEvent} />
      <PlayerWalkoutSplash player={currentPlayer} basePrice={basePrice} />

      {/* Public Live Broadcast Header */}
      <header className="sticky top-0 z-40 bg-[#040c24]/92 backdrop-blur-xl border-b border-amber-400/25">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 flex items-center justify-center shadow-lg shrink-0">
              <Gavel className="w-5 h-5 text-slate-950" />
            </div>
            <div className="leading-tight">
              <div className="font-display text-lg sm:text-xl font-extrabold text-gold-gradient flex flex-wrap items-center gap-2">
                <span>
                  {tr(TOURNAMENT.title, TOURNAMENT.titleEn)} {TOURNAMENT.year}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600/25 border border-rose-400/55 text-[10px] font-black text-rose-200 tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                  <span>{tr('ಲೈವ್', 'LIVE')}</span>
                </span>
              </div>
              <div className="text-[11px] text-blue-200/85 font-semibold flex items-center gap-2">
                <span>{tr(TOURNAMENT.organizer, TOURNAMENT.organizerEn)}</span>
                <span className="text-slate-400">•</span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <Wifi className="w-3 h-3" />
                  {tr('ವೀಕ್ಷಕ ಮೋಡ್', 'Live Viewer')}
                </span>
                {viewerCount > 0 && (
                  <>
                    <span className="text-slate-400">•</span>
                    <span className="inline-flex items-center gap-1 text-amber-300 font-extrabold">
                      <Eye className="w-3 h-3" />
                      {viewerCount} {tr('ವೀಕ್ಷಕರು', 'watching')}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-white/8 border border-amber-400/30">
              <Languages className="hidden sm:block w-3.5 h-3.5 text-amber-300 ml-1.5 mr-1" />
              <button
                type="button"
                onClick={() => setLang('kn')}
                className={`px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  lang === 'kn' ? 'bg-amber-400 text-slate-950' : 'text-slate-200'
                }`}
              >
                ಕನ್ನಡ
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  lang === 'en' ? 'bg-amber-400 text-slate-950' : 'text-slate-200'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setAudioOn((prev) => {
                  if (prev) stopSpeaking()
                  return !prev
                })
              }}
              title={audioOn ? tr('ಧ್ವನಿ ಮ್ಯೂಟ್ ಮಾಡಿ', 'Mute Live Audio') : tr('ಧ್ವನಿ ಕೇಳಿಸಿ', 'Enable Live Audio')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                audioOn
                  ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                  : 'bg-white/8 border-white/15 text-slate-300'
              }`}
            >
              {audioOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline">{audioOn ? tr('ಧ್ವನಿ ಆನ್', 'Sound On') : tr('ಧ್ವನಿ ಆಫ್', 'Sound Off')}</span>
            </button>

            {!isTimerBroadcast && teams.length > 0 && (
              <button
                type="button"
                onClick={() => setPaddleOpen(true)}
                className="btn-gold inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black cursor-pointer shadow"
              >
                <Hand className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tr('ತಂಡದ ಪ್ಯಾಡಲ್', 'Team Paddle')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenOperatorLogin}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-amber-400/20 border border-amber-400/35 text-xs font-extrabold text-amber-200 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tr('ಸಂಘಟಕ ಲಾಗಿನ್', 'Operator Login')}</span>
            </button>
          </div>
        </div>

        {/* Read-only Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-2.5 flex gap-2 overflow-x-auto">
          {[
            { id: 'live', icon: Radio, kn: 'ಲೈವ್ ಬಿಡ್ಡಿಂಗ್', en: 'Live Stage' },
            { id: 'teams', icon: Users, kn: `ತಂಡಗಳು (${teams.length})`, en: `Teams (${teams.length})` },
            { id: 'results', icon: Trophy, kn: `ಫಲಿತಾಂಶ (${soldEntries.length})`, en: `Results (${soldEntries.length})` },
          ].map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'bg-white/6 hover:bg-white/12 text-slate-200 border border-white/10'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tr(item.kn, item.en)}</span>
              </button>
            )
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-6">
        {loading ? (
          <div className="glass-gold rounded-3xl p-14 text-center">
            <Radio className="w-12 h-12 text-amber-300 mx-auto mb-3 animate-pulse" />
            <div className="text-lg font-extrabold text-white">
              {tr('ಲೈವ್ ಬಿಡ್ಡಿಂಗ್‌ಗೆ ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ...', 'Connecting to Live Auction...')}
            </div>
          </div>
        ) : isTimerBroadcast ? (
          <div className="glass-gold rounded-3xl p-12 sm:p-16 text-center">
            <Gavel className="w-14 h-14 text-amber-300 mx-auto mb-4" />
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-gold-gradient mb-3">
              {tr('ಬಿಡ್ಡಿಂಗ್ ಶೀಘ್ರದಲ್ಲಿ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ!', 'Live Auction Starting Soon!')}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-lg mx-auto mb-7">
              {tr(
                `${TOURNAMENT.auctionDate} ರಂದು ಸಂಘಟಕರು ಲೈವ್ ಬಿಡ್ಡಿಂಗ್ ಆರಂಭಿಸಿದ ತಕ್ಷಣ ಇಲ್ಲಿ ತಾನಾಗಿಯೇ ಕಾಣಿಸುತ್ತದೆ!`,
                `Scheduled for ${TOURNAMENT.auctionDateEn}. As soon as the organizer starts the auction, live bids appear here automatically!`
              )}
            </p>

            {/* Live Countdown Timer to 11-01-2027 5:00 PM IST */}
            <div className="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-xl mx-auto mb-7">
              {[
                { val: pad2(cdDays), kn: 'ದಿನ', en: 'Days' },
                { val: pad2(cdHours), kn: 'ಗಂಟೆ', en: 'Hours' },
                { val: pad2(cdMinutes), kn: 'ನಿಮಿಷ', en: 'Minutes' },
                { val: pad2(cdSeconds), kn: 'ಸೆಕೆಂಡ್', en: 'Seconds' },
              ].map((item) => (
                <div
                  key={item.en}
                  className="rounded-2xl bg-[#040d28]/90 border border-amber-400/35 py-3.5 sm:py-5 px-2 shadow-lg"
                >
                  <div className="font-display text-3xl sm:text-5xl font-black text-amber-300 tabular-nums leading-none">
                    {item.val}
                  </div>
                  <div className="mt-1.5 text-[11px] sm:text-xs font-bold text-slate-300">
                    {tr(item.kn, item.en)}
                  </div>
                </div>
              ))}
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-950/70 border border-blue-400/30 text-xs font-bold text-blue-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>
                {countdownDiff === 0
                  ? tr('ಸಂಘಟಕರು ಪ್ರಾರಂಭಿಸುತ್ತಿದ್ದಾರೆ — ಕಾಯಿರಿ...', 'Starting any moment now...')
                  : tr('ಲೈವ್ ಅಪ್‌ಡೇಟ್‌ಗಾಗಿ ಕಾಯುತ್ತಿದೆ...', 'Waiting for live broadcast...')}
              </span>
            </div>
          </div>
        ) : tab === 'live' ? (
          <div className="space-y-5">
            {/* Main Live Spotlight Card (Read-Only!) */}
            <div
              key={shakeKey > 0 ? `viewer-shake-${shakeKey}` : 'viewer-steady'}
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

              {/* #2 LIVE BIDDING WAR DUEL FACE-OFF */}
              {isBiddingWar && !hammerCallStep && !stampState && (
                <BiddingWarFaceOff
                  bidHistory={bidHistory}
                  teams={teams}
                  teamStats={teamStats}
                />
              )}

              {/* Live 1-2-3 Hammer Call Banner */}
              {hammerCallStep && !stampState && (
                <div
                  className={`relative z-20 mb-5 rounded-2xl border-2 px-5 py-3 flex items-center justify-center gap-3 animate-pop ${
                    hammerCallStep === 3
                      ? 'bg-rose-600/35 border-rose-400 text-rose-100'
                      : hammerCallStep === 2
                      ? 'bg-orange-500/30 border-orange-400 text-orange-100'
                      : 'bg-amber-400/25 border-amber-400 text-amber-100'
                  }`}
                >
                  <Gavel
                    key={hammerCallStep}
                    className="w-9 h-9 text-amber-300 animate-gavel-slam shrink-0"
                  />
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-display text-xl font-black border-2 ${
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
                  <span className="font-display text-xl sm:text-3xl font-black tracking-wide">
                    {callLabel}
                  </span>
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
                {/* Player Spotlight */}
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
                </div>

                {/* Live Bid Status (Read-Only) */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="rounded-3xl bg-[#040d28]/90 border-2 border-amber-400/45 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-center sm:text-left">
                      <div className="text-xs font-bold text-amber-200 uppercase tracking-wider mb-1">
                        {leadingTeam
                          ? tr('ಪ್ರಸ್ತುತ ಅತ್ಯಧಿಕ ಬಿಡ್', 'CURRENT HIGHEST BID')
                          : tr('ಆರಂಭಿಕ / ಮೂಲ ಬೆಲೆ', 'BASE STARTING BID')}
                      </div>
                      <div
                        key={pulseKey}
                        className="font-display text-6xl sm:text-8xl font-black text-amber-300 leading-none animate-bid-pulse tabular-nums"
                      >
                        ₹{Number(currentBid).toLocaleString('en-IN')}
                      </div>
                    </div>

                    <div className="text-center sm:text-right">
                      <div className="text-xs font-bold text-slate-400 mb-1.5">
                        {tr('ಮುನ್ನಡೆಯಲ್ಲಿರುವ ತಂಡ', 'LEADING TEAM')}
                      </div>
                      {leadingTeam ? (
                        <div
                          className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl border-2 font-extrabold text-xl sm:text-2xl text-white shadow-lg"
                          style={{
                            borderColor: leadingTeam.color,
                            backgroundColor: `${leadingTeam.color}2e`,
                          }}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0"
                            style={{ backgroundColor: leadingTeam.color }}
                          />
                          <span>{leadingTeam.name}</span>
                        </div>
                      ) : (
                        <div className="px-4 py-2.5 rounded-2xl bg-white/6 border border-white/15 text-sm font-bold text-slate-300">
                          {tr('ಮೊದಲ ಬಿಡ್‌ಗಾಗಿ ಕಾಯುತ್ತಿದೆ', 'Waiting for first bid')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Live Bid Momentum & Escalation Bar */}
                  <BidMomentumBar
                    bidHistory={bidHistory}
                    teams={teams}
                    basePrice={basePrice}
                    currentBid={currentBid}
                  />

                  {/* #3 Live Crowd Price Prediction Game */}
                  <CrowdPollWidget
                    playerId={currentPlayer?.id}
                    votesByBucket={pollVotes[currentPlayer?.id] || {}}
                    myVote={myPollVotes[currentPlayer?.id] || ''}
                    soldAmount={
                      stampState?.type === 'sold'
                        ? stampState.amount
                        : results[currentPlayer?.id]?.status === 'sold'
                        ? results[currentPlayer?.id]?.amount
                        : null
                    }
                    canVote={true}
                    onVote={handleCastPollVote}
                  />

                  {/* Live Bid History */}
                  {bidHistory.length > 0 && (
                    <div className="rounded-2xl bg-[#040d28]/70 border border-white/10 p-4">
                      <div className="text-xs font-bold text-slate-400 mb-2">
                        {tr('ಇತ್ತೀಚಿನ ಬಿಡ್ ಚಟುವಟಿಕೆ', 'Live Bid Feed')}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {bidHistory
                          .slice(-8)
                          .reverse()
                          .map((b, i) => {
                            const t = teamMap[b.teamId]
                            return (
                              <span
                                key={`${b.amount}-${i}`}
                                className="px-3 py-1.5 rounded-xl bg-white/6 border border-white/12 text-xs font-bold text-white inline-flex items-center gap-2"
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: t?.color || '#facc15' }}
                                />
                                <span>{t?.name || 'Team'}</span>
                                <span className="text-amber-300 font-extrabold">
                                  ₹{Number(b.amount).toLocaleString('en-IN')}
                                </span>
                              </span>
                            )
                          })}
                      </div>
                    </div>
                  )}

                  {/* Read-Only Team Purse Ticker */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {teams.map((t) => {
                      const st = teamStats[t.id] || { remainingPurse: t.purse, boughtCount: 0 }
                      const isLead = leadingTeamId === t.id
                      return (
                        <div
                          key={t.id}
                          className="rounded-2xl p-3 border-2 transition-all"
                          style={{
                            borderColor: isLead ? t.color : 'rgba(255,255,255,0.12)',
                            backgroundColor: isLead ? `${t.color}28` : 'rgba(4,14,41,0.82)',
                          }}
                        >
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                            <span className="text-xs font-extrabold text-white truncate">{t.name}</span>
                          </div>
                          <div className="font-display text-lg font-extrabold text-amber-300">
                            ₹{st.remainingPurse.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] font-bold text-slate-400">
                            {st.boughtCount}/{t.maxPlayers} {tr('ಆಟಗಾರರು', 'players')}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : tab === 'teams' ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {teams.map((team) => {
              const st = teamStats[team.id] || { remainingPurse: team.purse, spent: 0, boughtCount: 0 }
              const squad = players.filter(
                (p) => results[p.id]?.status === 'sold' && results[p.id]?.teamId === team.id
              )
              return (
                <div key={team.id} className="glass-panel rounded-3xl p-5 border-t-4" style={{ borderTopColor: team.color }}>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-white">{team.name}</h3>
                      <p className="text-xs text-slate-400">
                        {st.boughtCount}/{team.maxPlayers} • {tr(`ಉಳಿದ: ₹${st.remainingPurse.toLocaleString('en-IN')}`, `Left: ₹${st.remainingPurse.toLocaleString('en-IN')}`)}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-amber-300">
                      ₹{st.spent.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {squad.length === 0 ? (
                      <div className="text-xs text-slate-500 italic py-3 text-center">
                        {tr('ಇನ್ನೂ ಆಟಗಾರರನ್ನು ಖರೀದಿಸಿಲ್ಲ', 'No players bought yet')}
                      </div>
                    ) : (
                      squad.map((p) => (
                        <div key={p.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 text-xs">
                          <span className="font-bold text-white truncate">
                            {p.reg_code} • {p.full_name}
                          </span>
                          <span className="font-extrabold text-emerald-300 ml-2 shrink-0">
                            ₹{Number(results[p.id].amount).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: tr('ಮಾರಾಟ', 'Sold'), val: soldEntries.length, cls: 'text-emerald-300' },
                { label: tr('ಹರಾಜಾಗಲಿಲ್ಲ', 'Unsold'), val: unsoldPlayers.length, cls: 'text-rose-300' },
                { label: tr('ಬಾಕಿ', 'Remaining'), val: Math.max(0, players.length - soldEntries.length - unsoldPlayers.length), cls: 'text-blue-300' },
                { label: tr('ಒಟ್ಟು ಬಿಡ್', 'Total Spend'), val: `₹${soldEntries.reduce((s, e) => s + Number(e.amount || 0), 0).toLocaleString('en-IN')}`, cls: 'text-amber-300' },
              ].map((s) => (
                <div key={s.label} className="glass-panel rounded-2xl p-4 text-center">
                  <div className={`font-display text-3xl font-extrabold ${s.cls}`}>{s.val}</div>
                  <div className="text-xs text-slate-400 font-semibold mt-1">{s.label}</div>
                </div>
              ))}
            </div>

            {soldEntries.length > 0 && (
              <div className="glass-gold rounded-3xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="font-display text-xl font-extrabold text-amber-300">
                    {tr('ಮಾರಾಟವಾದ ಆಟಗಾರರು (ಅತಿ ಹೆಚ್ಚು ಬಿಡ್ ಪ್ರಕಾರ)', 'Sold Players (Highest Bids First)')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setReelOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-500 hover:brightness-110 text-xs font-black text-white cursor-pointer shadow"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>{tr('ಹೈಲೈಟ್ ರೀಲ್', 'Watch Reel')}</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {soldEntries.map((e, i) => (
                    <div key={e.id} className="rounded-xl bg-[#040e29] border border-white/10 px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-black text-amber-400 w-6 shrink-0">#{i + 1}</span>
                        <span className="font-extrabold text-white truncate">{e.full_name}</span>
                        <span className="text-[11px] text-slate-400 hidden sm:inline">
                          ({getPositionLabel(e.position, lang)})
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-bold text-blue-200">{e.team?.name || '-'}</span>
                        <span className="font-display text-lg font-extrabold text-emerald-300">
                          ₹{Number(e.amount).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-white/10 pt-4 pb-16 text-center text-[11px] text-slate-500">
        {onSendReaction && (
          <div className="mb-3 flex flex-col items-center gap-1.5">
            <span className="text-[11px] font-bold text-amber-200/85">
              {tr('ಲೈವ್ ಪ್ರತಿಕ್ರಿಯೆ ಕಳುಹಿಸಿ!', 'Tap to cheer live!')}
            </span>
            <ReactionBar onReact={onSendReaction} />
          </div>
        )}
        {tr(
          `${TOURNAMENT.organizer} • ಲೈವ್ ಬಿಡ್ಡಿಂಗ್ ವೀಕ್ಷಕ ಪುಟ`,
          `${TOURNAMENT.organizerEn} • Live Auction Spectator View`
        )}
        {updatedAt ? ` • ${new Date(updatedAt).toLocaleTimeString()}` : ''}
      </footer>

      <LiveTicker
        players={players}
        teams={teams}
        results={results}
        showDealNews={showTickerDeals}
      />

      <OwnerPaddleModal
        open={paddleOpen}
        onClose={() => setPaddleOpen(false)}
        teams={teams}
        teamStats={teamStats}
        currentPlayer={isTimerBroadcast ? null : currentPlayer}
        currentBid={currentBid}
        basePrice={basePrice}
        leadingTeamId={leadingTeamId}
        bidHistory={bidHistory}
        onSendPaddleBid={onSendPaddleBid}
      />

      <SpinWheelModal
        open={spinOpen && !isTimerBroadcast}
        onClose={onCloseSpin}
        allPlayers={players}
        pendingPlayers={players.filter((p) => !results[p.id])}
        isOperator={false}
        soundOn={audioOn}
        spinCommand={spinCommand}
      />

      <HighlightReelModal
        open={reelOpen}
        onClose={() => setReelOpen(false)}
        players={players}
        teams={teams}
        results={results}
        teamStats={teamStats}
      />
    </div>
  )
}
