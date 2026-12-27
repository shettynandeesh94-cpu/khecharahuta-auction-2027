import { useMemo, useState } from 'react'
import { Search, Gavel, RotateCcw } from 'lucide-react'
import { POSITIONS, getPositionLabel } from '../config'
import { useLang } from '../context/LanguageContext'

export default function QueueView({ players, teams, results, onSendToStage, onReAuctionUnsold }) {
  const { lang, tr } = useLang()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL') // ALL | PENDING | SOLD | UNSOLD
  const [posFilter, setPosFilter] = useState('ALL')

  const teamMap = useMemo(() => Object.fromEntries(teams.map((t) => [t.id, t])), [teams])
  const unsoldCount = players.filter((p) => results[p.id]?.status === 'unsold').length

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return players.filter((p) => {
      const r = results[p.id]
      const matchQ =
        !q ||
        String(p.full_name || '').toLowerCase().includes(q) ||
        String(p.reg_code || '').toLowerCase().includes(q) ||
        String(p.village || '').toLowerCase().includes(q)
      const matchStatus =
        filter === 'ALL' ||
        (filter === 'PENDING' && !r) ||
        (filter === 'SOLD' && r?.status === 'sold') ||
        (filter === 'UNSOLD' && r?.status === 'unsold')
      const matchPos = posFilter === 'ALL' || p.position === posFilter
      return matchQ && matchStatus && matchPos
    })
  }, [players, results, search, filter, posFilter])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            {tr('ಆಟಗಾರರ ಬಿಡ್ಡಿಂಗ್ ಸರತಿ', 'Player Auction Queue')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            {tr('ಯಾವುದೇ ಆಟಗಾರರನ್ನು ತಕ್ಷಣ ವೇದಿಕೆಗೆ ತನ್ನಿ ಅಥವಾ ಹರಾಜಾಗದವರನ್ನು ಮರು ಹರಾಜು ಮಾಡಿ.', 'Send any player to the live stage or bring unsold players back for Round 2.')}
          </p>
        </div>

        {unsoldCount > 0 && (
          <button
            type="button"
            onClick={onReAuctionUnsold}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              {tr(`ಹರಾಜಾಗದವರ ಮರು ಹರಾಜು (${unsoldCount})`, `Re-Auction Unsold (${unsoldCount})`)}
            </span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('ಹೆಸರು, ಕೋಡ್, ಊರು ಹುಡುಕಿ...', 'Search name, code, village...')}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#040e29] border border-white/15 focus:border-amber-400 text-sm text-white outline-none"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-[#040e29] border border-white/15 text-xs sm:text-sm font-bold text-white"
        >
          <option value="ALL">{tr('ಎಲ್ಲಾ ಆಟಗಾರರು', 'All Players')}</option>
          <option value="PENDING">{tr('ಬಾಕಿ ಇರುವವರು', 'Waiting')}</option>
          <option value="SOLD">{tr('ಮಾರಾಟವಾದವರು', 'Sold')}</option>
          <option value="UNSOLD">{tr('ಹರಾಜಾಗದವರು', 'Unsold')}</option>
        </select>

        <select
          value={posFilter}
          onChange={(e) => setPosFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-[#040e29] border border-white/15 text-xs sm:text-sm font-bold text-white"
        >
          <option value="ALL">{tr('ಎಲ್ಲಾ ಸ್ಥಾನಗಳು', 'All Positions')}</option>
          {POSITIONS.map((p) => (
            <option key={p.value} value={p.value}>
              {tr(p.short, p.shortEn)}
            </option>
          ))}
        </select>
      </div>

      {/* Cards Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filtered.map((p) => {
          const r = results[p.id]
          const team = r?.teamId ? teamMap[r.teamId] : null
          return (
            <div key={p.id} className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[11px]">
                  {p.reg_code}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    !r
                      ? 'bg-blue-500/15 text-blue-200 border-blue-400/30'
                      : r.status === 'sold'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                  }`}
                >
                  {!r
                    ? tr('ಬಾಕಿ', 'Waiting')
                    : r.status === 'sold'
                    ? tr('ಮಾರಾಟ', 'SOLD')
                    : tr('ಹರಾಜಾಗಲಿಲ್ಲ', 'UNSOLD')}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden border border-amber-400/40 bg-blue-950 flex items-center justify-center shrink-0">
                  {p.photo_url ? (
                    <img src={p.photo_url} alt={p.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-display text-2xl font-extrabold text-amber-300">
                      {String(p.full_name || 'P').charAt(0)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-white truncate">{p.full_name}</div>
                  <div className="text-[11px] text-amber-200 font-bold truncate">
                    {getPositionLabel(p.position, lang)}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {p.village} • {p.age}
                  </div>
                </div>
              </div>

              {r?.status === 'sold' && (
                <div className="text-xs px-3 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-400/25 flex items-center justify-between">
                  <span className="font-bold text-white truncate">{team?.name || '-'}</span>
                  <span className="font-extrabold text-emerald-300">₹{r.amount}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => onSendToStage(p.id)}
                className="mt-auto w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/8 hover:bg-amber-400 hover:text-slate-950 border border-white/15 text-xs font-extrabold text-white transition-colors cursor-pointer"
              >
                <Gavel className="w-3.5 h-3.5" />
                <span>{tr('ವೇದಿಕೆಗೆ ತನ್ನಿ', 'Send to Stage')}</span>
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
