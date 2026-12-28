import { useMemo } from 'react'
import { BarChart3, CheckCircle2 } from 'lucide-react'
import { useLang } from '../context/LanguageContext'

const POLL_BUCKETS = [
  { id: 'b1', max: 3000, kn: '< ₹3,000', en: '< ₹3K', color: '#38bdf8' },
  { id: 'b2', min: 3000, max: 6000, kn: '₹3K – ₹6K', en: '₹3K – 6K', color: '#a78bfa' },
  { id: 'b3', min: 6000, max: 10000, kn: '₹6K – ₹10K', en: '₹6K – 10K', color: '#fbbf24' },
  { id: 'b4', min: 10000, kn: '₹10,000+', en: '₹10K+', color: '#fb7185' },
]

function getWinningBucketId(amount) {
  const n = Number(amount || 0)
  if (n < 3000) return 'b1'
  if (n < 6000) return 'b2'
  if (n < 10000) return 'b3'
  return 'b4'
}

/**
 * #3 Live Crowd Price Prediction Game ("Guess the Final Bid!")
 * Viewers tap once per player; live percentage bars update across all screens!
 */
export default function CrowdPollWidget({
  playerId,
  votesByBucket = {},
  myVote = '',
  soldAmount = null,
  canVote = false,
  onVote,
}) {
  const { tr } = useLang()

  const totalVotes = useMemo(
    () => POLL_BUCKETS.reduce((sum, b) => sum + Number(votesByBucket[b.id] || 0), 0),
    [votesByBucket]
  )
  const winningBucketId = soldAmount != null ? getWinningBucketId(soldAmount) : null

  if (!playerId) return null

  return (
    <div className="rounded-2xl bg-[#040d28]/80 border border-amber-400/25 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
          <BarChart3 className="w-4 h-4 text-amber-300" />
          <span>
            {canVote
              ? tr('ಅಂತಿಮ ಬಿಡ್ ಊಹಿಸಿ!', 'Guess the Final Bid!')
              : tr('ವೀಕ್ಷಕರ ಅಂದಾಜು (Live Poll)', 'Crowd Prediction Poll')}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-white/8 text-[10px] font-black text-slate-300">
          {totalVotes} {tr('ಮತಗಳು', totalVotes === 1 ? 'vote' : 'votes')}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {POLL_BUCKETS.map((b) => {
          const count = Number(votesByBucket[b.id] || 0)
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
          const isMine = myVote === b.id
          const isWinner = winningBucketId === b.id
          const locked = !canVote || Boolean(myVote) || winningBucketId !== null

          return (
            <button
              key={b.id}
              type="button"
              disabled={locked}
              onClick={() => onVote?.(b.id)}
              className={`relative overflow-hidden rounded-xl border p-2.5 text-left transition-all ${
                locked ? 'cursor-default' : 'cursor-pointer hover:scale-[1.03] active:scale-95'
              } ${
                isWinner
                  ? 'border-emerald-400 bg-emerald-500/20'
                  : isMine
                  ? 'border-amber-400 bg-amber-400/15'
                  : 'border-white/15 bg-white/5'
              }`}
            >
              {/* Animated percentage fill bar */}
              <div
                className="absolute inset-y-0 left-0 opacity-28 transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  backgroundColor: isWinner ? '#10b981' : b.color,
                }}
              />
              <div className="relative z-10 flex items-center justify-between gap-1">
                <span className="text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
                  {tr(b.kn, b.en)}
                </span>
                {(isMine || isWinner) && (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${isWinner ? 'text-emerald-300' : 'text-amber-300'}`}
                  />
                )}
              </div>
              <div className="relative z-10 flex items-center justify-between text-[10px] font-bold text-slate-300 mt-1">
                <span>{pct}%</span>
                <span>{count}</span>
              </div>
            </button>
          )
        })}
      </div>

      {canVote && myVote && winningBucketId === null && (
        <div className="text-[10px] text-emerald-300 font-bold mt-2 text-center">
          {tr('ನಿಮ್ಮ ಮತ ದಾಖಲಾಗಿದೆ! ಫಲಿತಾಂಶ ಲೈವ್ ಆಗಿ ಬದಲಾಗುತ್ತದೆ.', 'Vote counted! Bars update live as everyone votes.')}
        </div>
      )}
    </div>
  )
}
