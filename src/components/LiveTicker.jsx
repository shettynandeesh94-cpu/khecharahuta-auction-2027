import { useMemo } from 'react'
import { Flame, Trophy } from 'lucide-react'
import { TOURNAMENT } from '../config'
import { useLang } from '../context/LanguageContext'

export default function LiveTicker({ players = [], teams = [], results = {} }) {
  const { tr } = useLang()

  const items = useMemo(() => {
    const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]))
    const sold = players
      .filter((p) => results[p.id]?.status === 'sold')
      .map((p) => ({
        id: p.id,
        name: p.full_name,
        code: p.reg_code,
        amount: Number(results[p.id].amount || 0),
        teamName: teamMap[results[p.id].teamId]?.name || 'Team',
        at: results[p.id].at || '',
      }))

    const topBid = [...sold].sort((a, b) => b.amount - a.amount)[0]
    const totalSpent = sold.reduce((s, x) => s + x.amount, 0)
    const unsoldCount = players.filter((p) => results[p.id]?.status === 'unsold').length
    const remainingCount = Math.max(0, players.length - sold.length - unsoldCount)

    const list = [
      {
        key: 'brand',
        type: 'live',
        text: `${tr(TOURNAMENT.title, TOURNAMENT.titleEn)} ${TOURNAMENT.year} — ${tr('ಲೈವ್ ಹರಾಜು ಪ್ರಸಾರ', 'LIVE AUCTION BROADCAST')}`,
      },
      {
        key: 'summary',
        type: 'stat',
        text: tr(
          `ಮಾರಾಟ: ${sold.length}  •  ಹರಾಜಾಗಲಿಲ್ಲ: ${unsoldCount}  •  ಬಾಕಿ: ${remainingCount}  •  ಒಟ್ಟು ವೆಚ್ಚ: ₹${totalSpent.toLocaleString('en-IN')}`,
          `SOLD: ${sold.length}  •  UNSOLD: ${unsoldCount}  •  LEFT: ${remainingCount}  •  TOTAL SPEND: ₹${totalSpent.toLocaleString('en-IN')}`
        ),
      },
    ]

    if (topBid) {
      list.push({
        key: 'top',
        type: 'hot',
        text: tr(
          `ಅತಿ ಹೆಚ್ಚು ಬಿಡ್: ${topBid.name} → ${topBid.teamName} (₹${topBid.amount.toLocaleString('en-IN')})`,
          `HIGHEST BID: ${topBid.name} → ${topBid.teamName} (₹${topBid.amount.toLocaleString('en-IN')})`
        ),
      })
    }

    const recent = [...sold]
      .sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0))
      .slice(0, 6)

    for (const s of recent) {
      list.push({
        key: `sold-${s.id}`,
        type: 'sold',
        text: `${s.name} → ${s.teamName} • ₹${s.amount.toLocaleString('en-IN')}`,
      })
    }

    return list
  }, [players, teams, results, tr])

  const renderGroup = (prefix) =>
    items.map((item) => (
      <span
        key={`${prefix}-${item.key}`}
        className="inline-flex items-center gap-2 mx-6 text-xs sm:text-[13px] font-extrabold tracking-wide"
      >
        {item.type === 'live' && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
            LIVE
          </span>
        )}
        {item.type === 'hot' && <Flame className="w-3.5 h-3.5 text-amber-400" />}
        {item.type === 'sold' && <Trophy className="w-3.5 h-3.5 text-emerald-400" />}
        <span
          className={
            item.type === 'hot'
              ? 'text-amber-300'
              : item.type === 'sold'
              ? 'text-emerald-200'
              : item.type === 'stat'
              ? 'text-blue-200'
              : 'text-white'
          }
        >
          {item.text}
        </span>
        <span className="text-amber-400/50 ml-3">◆</span>
      </span>
    ))

  return (
    <div className="fixed bottom-0 inset-x-0 z-30 h-10 bg-gradient-to-r from-[#02081a] via-[#091c4d] to-[#02081a] border-t border-amber-400/45 overflow-hidden flex items-center no-print shadow-[0_-8px_28px_rgba(0,0,0,0.6)]">
      <div className="ticker-track">
        {renderGroup('a')}
        {renderGroup('b')}
      </div>
    </div>
  )
}
