import { useState } from 'react'
import { Plus, Trash2, Edit3, Check, X, Users, Wallet, KeyRound } from 'lucide-react'
import { TEAM_COLORS, getPositionLabel } from '../config'
import { useLang } from '../context/LanguageContext'
import { getDefaultPin, normalizePin } from '../lib/pinHash'

export default function TeamsView({ teams, players, results, teamStats, onAddTeam, onUpdateTeam, onDeleteTeam, onReplaceAllTeams }) {
  const { lang, tr } = useLang()
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState({ name: '', owner: '', purse: 50000, maxPlayers: 8, pin: '1111', color: '#f59e0b' })
  const [adding, setAdding] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkDraft, setBulkDraft] = useState([])

  const startEdit = (team, idx = 0) => {
    setEditingId(team.id)
    setDraft({
      name: team.name,
      owner: team.owner || '',
      purse: team.purse,
      maxPlayers: team.maxPlayers,
      pin: team.pin || getDefaultPin(team.id, idx),
      color: team.color,
    })
  }

  const saveEdit = (e) => {
    e.preventDefault()
    if (!draft.name.trim()) return
    const cleanPin = normalizePin(draft.pin)
    onUpdateTeam(editingId, {
      ...draft,
      name: draft.name.trim(),
      owner: draft.owner.trim(),
      purse: Number(draft.purse) || 50000,
      maxPlayers: Math.max(1, Number(draft.maxPlayers) || 8),
      pin: cleanPin.length >= 4 ? cleanPin : getDefaultPin(editingId, 0),
    })
    setEditingId(null)
  }

  const submitAdd = (e) => {
    e.preventDefault()
    if (!draft.name.trim()) return
    const newId = `team-${Date.now()}`
    const cleanPin = normalizePin(draft.pin)
    onAddTeam({
      id: newId,
      name: draft.name.trim(),
      owner: draft.owner.trim(),
      purse: Number(draft.purse) || 50000,
      maxPlayers: Math.max(1, Number(draft.maxPlayers) || 8),
      pin: cleanPin.length >= 4 ? cleanPin : getDefaultPin(newId, teams.length),
      color: draft.color,
    })
    setDraft({ name: '', owner: '', purse: 50000, maxPlayers: 8, pin: getDefaultPin('', teams.length + 1), color: TEAM_COLORS[teams.length % TEAM_COLORS.length].hex })
    setAdding(false)
  }

  const openBulkRename = () => {
    setBulkDraft(teams.map((t, idx) => ({ ...t, pin: t.pin || getDefaultPin(t.id, idx) })))
    setBulkOpen(true)
  }

  const saveBulkRename = (e) => {
    e.preventDefault()
    onReplaceAllTeams(
      bulkDraft.map((t, i) => {
        const cleanPin = normalizePin(t.pin)
        return {
          ...t,
          name: String(t.name || `Team ${i + 1}`).trim() || `Team ${i + 1}`,
          owner: String(t.owner || '').trim(),
          purse: Math.max(500, Number(t.purse) || 50000),
          maxPlayers: Math.max(1, Number(t.maxPlayers) || 8),
          pin: cleanPin.length >= 4 ? cleanPin : getDefaultPin(t.id, i),
        }
      })
    )
    setBulkOpen(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            {tr('ತಂಡಗಳು & ಪರ್ಸ್ ನಿರ್ವಹಣೆ', 'Teams & Purse Management')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            {tr('ತಂಡದ ಹೆಸರು, ಮಾಲೀಕರು, ಬಜೆಟ್ ಮತ್ತು ಆಟಗಾರರ ಮಿತಿಯನ್ನು ಇಲ್ಲಿ ಬದಲಾಯಿಸಿ.', 'Customize team names, owners, budgets, and max squad size.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openBulkRename}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600/80 hover:bg-blue-500 border border-blue-400/40 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>{tr('ಎಲ್ಲಾ ತಂಡಗಳ ಹೆಸರು ಬದಲಾಯಿಸಿ', 'Rename All Teams')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDraft({
                name: '',
                owner: '',
                purse: 50000,
                maxPlayers: 8,
                pin: getDefaultPin('', teams.length),
                color: TEAM_COLORS[teams.length % TEAM_COLORS.length].hex,
              })
              setAdding(true)
            }}
            className="btn-gold inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{tr('ಹೊಸ ತಂಡ ಸೇರಿಸಿ', 'Add Team')}</span>
          </button>
        </div>
      </div>

      {/* Bulk Quick Rename All Teams Form */}
      {bulkOpen && (
        <form onSubmit={saveBulkRename} className="glass-gold rounded-3xl p-5 space-y-3 animate-pop">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-amber-300">
              {tr('ನಿಮ್ಮ ಸ್ವಂತ ತಂಡದ ಹೆಸರುಗಳನ್ನು ನಮೂದಿಸಿ', 'Enter Your Custom Team Names')}
            </h3>
            <button type="button" onClick={() => setBulkOpen(false)} className="p-1.5 rounded-lg bg-white/10 text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {bulkDraft.map((t, idx) => (
              <div key={t.id} className="rounded-2xl bg-[#040e29] border border-white/12 p-3 grid grid-cols-12 gap-2 items-center">
                <span className="col-span-1 w-3.5 h-8 rounded-full" style={{ backgroundColor: t.color }} />
                <input
                  required
                  value={t.name}
                  onChange={(e) =>
                    setBulkDraft((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                    )
                  }
                  placeholder={`Team ${idx + 1}`}
                  className="col-span-4 px-2.5 py-2 rounded-lg bg-slate-950/80 border border-white/15 focus:border-amber-400 text-xs font-bold text-white outline-none"
                />
                <input
                  type="number"
                  min={500}
                  value={t.purse}
                  onChange={(e) =>
                    setBulkDraft((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, purse: e.target.value } : item))
                    )
                  }
                  placeholder="50000"
                  title={tr('ಪರ್ಸ್ (₹)', 'Purse (₹)')}
                  className="col-span-3 px-2 py-2 rounded-lg bg-slate-950/80 border border-white/15 focus:border-amber-400 text-xs font-bold text-amber-300 outline-none"
                />
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={t.maxPlayers}
                  onChange={(e) =>
                    setBulkDraft((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, maxPlayers: e.target.value } : item))
                    )
                  }
                  title={tr('ಗರಿಷ್ಠ ಆಟಗಾರರು', 'Max Squad')}
                  className="col-span-2 px-1.5 py-2 rounded-lg bg-slate-950/80 border border-white/15 focus:border-amber-400 text-xs font-bold text-white outline-none text-center"
                />
                <input
                  inputMode="numeric"
                  maxLength={6}
                  value={t.pin || ''}
                  onChange={(e) =>
                    setBulkDraft((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, pin: normalizePin(e.target.value) } : item))
                    )
                  }
                  placeholder="PIN"
                  title={tr('ಪ್ಯಾಡಲ್ 4-ಅಂಕಿ ಪಿನ್', 'Owner Paddle 4-digit PIN')}
                  className="col-span-2 px-1.5 py-2 rounded-lg bg-slate-950/80 border border-amber-400/35 focus:border-amber-400 text-xs font-black text-emerald-300 outline-none text-center"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setBulkOpen(false)} className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer">
              {tr('ರದ್ದುಮಾಡಿ', 'Cancel')}
            </button>
            <button type="submit" className="btn-gold px-6 py-2 rounded-xl text-xs font-extrabold cursor-pointer">
              {tr('ಎಲ್ಲಾ ಉಳಿಸಿ', 'Save All Teams')}
            </button>
          </div>
        </form>
      )}

      {/* Add Team Form */}
      {adding && (
        <form onSubmit={submitAdd} className="glass-gold rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end animate-pop">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">{tr('ತಂಡದ ಹೆಸರು *', 'Team Name *')}</label>
            <input
              required
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder={tr('ಉದಾ: ಬಿಲ್ಲಾಡಿ ಟೈಗರ್ಸ್', 'e.g. Billadi Tigers')}
              className="w-full px-3 py-2 rounded-xl bg-[#040e29] border border-white/15 text-sm text-white outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">{tr('ಮಾಲೀಕರು / ನಾಯಕ', 'Owner / Captain')}</label>
            <input
              value={draft.owner}
              onChange={(e) => setDraft((d) => ({ ...d, owner: e.target.value }))}
              placeholder={tr('ಹೆಸರು', 'Name')}
              className="w-full px-3 py-2 rounded-xl bg-[#040e29] border border-white/15 text-sm text-white outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">{tr('ಒಟ್ಟು ಪರ್ಸ್ (₹)', 'Total Purse (₹)')}</label>
            <input
              type="number"
              min={500}
              value={draft.purse}
              onChange={(e) => setDraft((d) => ({ ...d, purse: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#040e29] border border-white/15 text-sm text-white outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">{tr('ಗರಿಷ್ಠ ಆಟಗಾರರು', 'Max Squad')}</label>
            <input
              type="number"
              min={1}
              max={20}
              value={draft.maxPlayers}
              onChange={(e) => setDraft((d) => ({ ...d, maxPlayers: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#040e29] border border-white/15 text-sm text-white outline-none focus:border-amber-400"
            />
          </div>
          <div className="flex items-center gap-2">
            <button type="submit" className="btn-gold flex-1 py-2 rounded-xl text-xs font-extrabold cursor-pointer">
              {tr('ಸೇರಿಸಿ', 'Save')}
            </button>
            <button type="button" onClick={() => setAdding(false)} className="p-2 rounded-xl bg-white/10 text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="sm:col-span-2 lg:col-span-5 flex items-center gap-2">
            <span className="text-[11px] text-slate-400 font-bold">{tr('ಬಣ್ಣ:', 'Color:')}</span>
            {TEAM_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, color: c.hex }))}
                className={`w-6 h-6 rounded-full cursor-pointer border-2 ${draft.color === c.hex ? 'border-white scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </form>
      )}

      {/* Teams Grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {teams.map((team, idx) => {
          const st = teamStats[team.id] || { remainingPurse: team.purse, spent: 0, boughtCount: 0, maxSafeBid: team.purse }
          const squad = players.filter((p) => results[p.id]?.status === 'sold' && results[p.id]?.teamId === team.id)
          const pct = Math.max(0, Math.min(100, (st.remainingPurse / Math.max(1, team.purse)) * 100))
          const teamPin = team.pin || getDefaultPin(team.id, idx)

          return (
            <div
              key={team.id}
              className="glass-panel rounded-3xl p-5 border-2 flex flex-col"
              style={{ borderColor: `${team.color}55` }}
            >
              {editingId === team.id ? (
                <form onSubmit={saveEdit} className="space-y-3">
                  <input
                    required
                    value={draft.name}
                    onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#040e29] border border-amber-400 text-sm font-bold text-white"
                  />
                  <input
                    value={draft.owner}
                    onChange={(e) => setDraft((d) => ({ ...d, owner: e.target.value }))}
                    placeholder={tr('ಮಾಲೀಕರ ಹೆಸರು', 'Owner name')}
                    className="w-full px-3 py-2 rounded-xl bg-[#040e29] border border-white/15 text-xs text-white"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      value={draft.purse}
                      onChange={(e) => setDraft((d) => ({ ...d, purse: e.target.value }))}
                      title={tr('ಪರ್ಸ್', 'Purse')}
                      className="px-2.5 py-2 rounded-xl bg-[#040e29] border border-white/15 text-xs text-white"
                    />
                    <input
                      type="number"
                      value={draft.maxPlayers}
                      onChange={(e) => setDraft((d) => ({ ...d, maxPlayers: e.target.value }))}
                      title={tr('ಗರಿಷ್ಠ ಆಟಗಾರರು', 'Max Squad')}
                      className="px-2.5 py-2 rounded-xl bg-[#040e29] border border-white/15 text-xs text-white"
                    />
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      value={draft.pin}
                      onChange={(e) => setDraft((d) => ({ ...d, pin: normalizePin(e.target.value) }))}
                      placeholder="PIN"
                      title={tr('ಪ್ಯಾಡಲ್ ಪಿನ್', 'Owner Paddle PIN')}
                      className="px-2.5 py-2 rounded-xl bg-[#040e29] border border-emerald-400/40 text-xs font-black text-emerald-300 text-center"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {TEAM_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setDraft((d) => ({ ...d, color: c.hex }))}
                        className={`w-5 h-5 rounded-full cursor-pointer border-2 ${draft.color === c.hex ? 'border-white scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="btn-gold flex-1 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer">
                      <Check className="w-3.5 h-3.5" /> {tr('ಉಳಿಸಿ', 'Save')}
                    </button>
                    <button type="button" onClick={() => setEditingId(null)} className="px-3 py-2 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-4 h-10 rounded-full shrink-0" style={{ backgroundColor: team.color }} />
                      <div className="min-w-0">
                        <h3 className="font-display text-xl font-extrabold text-white truncate">{team.name}</h3>
                        <p className="text-xs text-slate-400 truncate flex items-center gap-2">
                          <span>{team.owner || '-'}</span>
                          <span
                            title={tr('ತಂಡದ ಮಾಲೀಕರ ಫೋನ್ ಪ್ಯಾಡಲ್ ಪಿನ್ (ಖಾಸಗಿ)', 'Private Owner Phone-Paddle PIN')}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-black text-emerald-300"
                          >
                            <KeyRound className="w-2.5 h-2.5" />
                            <span>{teamPin}</span>
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => startEdit(team, idx)} className="p-2 rounded-lg bg-white/8 hover:bg-white/16 text-amber-300 cursor-pointer">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(tr(`"${team.name}" ತಂಡವನ್ನು ಅಳಿಸಬೇಕೇ?`, `Delete team "${team.name}"?`))) {
                            onDeleteTeam(team.id)
                          }
                        }}
                        className="p-2 rounded-lg bg-white/8 hover:bg-rose-500/25 text-slate-300 hover:text-rose-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Purse bar */}
                  <div className="rounded-2xl bg-[#040e29] p-3.5 border border-white/10 mb-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Wallet className="w-3.5 h-3.5 text-amber-300" />
                        {tr('ಉಳಿದ ಪರ್ಸ್', 'Remaining Purse')}
                      </span>
                      <span className="text-slate-300 font-bold">
                        <Users className="w-3 h-3 inline mr-1" />
                        {st.boughtCount}/{team.maxPlayers}
                      </span>
                    </div>
                    <div className="font-display text-2xl font-extrabold text-amber-300">
                      ₹{st.remainingPurse.toLocaleString('en-IN')}
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden mt-2">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: team.color }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5 font-semibold">
                      <span>{tr(`ಖರ್ಚು: ₹${st.spent}`, `Spent: ₹${st.spent}`)}</span>
                      <span>{tr(`ಗರಿಷ್ಠ ಸುರಕ್ಷಿತ ಬಿಡ್: ₹${st.maxSafeBid}`, `Max Safe Bid: ₹${st.maxSafeBid}`)}</span>
                    </div>
                  </div>

                  {/* Bought Squad */}
                  <div className="flex-1 space-y-1.5">
                    {squad.length === 0 ? (
                      <div className="text-xs text-slate-500 italic py-3 text-center">
                        {tr('ಇನ್ನೂ ಆಟಗಾರರನ್ನು ಖರೀದಿಸಿಲ್ಲ', 'No players bought yet')}
                      </div>
                    ) : (
                      squad.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/8 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-extrabold text-white">{p.full_name}</span>
                            <span className="text-[10px] text-slate-400 ml-1.5">
                              {getPositionLabel(p.position, lang)}
                            </span>
                          </div>
                          <span className="font-extrabold text-emerald-300 shrink-0">
                            ₹{results[p.id].amount}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
