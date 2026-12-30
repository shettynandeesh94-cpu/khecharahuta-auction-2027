import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Gavel, Users, ListChecks, Trophy, Database, Volume2, VolumeX, Languages, Mic, LogOut, Radio, Eye, Clock, Trash2, Hand, CheckCircle2, X } from 'lucide-react'
import { DEFAULT_TEAMS, SAMPLE_PLAYERS, TOURNAMENT } from './config'
import { useLang } from './context/LanguageContext'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { playBidSound, playSoldSound, playUnsoldSound, playGavelTap, playReactionPop, playPaddleAlert, playDjSfx, triggerHaptic } from './lib/sound'
import { buildAnnouncementText, speakAuctionLineAsync, stopSpeaking } from './lib/voice'
import { getDefaultPin, hashTeamPin } from './lib/pinHash'
import {
  fetchLiveState,
  publishLiveState,
  clearLiveBroadcastToTimer,
  sanitizePlayerForPublic,
  subscribeToLiveState,
  subscribeToViewerCount,
  createReactionBus,
  createInteractiveBus,
} from './lib/liveSync'
import LiveStage from './components/LiveStage'
import TeamsView from './components/TeamsView'
import QueueView from './components/QueueView'
import ResultsView from './components/ResultsView'
import SyncModal from './components/SyncModal'
import VoiceSettingsModal from './components/VoiceSettingsModal'
import ConfettiBurst from './components/ConfettiBurst'
import AuctionLoginGate from './components/AuctionLoginGate'
import ViewerBroadcast from './components/ViewerBroadcast'
import LiveTicker from './components/LiveTicker'
import SpinWheelModal from './components/SpinWheelModal'
import { FloatingReactionsOverlay } from './components/FloatingReactions'
import { PlayerWalkoutSplash } from './components/BroadcastEffects'

const STATE_KEY = 'khecharahuta_auction_arena_state_v2'
const VOICE_KEY = 'khecharahuta_auction_voice_v1'

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function loadVoiceSettings() {
  try {
    const raw = localStorage.getItem(VOICE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return { enabled: true, voiceLang: 'en', voiceURI: '', rate: 1.0 }
}

export default function App() {
  const { lang, setLang, tr } = useLang()
  const saved = useMemo(() => loadSavedState(), [])

  // Auth / mode state: EVERYONE sees ViewerBroadcast by default; only Organizer logs in to operate!
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [authEmail, setAuthEmail] = useState('')
  const [showLoginModal, setShowLoginModal] = useState(false)

  // Public live broadcast state (received by viewers via Supabase Realtime!)
  const [viewerLiveState, setViewerLiveState] = useState(null)
  const [viewerUpdatedAt, setViewerUpdatedAt] = useState('')
  const [viewerLoading, setViewerLoading] = useState(true)

  // Operator broadcast controls:
  // Defaults to PRIVATE REHEARSAL MODE (broadcastLive = false -> viewers see the Countdown Timer & official info ticker!)
  const [broadcastLive, setBroadcastLive] = useState(() => saved?.broadcastLive === true)
  const [showTickerDeals, setShowTickerDeals] = useState(() => saved?.showTickerDeals === true)
  const [broadcastStatus, setBroadcastStatus] = useState('idle') // 'idle' | 'live' | 'timer' | 'error'
  const [viewerCount, setViewerCount] = useState(0)
  const [floatingReactions, setFloatingReactions] = useState([])
  const [lastEvent, setLastEvent] = useState(null)
  const reactionBusRef = useRef(null)
  const interactiveBusRef = useRef(null)

  // Interactive features (#1 Spin Wheel, #2 Owner Paddle, #3 Crowd Poll)
  const [wheelOpen, setWheelOpen] = useState(false)
  const [spinCommand, setSpinCommand] = useState(null)
  const [pendingPaddleBid, setPendingPaddleBid] = useState(null)
  const [pollVotes, setPollVotes] = useState({})
  const seenVoteIdsRef = useRef(new Set())
  const authEmailRef = useRef('')
  const soundOnRef = useRef(true)
  const viewerAudioOnRef = useRef(false)
  const seenSfxIdsRef = useRef(new Set())

  const [tab, setTab] = useState('stage')
  const [players, setPlayers] = useState(() => saved?.players || SAMPLE_PLAYERS)
  const [source, setSource] = useState(() => saved?.source || 'demo')
  const [teams, setTeams] = useState(() =>
    (saved?.teams || DEFAULT_TEAMS).map((t, idx) => ({
      ...t,
      pin: t.pin || getDefaultPin(t.id, idx),
    }))
  )
  const [results, setResults] = useState(() => saved?.results || {})
  const [basePrice, setBasePrice] = useState(() => saved?.basePrice || 1000)
  const [currentPlayerId, setCurrentPlayerId] = useState(
    () => saved?.currentPlayerId || SAMPLE_PLAYERS[0]?.id || null
  )
  const [currentBid, setCurrentBid] = useState(() => saved?.basePrice || 1000)
  const [leadingTeamId, setLeadingTeamId] = useState(null)
  const [selectedTeamId, setSelectedTeamId] = useState(null)
  const [bidHistory, setBidHistory] = useState([])
  const [positionFilter, setPositionFilter] = useState('ALL')
  const [soundOn, setSoundOn] = useState(true)
  const [voiceSettings, setVoiceSettings] = useState(() => loadVoiceSettings())
  const [voiceModalOpen, setVoiceModalOpen] = useState(false)
  const [syncOpen, setSyncOpen] = useState(false)
  const [stampState, setStampState] = useState(null)
  const [confettiKey, setConfettiKey] = useState(0)
  const [hammerCallStep, setHammerCallStep] = useState(null) // null | 1 | 2 | 3

  const hammerTimersRef = useRef([])
  const skipFirstAnnounceRef = useRef(true)

  // Check existing organizer session (sessionStorage — tab-only)
  useEffect(() => {
    let active = true
    ;(async () => {
      if (!isSupabaseConfigured || !supabase) {
        if (active) setCheckingAuth(false)
        return
      }
      try {
        const { data } = await supabase.auth.getSession()
        if (active) {
          setAuthEmail(data?.session?.user?.email || '')
        }
      } finally {
        if (active) setCheckingAuth(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  // Subscribe PUBLIC VIEWERS to live Supabase broadcast + safety poll every 4s
  useEffect(() => {
    if (authEmail) return // operator drives the state locally and broadcasts out
    let active = true

    const loadNow = async () => {
      try {
        const res = await fetchLiveState()
        if (active && res) {
          setViewerLiveState(res.state)
          setViewerUpdatedAt(res.updated_at || '')
        }
      } catch {
        // table may not be created yet — keep clean waiting screen
      } finally {
        if (active) setViewerLoading(false)
      }
    }

    loadNow()
    const unsubscribe = subscribeToLiveState((state, updatedAt) => {
      if (!active) return
      setViewerLiveState(state)
      setViewerUpdatedAt(updatedAt || new Date().toISOString())
      setViewerLoading(false)
    })

    const pollId = setInterval(loadNow, 4000)

    return () => {
      active = false
      unsubscribe()
      clearInterval(pollId)
    }
  }, [authEmail])

  // Real-time viewer counter via Supabase Presence (zero extra SQL needed!)
  useEffect(() => {
    if (checkingAuth) return
    const role = authEmail ? 'operator' : 'viewer'
    const cleanup = subscribeToViewerCount(role, (count) => {
      setViewerCount(count)
    })
    return cleanup
  }, [checkingAuth, authEmail])

  // Real-time crowd emoji reactions across BOTH operator projector & all viewer phones!
  useEffect(() => {
    const bus = createReactionBus(({ emoji, id }) => {
      const bubble = {
        id: id || `${Date.now()}-${Math.random()}`,
        emoji,
        left: 12 + Math.random() * 76,
      }
      setFloatingReactions((prev) => [...prev.slice(-24), bubble])
      setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((r) => r.id !== bubble.id))
      }, 2700)
    })
    reactionBusRef.current = bus
    return () => {
      bus.cleanup()
      reactionBusRef.current = null
    }
  }, [])

  const handleSendReaction = useCallback(
    (emoji) => {
      playReactionPop(soundOn)
      reactionBusRef.current?.send(emoji)
    },
    [soundOn]
  )

  useEffect(() => {
    authEmailRef.current = authEmail
  }, [authEmail])

  useEffect(() => {
    soundOnRef.current = soundOn
  }, [soundOn])

  // Interactive Realtime Bus: #1 Spin Wheel, #2 Owner Paddle Bid, #3 Crowd Poll Votes
  useEffect(() => {
    const bus = createInteractiveBus({
      onPaddleBid: (payload) => {
        if (!payload?.id || !payload?.teamId || !payload?.amount) return
        if (!authEmailRef.current) return // Only operator sees approval banner
        setPendingPaddleBid(payload)
        playPaddleAlert(soundOnRef.current)
      },
      onPollVote: (payload) => {
        if (!payload?.playerId || !payload?.bucketId) return
        const voteKey = payload.voterId ? `${payload.playerId}:${payload.voterId}` : payload.id
        if (voteKey && seenVoteIdsRef.current.has(voteKey)) return
        if (voteKey) seenVoteIdsRef.current.add(voteKey)
        setPollVotes((prev) => {
          const cur = prev[payload.playerId] || {}
          return {
            ...prev,
            [payload.playerId]: {
              ...cur,
              [payload.bucketId]: Number(cur[payload.bucketId] || 0) + 1,
            },
          }
        })
      },
      onWheelSpin: (payload) => {
        if (!payload?.ts || !Array.isArray(payload?.sliceIds)) return
        setSpinCommand(payload)
        if (!authEmailRef.current) {
          setWheelOpen(true)
        }
      },
      onDjSfx: (payload) => {
        if (!payload?.sfxId || !payload?.id) return
        if (seenSfxIdsRef.current.has(payload.id)) return
        seenSfxIdsRef.current.add(payload.id)
        const canPlay = authEmailRef.current ? soundOnRef.current : viewerAudioOnRef.current
        if (canPlay) playDjSfx(payload.sfxId, true)
      },
    })
    interactiveBusRef.current = bus
    return () => {
      bus.cleanup()
      interactiveBusRef.current = null
    }
  }, [])

  const handlePlayDjSfx = useCallback((sfxId) => {
    interactiveBusRef.current?.send('dj_sfx', {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sfxId,
    })
  }, [])

  const handleSendPaddleBid = useCallback((payload) => {
    interactiveBusRef.current?.send('paddle_bid', payload)
  }, [])

  const handleSendPollVote = useCallback((playerId, bucketId, voterId) => {
    interactiveBusRef.current?.send('poll_vote', {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playerId,
      bucketId,
      voterId,
    })
  }, [])

  const handleTriggerWheelSpin = useCallback((payload) => {
    interactiveBusRef.current?.send('wheel_spin', payload)
  }, [])

  const emitEvent = useCallback((type, payload) => {
    setLastEvent({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type, payload })
  }, [])

  // Auto-broadcast Operator state to ALL live viewers (strictly sanitized — zero phone/UTR!)
  // When broadcastLive is FALSE (Rehearsal / Timer mode), public viewers see ONLY the clean
  // Countdown Timer & Official Auction Info Ticker — zero demo bids/sold news ever leak!
  useEffect(() => {
    if (!authEmail || !isSupabaseConfigured || !supabase) return
    const timer = setTimeout(async () => {
      try {
        if (!broadcastLive) {
          await clearLiveBroadcastToTimer()
          setBroadcastStatus('timer')
          return
        }
        const snapshot = {
          broadcastMode: 'live',
          showDealNews: showTickerDeals,
          players: players.map(sanitizePlayerForPublic).filter(Boolean),
          teams: teams.map((t, idx) => ({
            id: t.id,
            name: t.name,
            color: t.color,
            purse: t.purse,
            maxPlayers: t.maxPlayers,
            pinHash: hashTeamPin(t.pin || getDefaultPin(t.id, idx), t.id),
          })),
          results,
          basePrice,
          currentPlayerId,
          currentBid,
          leadingTeamId,
          bidHistory: bidHistory.slice(-12),
          stampState,
          hammerCallStep,
          lastEvent,
        }
        await publishLiveState(snapshot)
        setBroadcastStatus('live')
      } catch {
        setBroadcastStatus('error')
      }
    }, 120)
    return () => clearTimeout(timer)
  }, [
    authEmail,
    broadcastLive,
    showTickerDeals,
    players,
    teams,
    results,
    basePrice,
    currentPlayerId,
    currentBid,
    leadingTeamId,
    bidHistory,
    stampState,
    hammerCallStep,
    lastEvent,
  ])

  const clearHammerTimers = useCallback(() => {
    hammerTimersRef.current.forEach((item) => {
      if (item && item.__token) item.__token.cancelled = true
      else clearTimeout(item)
    })
    hammerTimersRef.current = []
    setHammerCallStep(null)
  }, [])

  // Persist operator auction state locally
  useEffect(() => {
    if (!authEmail) return
    try {
      localStorage.setItem(
        STATE_KEY,
        JSON.stringify({
          players,
          source,
          teams,
          results,
          basePrice,
          currentPlayerId,
          broadcastLive,
          showTickerDeals,
        })
      )
    } catch {
      // ignore storage quota errors
    }
  }, [authEmail, players, source, teams, results, basePrice, currentPlayerId, broadcastLive, showTickerDeals])

  useEffect(() => {
    try {
      localStorage.setItem(VOICE_KEY, JSON.stringify(voiceSettings))
    } catch {
      // ignore
    }
  }, [voiceSettings])

  // Instantly exit any mid-bid demo and return ALL public viewers back to the Countdown Timer!
  const handleBackToTimer = useCallback(async () => {
    clearHammerTimers()
    stopSpeaking()
    setStampState(null)
    setBroadcastLive(false)
    setShowTickerDeals(false)
    try {
      await clearLiveBroadcastToTimer()
      setBroadcastStatus('timer')
    } catch {
      setBroadcastStatus('error')
    }
  }, [clearHammerTimers])

  // One-click wipe of all demo SOLD/UNSOLD ticker news & results!
  const handleClearDemoNews = useCallback(async () => {
    clearHammerTimers()
    stopSpeaking()
    setStampState(null)
    setResults({})
    setBidHistory([])
    setLeadingTeamId(null)
    setSelectedTeamId(null)
    setCurrentBid(basePrice)
    setShowTickerDeals(false)
    setLastEvent(null)
    setPendingPaddleBid(null)
    setPollVotes({})
    seenVoteIdsRef.current.clear()
    if (!broadcastLive) {
      await clearLiveBroadcastToTimer().catch(() => {})
    }
  }, [clearHammerTimers, basePrice, broadcastLive])

  const handleLogout = async () => {
    clearHammerTimers()
    stopSpeaking()
    if (supabase) {
      await supabase.auth.signOut().catch(() => {})
    }
    setAuthEmail('')
    setShowLoginModal(false)
  }

  // Speak helper — returns a Promise that resolves ONLY when full sentence finishes!
  const sayAsync = useCallback(
    (type, payload) => {
      if (!soundOn || !voiceSettings.enabled) return Promise.resolve(false)
      const text = buildAnnouncementText(type, payload, voiceSettings.voiceLang)
      // Slower, dramatic IPL auctioneer pace during Going Once / Twice / Final Call!
      const effectiveRate =
        type === 'call' ? Math.max(0.72, voiceSettings.rate * 0.82) : voiceSettings.rate
      return speakAuctionLineAsync({
        text,
        lang: voiceSettings.voiceLang,
        enabled: true,
        rate: effectiveRate,
        voiceURI: voiceSettings.voiceURI,
        interrupt: true,
      })
    },
    [soundOn, voiceSettings]
  )

  const say = useCallback(
    (type, payload) => {
      sayAsync(type, payload)
    },
    [sayAsync]
  )

  const announceCurrentPlayer = useCallback(
    (playerIdOverride) => {
      const targetId = playerIdOverride ?? currentPlayerId
      const p = players.find((item) => item.id === targetId)
      if (!p) return
      const payload = {
        full_name: p.full_name,
        position: p.position,
        village: p.village,
        basePrice,
      }
      emitEvent('player', payload)
      say('player', payload)
    },
    [currentPlayerId, players, basePrice, say, emitEvent]
  )

  // Auto-announce when switching to a new player (operator only, skip cold load)
  useEffect(() => {
    if (!authEmail) return
    if (skipFirstAnnounceRef.current) {
      skipFirstAnnounceRef.current = false
      return
    }
    if (tab === 'stage' && currentPlayerId) {
      announceCurrentPlayer(currentPlayerId)
    }
  }, [currentPlayerId, authEmail])

  useEffect(() => {
    return () => {
      clearHammerTimers()
      stopSpeaking()
    }
  }, [clearHammerTimers])

  const teamStats = useMemo(() => {
    const map = {}
    for (const team of teams) {
      const bought = Object.values(results).filter((r) => r.status === 'sold' && r.teamId === team.id)
      const spent = bought.reduce((sum, r) => sum + Number(r.amount || 0), 0)
      const remainingPurse = Math.max(0, Number(team.purse) - spent)
      const spotsLeft = Math.max(0, Number(team.maxPlayers) - bought.length)
      const reserve = Math.max(0, spotsLeft - 1) * basePrice
      const maxSafeBid = spotsLeft > 0 ? Math.max(0, remainingPurse - reserve) : 0
      map[team.id] = {
        boughtCount: bought.length,
        spent,
        remainingPurse,
        spotsLeft,
        maxSafeBid,
      }
    }
    return map
  }, [teams, results, basePrice])

  const resetStageBid = useCallback(
    (playerId) => {
      clearHammerTimers()
      setCurrentPlayerId(playerId)
      setCurrentBid(basePrice)
      setLeadingTeamId(null)
      setSelectedTeamId(null)
      setBidHistory([])
      setPendingPaddleBid(null)
    },
    [basePrice, clearHammerTimers]
  )

  const handleLoadPlayers = (newPlayers, newSource) => {
    clearHammerTimers()
    setPlayers(newPlayers)
    setSource(newSource)
    setResults({})
    const firstId = newPlayers[0]?.id || null
    setCurrentPlayerId(firstId)
    setCurrentBid(basePrice)
    setLeadingTeamId(null)
    setSelectedTeamId(null)
    setBidHistory([])
    setTab('stage')
  }

  const pickNextPending = useCallback(
    (excludeId) => {
      const candidates = players.filter(
        (p) =>
          !results[p.id] &&
          p.id !== excludeId &&
          (positionFilter === 'ALL' || p.position === positionFilter)
      )
      return candidates[0]?.id || null
    },
    [players, results, positionFilter]
  )

  // First team click opens at base price & announces.
  // Next team clicks silently select that team until an explicit amount is pressed!
  const handleSelectTeam = useCallback(
    (teamId) => {
      clearHammerTimers()
      setSelectedTeamId(teamId)
      if (bidHistory.length === 0) {
        const team = teams.find((t) => t.id === teamId)
        setLeadingTeamId(teamId)
        setCurrentBid(basePrice)
        setBidHistory([{ teamId, amount: basePrice }])
        playBidSound(soundOn)
        const payload = { teamName: team?.name || 'Team', amount: basePrice }
        emitEvent('bid', payload)
        say('bid', payload)
      }
    },
    [clearHammerTimers, teams, bidHistory.length, basePrice, say, soundOn, emitEvent]
  )

  const handleRaiseBid = useCallback(
    (teamId, amount) => {
      clearHammerTimers()
      setSelectedTeamId(teamId)
      setBidHistory((prev) => [...prev, { teamId, amount }])
      setLeadingTeamId(teamId)
      setCurrentBid(amount)
      playBidSound(soundOn)
      const team = teams.find((t) => t.id === teamId)
      const payload = { teamName: team?.name || 'Team', amount }
      emitEvent('bid', payload)
      say('bid', payload)
    },
    [soundOn, teams, say, clearHammerTimers, emitEvent]
  )

  const handleUndoBid = useCallback(() => {
    clearHammerTimers()
    setBidHistory((prev) => {
      if (prev.length === 0) return prev
      const next = prev.slice(0, -1)
      if (next.length === 0) {
        setLeadingTeamId(null)
        setSelectedTeamId(null)
        setCurrentBid(basePrice)
      } else {
        const last = next[next.length - 1]
        setLeadingTeamId(last.teamId)
        setSelectedTeamId(last.teamId)
        setCurrentBid(last.amount)
      }
      return next
    })
  }, [basePrice, clearHammerTimers])

  const handleSell = useCallback(async () => {
    if (!currentPlayerId || !leadingTeamId) return
    clearHammerTimers()
    const mySellId = currentPlayerId
    const team = teams.find((t) => t.id === leadingTeamId)
    const player = players.find((p) => p.id === mySellId)
    const soldAmt = currentBid
    setStampState({ type: 'sold', teamName: team?.name || '', amount: soldAmt })
    setConfettiKey(Date.now())
    playSoldSound(soundOn)
    triggerHaptic([140, 60, 140, 60, 260])

    const payload = {
      full_name: player?.full_name || 'Player',
      teamName: team?.name || 'Team',
      amount: soldAmt,
    }
    emitEvent('sold', payload)

    setResults((prev) => ({
      ...prev,
      [mySellId]: {
        status: 'sold',
        teamId: leadingTeamId,
        amount: soldAmt,
        at: new Date().toISOString(),
      },
    }))

    await sayAsync('sold', payload)
    await new Promise((r) => setTimeout(r, 900))
    setStampState(null)
    const nextId =
      players.find(
        (p) =>
          p.id !== mySellId &&
          !results[p.id] &&
          (positionFilter === 'ALL' || p.position === positionFilter)
      )?.id || null
    resetStageBid(nextId)
  }, [
    currentPlayerId,
    leadingTeamId,
    teams,
    players,
    currentBid,
    soundOn,
    results,
    positionFilter,
    resetStageBid,
    clearHammerTimers,
    sayAsync,
    emitEvent,
  ])

  const handleStartHammerCalls = useCallback(async () => {
    if (!currentPlayerId || !leadingTeamId || stampState) return
    clearHammerTimers()
    const runToken = { cancelled: false }
    hammerTimersRef.current = [{ __token: runToken }]

    const team = teams.find((t) => t.id === leadingTeamId)
    const player = players.find((p) => p.id === currentPlayerId)
    const teamName = team?.name || 'Team'
    const fullName = player?.full_name || ''
    const amount = currentBid

    const waitMs = (ms) =>
      new Promise((resolve) => {
        const id = setTimeout(resolve, ms)
        hammerTimersRef.current.push(id)
      })

    const pauseAfter = { 1: 2500, 2: 2800, 3: 3200 }

    for (const step of [1, 2, 3]) {
      if (runToken.cancelled) return
      setHammerCallStep(step)
      playGavelTap(soundOn, step)
      triggerHaptic(step === 1 ? [80] : step === 2 ? [90, 60, 90] : [120, 60, 120, 60, 180])
      const payload = { step, teamName, full_name: fullName, amount }
      emitEvent('call', payload)
      await sayAsync('call', payload)
      if (runToken.cancelled) return
      await waitMs(pauseAfter[step])
    }

    if (!runToken.cancelled) {
      handleSell()
    }
  }, [
    currentPlayerId,
    leadingTeamId,
    stampState,
    teams,
    currentBid,
    soundOn,
    sayAsync,
    clearHammerTimers,
    handleSell,
    emitEvent,
  ])

  const handleUnsold = useCallback(async () => {
    if (!currentPlayerId) return
    clearHammerTimers()
    const myPlayerId = currentPlayerId
    const player = players.find((p) => p.id === myPlayerId)
    setStampState({ type: 'unsold' })
    playUnsoldSound(soundOn)

    const payload = { full_name: player?.full_name || 'Player' }
    emitEvent('unsold', payload)

    setResults((prev) => ({
      ...prev,
      [myPlayerId]: { status: 'unsold', at: new Date().toISOString() },
    }))

    await sayAsync('unsold', payload)
    await new Promise((r) => setTimeout(r, 700))

    setStampState(null)
    const nextId =
      players.find(
        (p) =>
          p.id !== myPlayerId &&
          !results[p.id] &&
          (positionFilter === 'ALL' || p.position === positionFilter)
      )?.id || null
    resetStageBid(nextId)
  }, [
    currentPlayerId,
    players,
    soundOn,
    results,
    positionFilter,
    resetStageBid,
    clearHammerTimers,
    sayAsync,
    emitEvent,
  ])

  const handleRandomPick = useCallback(() => {
    const candidates = players.filter(
      (p) => !results[p.id] && (positionFilter === 'ALL' || p.position === positionFilter)
    )
    if (candidates.length === 0) return
    const pick = candidates[Math.floor(Math.random() * candidates.length)]
    resetStageBid(pick.id)
  }, [players, results, positionFilter, resetStageBid])

  const handleNextPending = useCallback(() => {
    const nextId = pickNextPending(currentPlayerId)
    if (nextId) resetStageBid(nextId)
  }, [pickNextPending, currentPlayerId, resetStageBid])

  const handleReAuctionUnsold = () => {
    const nextResults = { ...results }
    let firstUnsold = null
    for (const p of players) {
      if (nextResults[p.id]?.status === 'unsold') {
        delete nextResults[p.id]
        if (!firstUnsold) firstUnsold = p.id
      }
    }
    setResults(nextResults)
    if (firstUnsold) {
      resetStageBid(firstUnsold)
      setTab('stage')
    }
  }

  // Loading initial auth check
  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#03091d] text-amber-300 font-bold text-sm">
        {tr('ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...', 'Loading Live Auction...')}
      </div>
    )
  }

  // Organizer Login Modal (when a viewer taps "Operator Login")
  if (!authEmail && showLoginModal) {
    return (
      <AuctionLoginGate
        onAuthenticated={(email) => {
          setAuthEmail(email)
          setShowLoginModal(false)
        }}
        onBack={() => setShowLoginModal(false)}
      />
    )
  }

  // DEFAULT FOR EVERYONE: Read-Only Public Live Auction Broadcast!
  if (!authEmail) {
    return (
      <>
        <FloatingReactionsOverlay reactions={floatingReactions} />
        <ViewerBroadcast
          liveState={viewerLiveState}
          updatedAt={viewerUpdatedAt}
          loading={viewerLoading}
          viewerCount={viewerCount}
          onSendReaction={handleSendReaction}
          onSendPaddleBid={handleSendPaddleBid}
          pollVotes={pollVotes}
          onSendPollVote={handleSendPollVote}
          onViewerAudioChange={(on) => {
            viewerAudioOnRef.current = on
          }}
          spinOpen={wheelOpen}
          spinCommand={spinCommand}
          onCloseSpin={() => setWheelOpen(false)}
          onOpenOperatorLogin={() => setShowLoginModal(true)}
        />
      </>
    )
  }

  // LOGGED-IN ORGANIZER ONLY: Full Operator Control Console + Live Broadcast!
  const currentPlayerObj = players.find((p) => p.id === currentPlayerId) || null
  const pendingPlayersForWheel = players.filter(
    (p) => !results[p.id] && (positionFilter === 'ALL' || p.position === positionFilter)
  )
  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Sweeping Stadium Floodlight Beams */}
      <div className="stadium-beam-left no-print" aria-hidden="true" />
      <div className="stadium-beam-right no-print" aria-hidden="true" />
      <ConfettiBurst triggerKey={confettiKey} />
      <FloatingReactionsOverlay reactions={floatingReactions} />
      {tab === 'stage' && <PlayerWalkoutSplash player={currentPlayerObj} basePrice={basePrice} />}

      <header className="sticky top-0 z-40 bg-[#040c24]/92 backdrop-blur-xl border-b border-amber-400/25 no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 flex items-center justify-center shadow-lg shrink-0">
              <Gavel className="w-5 h-5 text-slate-950" />
            </div>
            <div className="leading-tight">
              <div className="font-display text-lg sm:text-xl font-extrabold text-gold-gradient flex flex-wrap items-center gap-2">
                <span>
                  {tr(TOURNAMENT.title, TOURNAMENT.titleEn)} {TOURNAMENT.year} —{' '}
                  {tr('ಆಪರೇಟರ್', 'OPERATOR')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border ${
                    broadcastStatus === 'live'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45'
                      : broadcastStatus === 'timer'
                      ? 'bg-amber-400/20 text-amber-200 border-amber-400/45'
                      : broadcastStatus === 'error'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/45'
                      : 'bg-amber-400/15 text-amber-200 border-amber-400/35'
                  }`}
                >
                  {broadcastStatus === 'timer' ? (
                    <Clock className="w-3 h-3" />
                  ) : (
                    <Radio className="w-3 h-3" />
                  )}
                  {broadcastStatus === 'live'
                    ? tr('ಲೈವ್ ಪ್ರಸಾರ', 'BROADCASTING LIVE')
                    : broadcastStatus === 'timer'
                    ? tr('ವೀಕ್ಷಕರಿಗೆ ಟೈಮರ್', 'VIEWERS ON TIMER')
                    : broadcastStatus === 'error'
                    ? tr('SQL ರನ್ ಮಾಡಿ', 'RUN LIVE SQL')
                    : tr('ಸಂಪರ್ಕ...', 'SYNCING...')}
                </span>
                <span
                  title={tr('ಈಗ ವೀಕ್ಷಿಸುತ್ತಿರುವವರು', 'People currently watching live')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/45 text-[10px] font-black text-blue-200"
                >
                  <Eye className="w-3 h-3 text-amber-300" />
                  <span>
                    {viewerCount} {tr('ವೀಕ್ಷಕರು', 'watching')}
                  </span>
                </span>
              </div>
              <div className="text-[11px] font-semibold flex items-center gap-2">
                <span className="text-blue-200/85">
                  {tr(TOURNAMENT.organizer, TOURNAMENT.organizerEn)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    source === 'supabase'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : source === 'pptx'
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                      : 'bg-amber-400/18 text-amber-200 border border-amber-400/35'
                  }`}
                >
                  {source === 'supabase'
                    ? tr('ಲೈವ್ Supabase', 'LIVE DB')
                    : source === 'pptx'
                    ? tr('PPT ಆಟಗಾರರು', 'PPTX DECK')
                    : tr('ಡೆಮೋ ಅಭ್ಯಾಸ ಮೋಡ್', 'PRACTICE DEMO')}
                </span>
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
              onClick={() => setVoiceModalOpen(true)}
              title={tr('ಧ್ವನಿ ಅನೌನ್ಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್', 'Voice Auctioneer Settings')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                voiceSettings.enabled && soundOn
                  ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                  : 'bg-white/8 border-white/15 text-slate-400'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tr('ಧ್ವನಿ', 'Voice')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSoundOn((s) => {
                  if (s) stopSpeaking()
                  return !s
                })
              }}
              title={tr('ಶಬ್ದ', 'Sound')}
              className="p-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-amber-300 cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            <button
              type="button"
              onClick={() => setSyncOpen(true)}
              className="btn-gold inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{tr('ಆಟಗಾರರ ಲೋಡ್', 'Load Players')}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title={authEmail ? `${tr('ಲಾಗೌಟ್', 'Logout')} (${authEmail})` : tr('ಲಾಗೌಟ್', 'Logout')}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/8 hover:bg-rose-500/25 border border-white/15 text-xs font-bold text-slate-200 hover:text-rose-200 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">{tr('ಲಾಗೌಟ್', 'Logout')}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Admin Broadcast Authority Controls */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2 overflow-x-auto">
            {[
              { id: 'stage', icon: Gavel, kn: 'ಲೈವ್ ವೇದಿಕೆ', en: 'Live Stage' },
              { id: 'teams', icon: Users, kn: `ತಂಡಗಳು (${teams.length})`, en: `Teams (${teams.length})` },
              { id: 'queue', icon: ListChecks, kn: `ಆಟಗಾರರು (${players.length})`, en: `Players (${players.length})` },
              { id: 'results', icon: Trophy, kn: 'ಫಲಿತಾಂಶ', en: 'Results' },
            ].map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer transition-all ${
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

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch viewers instantly between Countdown Timer and Live Broadcast (even mid-bid!) */}
            {broadcastLive ? (
              <button
                type="button"
                onClick={handleBackToTimer}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-xs font-extrabold text-amber-200 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{tr('ಟೈಮರ್‌ಗೆ ಹಿಂತಿರುಗಿ', 'Back to Timer')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBroadcastLive(true)
                  setShowTickerDeals(true)
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-black text-slate-950 cursor-pointer shadow"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{tr('ಲೈವ್ ಪ್ರಸಾರ ಆರಂಭಿಸಿ', 'Go Live to Viewers')}</span>
              </button>
            )}

            {/* Toggle Sold/Unsold deal news inside ticker */}
            <button
              type="button"
              onClick={() => setShowTickerDeals((v) => !v)}
              className={`px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                showTickerDeals
                  ? 'bg-blue-600/30 border-blue-400/45 text-blue-200'
                  : 'bg-white/6 border-white/15 text-slate-300'
              }`}
            >
              {showTickerDeals
                ? tr('ಟಿಕರ್: ಮಾರಾಟ ಸುದ್ದಿ ON', 'Ticker: Deals ON')
                : tr('ಟಿಕರ್: ಮಾಹಿತಿ ಮಾತ್ರ', 'Ticker: Info Only')}
            </button>

            {/* Clear Demo News / Reset Results immediately */}
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    tr(
                      'ಎಲ್ಲಾ ಡೆಮೋ ಮಾರಾಟ / ಹರಾಜಾಗದ ಸುದ್ದಿಗಳನ್ನು ಅಳಿಸಿ ಕ್ಲಿಯರ್ ಮಾಡಬೇಕೇ? (ನೋಂದಣಿ ಡೇಟಾಬೇಸ್ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತದೆ.)',
                      'Clear all demo SOLD/UNSOLD news from ticker & results? (Your Supabase players table is completely untouched.)'
                    )
                  )
                ) {
                  handleClearDemoNews()
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-500/18 hover:bg-rose-500/35 border border-rose-400/40 text-xs font-extrabold text-rose-200 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr('ನ್ಯೂಸ್ ಕ್ಲಿಯರ್', 'Clear News')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-6">
        {/* #2 Incoming Team Owner Phone-as-a-Paddle Approval Banner */}
        {pendingPaddleBid && (
          <div className="mb-4 rounded-2xl bg-gradient-to-r from-amber-500/30 via-yellow-400/25 to-emerald-500/30 border-2 border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-pop shadow-[0_0_32px_rgba(250,204,21,0.35)] no-print">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-slate-950 font-black shadow"
                style={{ backgroundColor: pendingPaddleBid.teamColor || '#facc15' }}
              >
                <Hand className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-black text-amber-200 uppercase tracking-wider">
                  {tr('ಪ್ಯಾಡಲ್ ಬಿಡ್ ವಿನಂತಿ!', 'INCOMING PADDLE BID!')}
                </div>
                <div className="font-display text-lg sm:text-xl font-extrabold text-white truncate">
                  {pendingPaddleBid.teamName} →{' '}
                  <span className="text-amber-300">
                    ₹{Number(pendingPaddleBid.amount).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const req = pendingPaddleBid
                  setPendingPaddleBid(null)
                  if (req.playerId && req.playerId !== currentPlayerId) return
                  handleRaiseBid(req.teamId, Number(req.amount))
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black cursor-pointer shadow"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{tr('ಬಿಡ್ ಒಪ್ಪಿ', 'Confirm Bid')}</span>
              </button>
              <button
                type="button"
                onClick={() => setPendingPaddleBid(null)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-black/35 hover:bg-black/55 border border-white/20 text-xs font-bold text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>{tr('ತಿರಸ್ಕರಿಸಿ', 'Dismiss')}</span>
              </button>
            </div>
          </div>
        )}

        {tab === 'stage' && (
          <LiveStage
            players={players}
            teams={teams}
            results={results}
            teamStats={teamStats}
            currentPlayerId={currentPlayerId}
            basePrice={basePrice}
            setBasePrice={(bp) => {
              setBasePrice(bp)
              if (!leadingTeamId) setCurrentBid(bp)
            }}
            currentBid={currentBid}
            leadingTeamId={leadingTeamId}
            selectedTeamId={selectedTeamId}
            bidHistory={bidHistory}
            positionFilter={positionFilter}
            setPositionFilter={setPositionFilter}
            stampState={stampState}
            hammerCallStep={hammerCallStep}
            pollVotes={pollVotes}
            onOpenWheel={() => setWheelOpen(true)}
            onPlayDjSfx={handlePlayDjSfx}
            soundOn={soundOn}
            onSelectPlayer={(id) => resetStageBid(id)}
            onSelectTeam={handleSelectTeam}
            onRaiseBid={handleRaiseBid}
            onUndoBid={handleUndoBid}
            onSell={handleSell}
            onUnsold={handleUnsold}
            onRandomPick={handleRandomPick}
            onNextPending={handleNextPending}
            onAnnouncePlayer={() => announceCurrentPlayer()}
            onStartHammerCalls={handleStartHammerCalls}
            onCancelHammerCalls={() => {
              clearHammerTimers()
              stopSpeaking()
            }}
          />
        )}

        {tab === 'teams' && (
          <TeamsView
            teams={teams}
            players={players}
            results={results}
            teamStats={teamStats}
            onAddTeam={(t) => setTeams((prev) => [...prev, t])}
            onUpdateTeam={(id, patch) =>
              setTeams((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
            }
            onDeleteTeam={(id) => setTeams((prev) => prev.filter((t) => t.id !== id))}
            onReplaceAllTeams={(updated) => setTeams(updated)}
          />
        )}

        {tab === 'queue' && (
          <QueueView
            players={players}
            teams={teams}
            results={results}
            onSendToStage={(id) => {
              resetStageBid(id)
              setTab('stage')
            }}
            onReAuctionUnsold={handleReAuctionUnsold}
          />
        )}

        {tab === 'results' && (
          <ResultsView
            players={players}
            teams={teams}
            results={results}
            teamStats={teamStats}
            onResetAuction={() => {
              clearHammerTimers()
              stopSpeaking()
              setResults({})
              resetStageBid(players[0]?.id || null)
              setTab('stage')
            }}
          />
        )}
      </main>

      <footer className="border-t border-white/10 pt-4 pb-16 text-center text-[11px] text-slate-500 no-print">
        {tr(
          'ಸಂಘಟಕರ ನಿಯಂತ್ರಣ ಪುಟ — ನಿಮ್ಮ ಪ್ರತಿಯೊಂದು ಬಿಡ್ ಎಲ್ಲಾ ವೀಕ್ಷಕರಿಗೆ ತಕ್ಷಣ ಲೈವ್ ಆಗಿ ಕಾಣಿಸುತ್ತದೆ!',
          'Organizer Operator Console — Every bid updates live for all public viewers!'
        )}
      </footer>

      <LiveTicker
        players={players}
        teams={teams}
        results={results}
        showDealNews={showTickerDeals}
      />

      <SyncModal open={syncOpen} onClose={() => setSyncOpen(false)} onLoadPlayers={handleLoadPlayers} />
      <VoiceSettingsModal
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        settings={voiceSettings}
        onChange={setVoiceSettings}
      />
      <SpinWheelModal
        open={wheelOpen}
        onClose={() => setWheelOpen(false)}
        allPlayers={players}
        pendingPlayers={pendingPlayersForWheel}
        isOperator={true}
        soundOn={soundOn}
        spinCommand={spinCommand}
        onTriggerSpin={handleTriggerWheelSpin}
        onPickWinner={(id) => resetStageBid(id)}
      />
    </div>
  )
}
