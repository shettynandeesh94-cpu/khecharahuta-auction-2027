import { useEffect, useMemo, useState } from 'react'
import {
  X,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Trophy,
  Users,
  Sparkles,
  Film,
} from 'lucide-react'
import { TOURNAMENT, getPositionLabel } from '../config'
import { useLang } from '../context/LanguageContext'
import { playWheelWin } from '../lib/sound'
import ConfettiBurst from './ConfettiBurst'

/**
 * End-of-Auction Highlight Slideshow (TV Recap Reel)
 * Perfect for looping on the projector while teams take group photos!
 */
export default function HighlightReelModal({
  open,
  onClose,
  players = [],
  teams = [],
  results = {},
  teamStats = {},
}) {
  const { lang, tr } = useLang()
  const [mode, setMode] = useState('all') // 'all' | 'players' | 'teams'
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [intervalMs, setIntervalMs] = useState(4000)
  const [soundOn, setSoundOn] = useState(false)
  const [isFs, setIsFs] = useState(false)
  const [confettiKey, setConfettiKey] = useState(0)

  const teamMap = useMemo(() => Object.fromEntries(teams.map((t) => [t.id, t])), [teams])

  const soldEntries = useMemo(
    () =>
      players
        .filter((p) => results[p.id]?.status === 'sold')
        .map((p) => ({
          ...p,
          amount: Number(results[p.id]?.amount || 0),
          team: teamMap[results[p.id]?.teamId] || null,
        }))
        .sort((a, b) => b.amount - a.amount),
    [players, results, teamMap]
  )

  const totalSpent = useMemo(
    () => soldEntries.reduce((sum, e) => sum + e.amount, 0),
    [soldEntries]
  )

  const slides = useMemo(() => {
    const list = []
    if (soldEntries.length > 0 || teams.length > 0) {
      list.push({ type: 'intro', key: 'intro' })
    }
    if (mode === 'all' || mode === 'players') {
      soldEntries.forEach((entry, i) => {
        list.push({ type: 'player', key: `p-${entry.id}`, entry, rank: i + 1 })
      })
    }
    if (mode === 'all' || mode === 'teams') {
      teams.forEach((team) => {
        const squad = soldEntries.filter((e) => e.team?.id === team.id)
        if (squad.length > 0 || mode === 'teams') {
          list.push({
            type: 'team',
            key: `t-${team.id}`,
            team,
            squad,
            stats: teamStats[team.id] || {
              boughtCount: squad.length,
              spent: squad.reduce((s, e) => s + e.amount, 0),
              remainingPurse: Math.max(
                0,
                Number(team.purse || 0) - squad.reduce((s, e) => s + e.amount, 0)
              ),
            },
          })
        }
      })
    }
    return list
  }, [mode, soldEntries, teams, teamStats])

  const safeIndex = slides.length > 0 ? index % slides.length : 0
  const slide = slides[safeIndex] || null

  // Reset to start whenever opened or filter changes
  useEffect(() => {
    if (open) {
      setIndex(0)
      setPlaying(true)
    }
  }, [open, mode])

  // Auto-advance timer (smooth looping forever for team photo projector!)
  useEffect(() => {
    if (!open || !playing || slides.length <= 1) return
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length)
    }, intervalMs)
    return () => clearInterval(id)
  }, [open, playing, slides.length, intervalMs])

  // Trigger celebratory confetti & optional chime on Top 3, Intro, and Team slides
  useEffect(() => {
    if (!open || !slide) return
    const celebratory =
      slide.type === 'intro' ||
      (slide.type === 'player' && slide.rank <= 3) ||
      slide.type === 'team'
    if (celebratory) {
      setConfettiKey((k) => k + 1)
      if (soundOn) playWheelWin(true)
    }
  }, [open, safeIndex, slide?.key, soundOn])

  // Keyboard shortcuts for effortless projector control
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
      if (e.key === ' ') {
        e.preventDefault()
        setPlaying((p) => !p)
      }
      if (e.key === 'ArrowRight') {
        setIndex((i) => (i + 1) % Math.max(1, slides.length))
      }
      if (e.key === 'ArrowLeft') {
        setIndex((i) => (i - 1 + Math.max(1, slides.length)) % Math.max(1, slides.length))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, slides.length, onClose])

  useEffect(() => {
    const onFs = () => setIsFs(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  if (!open) return null

  const toggleFs = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }

  const accent =
    slide?.type === 'player'
      ? slide.entry.team?.color || '#f59e0b'
      : slide?.type === 'team'
      ? slide.team.color || '#f59e0b'
      : '#f59e0b'

  return (
    <div
      className="fixed inset-0 z-[95] flex flex-col justify-between overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 35%, ${accent}48 0%, #091d52 44%, #020718 100%)`,
      }}
    >
      {/* Sweeping stadium beams inside the TV Reel */}
      <div className="stadium-beam-left" aria-hidden="true" />
      <div className="stadium-beam-right" aria-hidden="true" />
      <ConfettiBurst triggerKey={confettiKey} />

      {/* Top TV Broadcast Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-8 pt-4 pb-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black tracking-wider shadow">
            <Film className="w-3.5 h-3.5" />
            <span>{tr('ಹೈಲೈಟ್ ರೀಲ್', 'HIGHLIGHT REEL')}</span>
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-amber-200 truncate">
            {tr(TOURNAMENT.title, TOURNAMENT.titleEn)} {TOURNAMENT.year}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/15 text-[11px] font-black text-slate-200 tabular-nums">
            {slides.length > 0 ? `${safeIndex + 1} / ${slides.length}` : '0 / 0'}
          </span>
          <button
            type="button"
            onClick={toggleFs}
            className="p-2 rounded-xl bg-black/40 hover:bg-black/60 border border-white/20 text-amber-300 cursor-pointer"
            title={tr('ಪೂರ್ಣ ಪರದೆ', 'Fullscreen')}
          >
            {isFs ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-black/45 hover:bg-rose-600/80 border border-white/20 text-xs font-extrabold text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">{tr('ಮುಚ್ಚಿ', 'Close')}</span>
          </button>
        </div>
      </div>

      {/* Animated Slide Progress Strip */}
      {slides.length > 0 && (
        <div className="relative z-20 mx-4 sm:mx-8 h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 transition-all duration-300"
            style={{ width: `${((safeIndex + 1) / slides.length) * 100}%` }}
          />
        </div>
      )}

      {/* Main Centered TV Slide Canvas */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-10 py-4 overflow-y-auto">
        {!slide ? (
          <div className="text-center text-slate-300 font-bold text-lg">
            {tr('ತೋರಿಸಲು ಯಾವುದೇ ಮಾರಾಟದ ಫಲಿತಾಂಶಗಳಿಲ್ಲ.', 'No sold players to show yet.')}
          </div>
        ) : slide.type === 'intro' ? (
          <div key={slide.key} className="w-full max-w-4xl text-center animate-pop space-y-6">
            <div className="text-sm sm:text-base font-bold text-amber-200 tracking-wide">
              {TOURNAMENT.blessing}
            </div>
            <div>
              <div className="text-base sm:text-xl font-extrabold text-blue-200 mb-1">
                {tr(TOURNAMENT.organizer, TOURNAMENT.organizerEn)}
              </div>
              <h1 className="font-display text-4xl sm:text-7xl font-black text-gold-gradient leading-tight drop-shadow-2xl">
                {tr(TOURNAMENT.title, TOURNAMENT.titleEn)} {TOURNAMENT.year}
              </h1>
              <div className="inline-flex items-center gap-2 mt-4 px-5 py-2 rounded-full bg-amber-400/20 border-2 border-amber-400/60 text-amber-200 text-sm sm:text-lg font-black tracking-widest uppercase">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>{tr('ಅಧಿಕೃತ ಬಿಡ್ಡಿಂಗ್ ಹೈಲೈಟ್ಸ್', 'OFFICIAL AUCTION RECAP')}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-6 max-w-2xl mx-auto pt-2">
              {[
                { label: tr('ಮಾರಾಟ', 'SOLD PLAYERS'), value: soldEntries.length, cls: 'text-emerald-300' },
                { label: tr('ತಂಡಗಳು', 'TEAMS'), value: teams.length, cls: 'text-blue-300' },
                {
                  label: tr('ಒಟ್ಟು ಬಿಡ್', 'TOTAL VALUE'),
                  value: `₹${totalSpent.toLocaleString('en-IN')}`,
                  cls: 'text-amber-300',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-3xl bg-[#040d28]/85 border-2 border-amber-400/35 py-5 px-3 shadow-2xl"
                >
                  <div className={`font-display text-2xl sm:text-5xl font-black ${stat.cls}`}>
                    {stat.value}
                  </div>
                  <div className="text-[10px] sm:text-xs font-extrabold text-slate-300 mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            {soldEntries[0] && (
              <div className="inline-flex flex-wrap items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-xs sm:text-sm font-black text-emerald-200">
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>
                  {tr('ಅತಿ ಹೆಚ್ಚು ಬಿಡ್:', 'HIGHEST BID:')} {soldEntries[0].full_name} →{' '}
                  {soldEntries[0].team?.name || '-'} (₹
                  {soldEntries[0].amount.toLocaleString('en-IN')})
                </span>
              </div>
            )}
          </div>
        ) : slide.type === 'player' ? (
          <div
            key={slide.key}
            className="w-full max-w-5xl rounded-[2.5rem] bg-[#040d28]/80 backdrop-blur-xl border-2 p-6 sm:p-10 shadow-[0_30px_90px_rgba(0,0,0,0.75)] grid md:grid-cols-12 gap-6 sm:gap-10 items-center animate-pop"
            style={{ borderColor: `${accent}cc` }}
          >
            {/* Left giant portrait */}
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="relative">
                <div
                  className="w-56 h-60 sm:w-72 sm:h-80 rounded-[2rem] overflow-hidden border-4 shadow-2xl bg-blue-950 flex items-center justify-center"
                  style={{ borderColor: accent }}
                >
                  {slide.entry.photo_url ? (
                    <img
                      src={slide.entry.photo_url}
                      alt={slide.entry.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-8xl sm:text-9xl font-black text-amber-300">
                      {String(slide.entry.full_name || 'P').charAt(0)}
                    </span>
                  )}
                </div>

                <div className="absolute -top-4 -left-4 w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 font-display text-2xl font-black flex items-center justify-center shadow-xl border-2 border-white">
                  #{slide.rank}
                </div>

                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-base sm:text-lg shadow-xl whitespace-nowrap">
                  {slide.entry.reg_code}
                </div>
              </div>
            </div>

            {/* Right dramatic signing reveal */}
            <div className="md:col-span-7 text-center md:text-left space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500 text-slate-950 text-xs sm:text-sm font-black tracking-wider shadow">
                <Trophy className="w-4 h-4" />
                <span>
                  {slide.rank <= 3
                    ? tr(`ಟಾಪ್ #${slide.rank} ಮಾರಾಟ!`, `TOP #${slide.rank} SIGNING!`)
                    : tr('ಮಾರಾಟವಾಗಿದೆ!', 'OFFICIAL SIGNING!')}
                </span>
              </div>

              <div>
                <h2 className="font-display text-4xl sm:text-6xl font-black text-white leading-tight break-words">
                  {slide.entry.full_name}
                </h2>
                <p className="text-base sm:text-xl font-bold text-blue-200 mt-1">
                  {getPositionLabel(slide.entry.position, lang)}
                  {slide.entry.village ? `  •  ${slide.entry.village}` : ''}
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center md:items-end justify-between gap-4 border-t border-white/15">
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {tr('ಗೆದ್ದ ತಂಡ', 'SIGNED BY')}
                  </div>
                  <div
                    className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl border-2 font-display text-xl sm:text-3xl font-black text-white shadow-lg"
                    style={{ borderColor: accent, backgroundColor: `${accent}30` }}
                  >
                    <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: accent }} />
                    <span>{slide.entry.team?.name || 'Team'}</span>
                  </div>
                </div>

                <div className="text-center sm:text-right">
                  <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    {tr('ಅಂತಿಮ ಬಿಡ್', 'FINAL BID')}
                  </div>
                  <div className="font-display text-5xl sm:text-7xl font-black text-amber-300 leading-none tabular-nums">
                    ₹{slide.entry.amount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TEAM SQUAD SUMMARY SLIDE */
          <div
            key={slide.key}
            className="w-full max-w-5xl rounded-[2.5rem] bg-[#040d28]/82 backdrop-blur-xl border-2 p-6 sm:p-9 shadow-[0_30px_90px_rgba(0,0,0,0.75)] animate-pop space-y-5"
            style={{ borderColor: `${accent}cc` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-4 h-12 rounded-full shrink-0" style={{ backgroundColor: accent }} />
                <div className="min-w-0">
                  <div className="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>{tr('ಅಧಿಕೃತ ತಂಡದ ಪಟ್ಟಿ', 'OFFICIAL SQUAD')}</span>
                  </div>
                  <h2 className="font-display text-3xl sm:text-5xl font-black text-white truncate">
                    {slide.team.name}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-3 sm:gap-5 text-right">
                <div>
                  <div className="text-[10px] font-bold text-slate-400">{tr('ಆಟಗಾರರು', 'PLAYERS')}</div>
                  <div className="font-display text-2xl sm:text-3xl font-black text-white">
                    {slide.squad.length}/{slide.team.maxPlayers}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400">{tr('ಒಟ್ಟು ಖರ್ಚು', 'SPENT')}</div>
                  <div className="font-display text-2xl sm:text-3xl font-black text-amber-300">
                    ₹{Number(slide.stats.spent || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            </div>

            {slide.squad.length === 0 ? (
              <div className="py-12 text-center text-slate-400 font-bold">
                {tr('ಯಾವುದೇ ಆಟಗಾರರನ್ನು ಖರೀದಿಸಿಲ್ಲ', 'No players signed yet')}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {slide.squad.slice(0, 12).map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-white/6 border border-white/12 p-3 flex items-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-blue-950 border border-amber-400/50 flex items-center justify-center shrink-0">
                      {p.photo_url ? (
                        <img src={p.photo_url} alt={p.full_name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-display text-xl font-black text-amber-300">
                          {String(p.full_name || 'P').charAt(0)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-black text-amber-300">{p.reg_code}</div>
                      <div className="text-sm font-extrabold text-white truncate">{p.full_name}</div>
                      <div className="text-[10px] text-slate-300 truncate">
                        {getPositionLabel(p.position, lang)}
                      </div>
                    </div>
                    <div className="font-display text-lg font-black text-emerald-300 shrink-0">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Playback Controls Dock */}
      <div className="relative z-20 px-4 sm:px-8 pb-5 pt-2">
        <div className="max-w-4xl mx-auto rounded-2xl bg-[#040c24]/85 backdrop-blur-xl border border-amber-400/30 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-2xl">
          {/* Mode Filter */}
          <div className="inline-flex items-center p-0.5 rounded-xl bg-white/8 border border-white/10">
            {[
              { id: 'all', kn: 'ಎಲ್ಲಾ', en: 'All' },
              { id: 'players', kn: 'ಆಟಗಾರರು', en: 'Players' },
              { id: 'teams', kn: 'ತಂಡಗಳು', en: 'Teams' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  mode === m.id ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {tr(m.kn, m.en)}
              </button>
            ))}
          </div>

          {/* Center Transport Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={slides.length <= 1}
              onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer disabled:opacity-40"
              title={tr('ಹಿಂದಿನ', 'Previous')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={slides.length <= 1}
              onClick={() => setPlaying((p) => !p)}
              className="btn-gold inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black cursor-pointer disabled:opacity-40"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{playing ? tr('ವಿರಾಮ', 'Pause') : tr('ಪ್ಲೇ', 'Play')}</span>
            </button>

            <button
              type="button"
              disabled={slides.length <= 1}
              onClick={() => setIndex((i) => (i + 1) % slides.length)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer disabled:opacity-40"
              title={tr('ಮುಂದಿನ', 'Next')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Speed & Sound */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-white/8 border border-white/10">
              {[
                { ms: 2500, label: '2.5s' },
                { ms: 4000, label: '4s' },
                { ms: 6000, label: '6s' },
              ].map((sp) => (
                <button
                  key={sp.ms}
                  type="button"
                  onClick={() => setIntervalMs(sp.ms)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                    intervalMs === sp.ms ? 'bg-blue-500 text-white' : 'text-slate-300'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className={`p-2 rounded-xl border cursor-pointer ${
                soundOn
                  ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                  : 'bg-white/8 border-white/15 text-slate-400'
              }`}
              title={soundOn ? tr('ಧ್ವನಿ ಆಫ್', 'Mute chime') : tr('ಧ್ವನಿ ಆನ್', 'Enable chime')}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
