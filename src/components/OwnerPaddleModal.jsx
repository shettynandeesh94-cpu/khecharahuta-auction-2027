import { useState } from 'react'
import { X, Hand, Lock, Send, CheckCircle2, AlertCircle, LogOut } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { hashTeamPin, normalizePin } from '../lib/pinHash'

/**
 * #2 Team Owner "Phone-as-a-Paddle" Mode
 * Allows a team owner to unlock their team paddle with their 4-digit PIN
 * and send live bid requests straight to the Operator Console!
 */
export default function OwnerPaddleModal({
  open,
  onClose,
  teams = [],
  teamStats = {},
  currentPlayer = null,
  currentBid = 1000,
  basePrice = 1000,
  leadingTeamId = null,
  bidHistory = [],
  onSendPaddleBid,
}) {
  const { tr } = useLang()
  const [selectedTeamId, setSelectedTeamId] = useState('')
  const [pinInput, setPinInput] = useState('')
  const [unlockedTeamId, setUnlockedTeamId] = useState('')
  const [error, setError] = useState('')
  const [exactInput, setExactInput] = useState('')
  const [sentFlash, setSentFlash] = useState('')

  if (!open) return null

  const unlockedTeam = teams.find((t) => t.id === unlockedTeamId) || null
  const unlockedStats = unlockedTeam
    ? teamStats[unlockedTeam.id] || { remainingPurse: unlockedTeam.purse, boughtCount: 0 }
    : null
  const isLeading = unlockedTeam && leadingTeamId === unlockedTeam.id
  const hasAnyBid = bidHistory.length > 0

  const handleUnlock = (e) => {
    e.preventDefault()
    const team = teams.find((t) => t.id === selectedTeamId)
    if (!team) {
      setError(tr('ಮೊದಲು ನಿಮ್ಮ ತಂಡವನ್ನು ಆಯ್ಕೆಮಾಡಿ.', 'Please select your team first.'))
      return
    }
    const enteredHash = hashTeamPin(pinInput, team.id)
    if (!team.pinHash || enteredHash !== team.pinHash) {
      setError(tr('ತಪ್ಪು 4-ಅಂಕಿಯ ಪಿನ್! ಸಂಘಟಕರನ್ನು ಸಂಪರ್ಕಿಸಿ.', 'Wrong PIN! Check with the organizer.'))
      return
    }
    setError('')
    setUnlockedTeamId(team.id)
  }

  const sendRequest = (amount) => {
    if (!unlockedTeam || !currentPlayer) return
    const num = Number(amount)
    if (!num || num < basePrice) {
      setError(tr(`ಕನಿಷ್ಠ ಬಿಡ್: ₹${basePrice}`, `Minimum bid: ₹${basePrice}`))
      return
    }
    if (unlockedStats && num > unlockedStats.remainingPurse) {
      setError(
        tr(
          `ನಿಮ್ಮ ಉಳಿದ ಪರ್ಸ್: ₹${unlockedStats.remainingPurse.toLocaleString('en-IN')}`,
          `Exceeds remaining purse: ₹${unlockedStats.remainingPurse.toLocaleString('en-IN')}`
        )
      )
      return
    }
    if (hasAnyBid && num <= currentBid) {
      setError(
        tr(
          `ಬಿಡ್ ₹${currentBid.toLocaleString('en-IN')} ಗಿಂತ ಹೆಚ್ಚಿರಬೇಕು.`,
          `Must be higher than ₹${currentBid.toLocaleString('en-IN')}.`
        )
      )
      return
    }

    setError('')
    onSendPaddleBid?.({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      teamId: unlockedTeam.id,
      teamName: unlockedTeam.name,
      teamColor: unlockedTeam.color,
      amount: num,
      playerId: currentPlayer.id,
      playerName: currentPlayer.full_name,
      ts: Date.now(),
    })
    setSentFlash(`₹${num.toLocaleString('en-IN')}`)
    setExactInput('')
    setTimeout(() => setSentFlash(''), 2200)
  }

  return (
    <div className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="relative w-full max-w-md glass-gold rounded-[2rem] p-5 sm:p-6 border-2 border-amber-400/50 animate-pop shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
            <Hand className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-xl font-extrabold text-gold-gradient leading-tight">
              {tr('ತಂಡದ ಪ್ಯಾಡಲ್', 'Team Owner Paddle')}
            </h3>
            <p className="text-[11px] text-slate-300 font-semibold">
              {tr('ನಿಮ್ಮ ಫೋನ್‌ನಿಂದಲೇ ಲೈವ್ ಬಿಡ್ ವಿನಂತಿಸಿ!', 'Raise your paddle live from your phone!')}
            </p>
          </div>
        </div>

        {!unlockedTeam ? (
          <form onSubmit={handleUnlock} className="space-y-3 mt-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {tr('ನಿಮ್ಮ ತಂಡವನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'Select Your Team')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {teams.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedTeamId(t.id)
                      setError('')
                    }}
                    className={`p-2.5 rounded-xl border-2 text-left text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
                      selectedTeamId === t.id
                        ? 'scale-[1.02] text-white shadow'
                        : 'bg-[#040e29] border-white/15 text-slate-300 hover:border-amber-400/40'
                    }`}
                    style={{
                      borderColor: selectedTeamId === t.id ? t.color : undefined,
                      backgroundColor: selectedTeamId === t.id ? `${t.color}30` : undefined,
                    }}
                  >
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                    <span className="truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                <Lock className="w-3 h-3 inline mr-1 text-amber-300" />
                {tr('4-ಅಂಕಿಯ ತಂಡದ ಪಿನ್ ನಮೂದಿಸಿ', 'Enter 4-Digit Team PIN')}
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(normalizePin(e.target.value))
                  setError('')
                }}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-xl bg-[#040e29] border border-amber-400/40 focus:border-amber-400 text-center text-2xl font-black tracking-[0.4em] text-amber-300 outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/18 border border-rose-400/40 px-3 py-2 text-xs text-rose-200 font-bold flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedTeamId || pinInput.length < 4}
              className="btn-gold w-full py-3 rounded-xl font-black text-sm cursor-pointer disabled:opacity-40"
            >
              {tr('ಪ್ಯಾಡಲ್ ಅನ್‌ಲಾಕ್ ಮಾಡಿ', 'Unlock Paddle')}
            </button>
          </form>
        ) : (
          <div className="space-y-4 mt-3">
            {/* Active Team Badge */}
            <div
              className="rounded-2xl p-3.5 border-2 flex items-center justify-between gap-2"
              style={{ borderColor: unlockedTeam.color, backgroundColor: `${unlockedTeam.color}22` }}
            >
              <div>
                <div className="font-display text-lg font-extrabold text-white">{unlockedTeam.name}</div>
                <div className="text-[11px] font-bold text-amber-200">
                  {tr('ಉಳಿದ ಪರ್ಸ್:', 'Purse Left:')} ₹{unlockedStats.remainingPurse.toLocaleString('en-IN')} •{' '}
                  {unlockedStats.boughtCount}/{unlockedTeam.maxPlayers}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUnlockedTeamId('')
                  setPinInput('')
                }}
                className="p-2 rounded-lg bg-black/30 hover:bg-black/50 text-slate-200 cursor-pointer"
                title={tr('ತಂಡ ಬದಲಾಯಿಸಿ', 'Switch Team')}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Current Stage Snapshot */}
            {!currentPlayer ? (
              <div className="rounded-2xl bg-[#040e29] border border-white/12 p-6 text-center text-sm font-bold text-slate-300">
                {tr('ಸದ್ಯಕ್ಕೆ ಯಾವುದೇ ಆಟಗಾರ ವೇದಿಕೆಯಲ್ಲಿ ಇಲ್ಲ.', 'Waiting for a player on stage...')}
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#040e29] border border-white/15 p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-black text-amber-300">{currentPlayer.reg_code}</div>
                    <div className="text-sm font-extrabold text-white truncate">{currentPlayer.full_name}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-400 font-bold">
                      {isLeading ? tr('ನೀವು ಮುನ್ನಡೆ!', 'YOU LEAD!') : tr('ಪ್ರಸ್ತುತ ಬಿಡ್', 'Current Bid')}
                    </div>
                    <div className={`font-display text-2xl font-black ${isLeading ? 'text-emerald-300' : 'text-amber-300'}`}>
                      ₹{Number(currentBid).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Big Tactile Paddle Buttons */}
                {!hasAnyBid ? (
                  <button
                    type="button"
                    onClick={() => sendRequest(basePrice)}
                    className="btn-gold w-full py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform shadow-xl"
                  >
                    <Hand className="w-5 h-5" />
                    <span>
                      {tr(`ಆರಂಭಿಕ ಬಿಡ್: ₹${basePrice.toLocaleString('en-IN')}`, `OPEN AT ₹${basePrice.toLocaleString('en-IN')}`)}
                    </span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {[500, 1000, 2000, 5000].map((inc) => (
                      <button
                        key={inc}
                        type="button"
                        onClick={() => sendRequest(currentBid + inc)}
                        className="py-4 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 hover:brightness-110 active:scale-95 transition-transform text-slate-950 font-black text-base shadow-lg cursor-pointer"
                      >
                        +₹{inc.toLocaleString('en-IN')}
                        <div className="text-[10px] font-extrabold opacity-80">
                          → ₹{(currentBid + inc).toLocaleString('en-IN')}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Exact Amount Request */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    sendRequest(exactInput)
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="number"
                    min={hasAnyBid ? currentBid + 50 : basePrice}
                    step={50}
                    value={exactInput}
                    onChange={(e) => {
                      setExactInput(e.target.value)
                      setError('')
                    }}
                    placeholder={tr('ನಿಖರ ಮೊತ್ತ (ಉದಾ: 7500)', 'Exact bid (e.g. 7500)')}
                    className="flex-1 px-3 py-2.5 rounded-xl bg-[#040e29] border border-white/15 focus:border-amber-400 text-sm font-bold text-white outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!exactInput}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{tr('ಕಳುಹಿಸಿ', 'Send')}</span>
                  </button>
                </form>

                {sentFlash && (
                  <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-3 py-2 text-xs text-emerald-200 font-black flex items-center justify-center gap-1.5 animate-pop">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{tr(`${sentFlash} ವಿನಂತಿ ಸಂಘಟಕರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ!`, `Sent ${sentFlash} request to Operator!`)}</span>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-rose-500/18 border border-rose-400/40 px-3 py-2 text-xs text-rose-200 font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <p className="text-[10px] text-center text-slate-400">
                  {tr(
                    'ಸಂಘಟಕರು ನಿಮ್ಮ ಪ್ಯಾಡಲ್ ವಿನಂತಿಯನ್ನು ಒಪ್ಪಿದ ತಕ್ಷಣ ಲೈವ್ ವೇದಿಕೆಯಲ್ಲಿ ಅಪ್‌ಡೇಟ್ ಆಗುತ್ತದೆ.',
                    'The operator sees your request instantly and approves it with 1 tap.'
                  )}
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
