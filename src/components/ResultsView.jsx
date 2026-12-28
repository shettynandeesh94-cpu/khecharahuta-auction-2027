import { useState } from 'react'
import { Download, Printer, Trophy, RotateCcw, IndianRupee, ImageDown, Images, Film } from 'lucide-react'
import { TOURNAMENT, getPositionLabel } from '../config'
import { useLang } from '../context/LanguageContext'
import { exportAuctionResultsCSV } from '../lib/exportCsv'
import { downloadSoldPosterPNG } from '../lib/soldPoster'
import { downloadTeamSquadPosterPNG, downloadAllTeamPostersPNG } from '../lib/teamSquadPoster'
import HighlightReelModal from './HighlightReelModal'

export default function ResultsView({ players, teams, results, teamStats, onResetAuction }) {
  const { lang, tr } = useLang()
  const [downloadingAll, setDownloadingAll] = useState(false)
  const [reelOpen, setReelOpen] = useState(false)

  const soldEntries = players
    .filter((p) => results[p.id]?.status === 'sold')
    .map((p) => ({
      ...p,
      amount: results[p.id].amount,
      team: teams.find((t) => t.id === results[p.id].teamId),
    }))
    .sort((a, b) => b.amount - a.amount)

  const unsoldPlayers = players.filter((p) => results[p.id]?.status === 'unsold')
  const totalSpent = soldEntries.reduce((sum, e) => sum + Number(e.amount || 0), 0)

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            {tr('ಅಂತಿಮ ಬಿಡ್ಡಿಂಗ್ ಫಲಿತಾಂಶ', 'Auction Summary & Results')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            {tr('ತಂಡವಾರು ಆಟಗಾರರ ಪಟ್ಟಿ, ಅತಿ ಹೆಚ್ಚು ಬಿಡ್ ಮತ್ತು ₹100/- ಮರುಪಾವತಿ ಪಟ್ಟಿ.', 'Final team squads, top bids, and ₹100/- refund list for unsold players.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={soldEntries.length === 0 && teams.length === 0}
            onClick={() => setReelOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-500 hover:brightness-110 text-xs font-black text-white cursor-pointer disabled:opacity-50 shadow-lg"
          >
            <Film className="w-4 h-4" />
            <span>{tr('ಹೈಲೈಟ್ ಸ್ಲೈಡ್‌ಶೋ ಪ್ಲೇ', 'Play Highlight Reel')}</span>
          </button>

          <button
            type="button"
            disabled={teams.length === 0 || downloadingAll}
            onClick={async () => {
              setDownloadingAll(true)
              try {
                await downloadAllTeamPostersPNG({
                  teams,
                  soldEntries,
                  teamStats,
                  tournament: TOURNAMENT,
                  lang,
                })
              } finally {
                setDownloadingAll(false)
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-black text-slate-950 cursor-pointer disabled:opacity-50 shadow"
          >
            <Images className="w-4 h-4" />
            <span>
              {downloadingAll
                ? tr('ರಚಿಸಲಾಗುತ್ತಿದೆ...', 'Generating...')
                : tr('ಎಲ್ಲಾ ತಂಡದ ಪೋಸ್ಟರ್', 'Download ALL Team Posters')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => exportAuctionResultsCSV(players, teams, results, lang)}
            disabled={players.length === 0}
            className="btn-gold inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{tr('CSV ಡೌನ್‌ಲೋಡ್', 'Export CSV')}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{tr('ಮುದ್ರಿಸಿ', 'Print')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  tr(
                    'ಲೋಕಲ್ ಬಿಡ್ಡಿಂಗ್ ಫಲಿತಾಂಶಗಳನ್ನು ಮರುಹೊಂದಿಸಬೇಕೇ? (Supabase ನೋಂದಣಿ ಡೇಟಾಗೆ ಯಾವುದೇ ಹಾನಿ ಆಗುವುದಿಲ್ಲ.)',
                    'Reset local auction results? (Your Supabase registration database is NEVER affected.)'
                  )
                )
              ) {
                onResetAuction()
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/35 text-xs font-bold text-rose-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tr('ಮರುಹೊಂದಿಸಿ', 'Reset')}</span>
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: tr('ಮಾರಾಟವಾದ ಆಟಗಾರರು', 'Players Sold'), value: soldEntries.length, cls: 'text-emerald-300' },
          { label: tr('ಹರಾಜಾಗದ ಆಟಗಾರರು', 'Players Unsold'), value: unsoldPlayers.length, cls: 'text-rose-300' },
          { label: tr('ಒಟ್ಟು ಬಿಡ್ ಮೊತ್ತ', 'Total Bid Value'), value: `₹${totalSpent.toLocaleString('en-IN')}`, cls: 'text-amber-300' },
          { label: tr('ಮರುಪಾವತಿ ಬಾಕಿ (₹100×)', 'Total Refund Due'), value: `₹${unsoldPlayers.length * 100}`, cls: 'text-sky-300' },
        ].map((s) => (
          <div key={s.label} className="glass-panel rounded-2xl p-4 text-center">
            <div className={`font-display text-3xl font-extrabold ${s.cls}`}>{s.value}</div>
            <div className="text-xs text-slate-400 font-semibold mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Top 5 Highest Bids */}
      {soldEntries.length > 0 && (
        <div className="glass-gold rounded-3xl p-5">
          <h3 className="font-display text-xl font-extrabold text-amber-300 flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5" />
            <span>{tr('ಅತಿ ಹೆಚ್ಚು ಬಿಡ್ ಪಡೆದ ಆಟಗಾರರು (Top 5)', 'Top 5 Highest Bids')}</span>
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {soldEntries.slice(0, 5).map((e, i) => (
              <div key={e.id} className="rounded-2xl bg-[#040e29] border border-amber-400/35 p-3.5 text-center">
                <div className="text-xs font-black text-amber-400 mb-1">#{i + 1}</div>
                <div className="font-extrabold text-white text-sm truncate">{e.full_name}</div>
                <div className="text-[11px] text-slate-400 truncate">{e.team?.name || '-'}</div>
                <div className="font-display text-2xl font-black text-emerald-300 mt-1">
                  ₹{e.amount.toLocaleString('en-IN')}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadSoldPosterPNG({
                      player: e,
                      team: e.team,
                      amount: e.amount,
                      tournament: TOURNAMENT,
                      lang,
                    })
                  }
                  className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/18 hover:bg-amber-400/35 border border-amber-400/40 text-[10px] font-bold text-amber-200 cursor-pointer no-print"
                >
                  <ImageDown className="w-3 h-3" />
                  <span>{tr('SOLD ಪೋಸ್ಟರ್', 'SOLD Card')}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Team-by-Team Final Squads */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {teams.map((team) => {
          const st = teamStats[team.id] || { remainingPurse: team.purse, spent: 0, boughtCount: 0 }
          const squad = soldEntries.filter((e) => e.team?.id === team.id)
          return (
            <div key={team.id} className="glass-panel rounded-2xl p-4 border-t-4" style={{ borderTopColor: team.color }}>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h4 className="font-display text-lg font-extrabold text-white">{team.name}</h4>
                  <div className="text-[11px] text-slate-400">
                    {st.boughtCount}/{team.maxPlayers} • {tr(`ಉಳಿದ: ₹${st.remainingPurse}`, `Left: ₹${st.remainingPurse}`)}
                  </div>
                </div>
                <span className="text-xs font-extrabold text-amber-300">₹{st.spent}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadTeamSquadPosterPNG({
                    team,
                    squadEntries: squad,
                    stats: st,
                    tournament: TOURNAMENT,
                    lang,
                  })
                }
                className="w-full mb-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/30 border border-amber-400/40 text-[11px] font-extrabold text-amber-200 inline-flex items-center justify-center gap-1.5 cursor-pointer no-print"
              >
                <ImageDown className="w-3.5 h-3.5" />
                <span>{tr('ತಂಡದ ಪೋಸ್ಟರ್ (1080×1350)', 'Squad Poster (PNG)')}</span>
              </button>
              <div className="space-y-1.5">
                {squad.length === 0 ? (
                  <div className="text-xs text-slate-500 italic py-2">{tr('ಯಾವುದೇ ಆಟಗಾರರಿಲ್ಲ', 'No players')}</div>
                ) : (
                  squad.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white/5">
                      <span className="truncate font-bold text-white">
                        {p.reg_code} • {p.full_name}
                      </span>
                      <span className="font-extrabold text-emerald-300 shrink-0 ml-2">₹{p.amount}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Unsold Refund List */}
      {unsoldPlayers.length > 0 && (
        <div className="glass-panel rounded-3xl p-5 border border-sky-400/35">
          <h3 className="font-display text-xl font-extrabold text-sky-300 flex items-center gap-2 mb-3">
            <IndianRupee className="w-5 h-5" />
            <span>{tr(`ಹರಾಜಾಗದ ಆಟಗಾರರ ಮರುಪಾವತಿ ಪಟ್ಟಿ (₹100/-)`, `Unsold Refund List (₹100/- Each)`)}</span>
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {unsoldPlayers.map((p) => (
              <div key={p.id} className="rounded-xl bg-[#040e29] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-extrabold text-white truncate">{p.full_name}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {p.reg_code} • {getPositionLabel(p.position, lang)} • {p.village}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-extrabold shrink-0">₹100</span>
              </div>
            ))}
          </div>
        </div>
      )}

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
