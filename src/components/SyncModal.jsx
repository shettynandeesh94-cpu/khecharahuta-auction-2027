import { useRef, useState } from 'react'
import {
  X,
  Database,
  Users,
  Lock,
  CheckCircle2,
  AlertCircle,
  Upload,
  FileSpreadsheet,
  Trash2,
  Play,
  ArrowLeft,
} from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { supabase, isSupabaseConfigured, fetchApprovedPlayersReadOnly } from '../lib/supabase'
import { POSITIONS, SAMPLE_PLAYERS } from '../config'
import { parsePlayersFromPptx } from '../lib/parsePptx'

export default function SyncModal({ open, onClose, onLoadPlayers }) {
  const { tr } = useLang()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // PPTX upload & review state
  const [parsingPptx, setParsingPptx] = useState(false)
  const [pptxFileName, setPptxFileName] = useState('')
  const [pptxPlayers, setPptxPlayers] = useState(null) // null = upload screen, array = review screen
  const [imageOnlyCount, setImageOnlyCount] = useState(0)
  const fileInputRef = useRef(null)

  if (!open) return null

  const resetPptx = () => {
    setPptxPlayers(null)
    setPptxFileName('')
    setImageOnlyCount(0)
    setError('')
  }

  const handleClose = () => {
    resetPptx()
    onClose()
  }

  const handlePptxFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setParsingPptx(true)
    setError('')
    try {
      const parsed = await parsePlayersFromPptx(file)
      setPptxFileName(file.name)
      setImageOnlyCount(parsed.filter((p) => p.isImageOnly).length)
      setPptxPlayers(parsed)
    } catch (err) {
      setError(err.message || tr('PPT ಫೈಲ್ ಓದಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.', 'Could not analyze PowerPoint file.'))
    } finally {
      setParsingPptx(false)
    }
  }

  const updateParsedPlayer = (id, key, value) => {
    setPptxPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, [key]: value } : p)))
  }

  const removeParsedPlayer = (id) => {
    setPptxPlayers((prev) => prev.filter((p) => p.id !== id))
  }

  const handleStartFromPptx = () => {
    if (!pptxPlayers || pptxPlayers.length === 0) return
    onLoadPlayers(pptxPlayers, 'pptx')
    handleClose()
  }

  const handleSupabaseSync = async (e) => {
    e?.preventDefault?.()
    if (!supabase) return
    setLoading(true)
    setError('')
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      if (!sessionData?.session) {
        if (!email || !password) {
          throw new Error(tr('ದಯವಿಟ್ಟು ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.', 'Please enter your email and password.'))
        }
        const { error: loginErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (loginErr) throw new Error(tr('ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ.', 'Invalid email or password.'))
      }
      const rows = await fetchApprovedPlayersReadOnly()
      if (rows.length === 0) {
        throw new Error(
          tr(
            'Supabase ನಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ದೃಢೀಕೃತ (Approved) ಆಟಗಾರರು ಇಲ್ಲ.',
            'No approved players found in Supabase yet.'
          )
        )
      }
      onLoadPlayers(rows, 'supabase')
      setPassword('')
      handleClose()
    } catch (err) {
      setError(err.message || tr('ಸಿಂಕ್ ವಿಫಲವಾಗಿದೆ.', 'Sync failed.'))
    } finally {
      setLoading(false)
    }
  }

  const handleLoadDemo = () => {
    onLoadPlayers(SAMPLE_PLAYERS, 'demo')
    handleClose()
  }

  // ===================== STEP 2: PPTX ANALYZED PREVIEW & EDIT =====================
  if (pptxPlayers) {
    return (
      <div
        className="fixed inset-0 z-[100] bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        onClick={handleClose}
      >
        <div
          className="w-full max-w-4xl max-h-[92vh] flex flex-col glass-gold rounded-3xl overflow-hidden animate-pop"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 bg-[#061231] border-b border-amber-400/30 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={resetPptx}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h3 className="font-display text-xl font-extrabold text-gold-gradient truncate">
                  {tr(
                    `PPT ವಿಶ್ಲೇಷಣೆ ಪೂರ್ಣಗೊಂಡಿದೆ (${pptxPlayers.length} ಆಟಗಾರರು)`,
                    `PPT Analyzed (${pptxPlayers.length} Players Found)`
                  )}
                </h3>
                <p className="text-[11px] text-blue-200 truncate">{pptxFileName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {imageOnlyCount > 0 && (
              <div className="rounded-2xl bg-amber-400/15 border border-amber-400/40 p-3.5 text-xs text-amber-100 leading-relaxed">
                <strong>{tr('ಸೂಚನೆ:', 'Heads up:')}</strong>{' '}
                {tr(
                  `${imageOnlyCount} ಸ್ಲೈಡ್‌ಗಳು ಪೂರ್ಣ ಚಿತ್ರ (image-only) ರೂಪದಲ್ಲಿವೆ. ಪ್ರತಿಯೊಂದು ಚಿತ್ರವನ್ನು ಕೆಳಗೆ ತೋರಿಸಲಾಗಿದೆ — ಧ್ವನಿ ಅನೌನ್ಸರ್ ಹೆಸರು ಸರಿಯಾಗಿ ಹೇಳಲು ಬೇಕಾದರೆ ಹೆಸರು/ಆಟದ ಸ್ಥಾನವನ್ನು ಇಲ್ಲಿಯೇ ಟೈಪ್ ಮಾಡಿ, ನಂತರ "ಬಿಡ್ಡಿಂಗ್ ಆರಂಭಿಸಿ" ಒತ್ತಿ!`,
                  `${imageOnlyCount} slide(s) are image-only slides. Each slide photo is ready below — quickly enter player name & position so the voice auctioneer announces them accurately, then click Start Auction!`
                )}
              </div>
            )}

            <p className="text-xs text-slate-300">
              {tr(
                'ಯಾವುದೇ ಹೆಸರು, ಊರು, ವಯಸ್ಸು ಅಥವಾ ಆಟದ ಸ್ಥಾನವನ್ನು ಬೇಕಾದರೆ ಇಲ್ಲಿ ತಿದ್ದುಪಡಿ ಮಾಡಿ (ಅಥವಾ ಬೇಡದ ಕವರ್ ಸ್ಲೈಡ್ ಅಳಿಸಿ).',
                'Review or edit any name, position, village, or age below (remove any unwanted cover slide using the trash icon).'
              )}
            </p>

            <div className="space-y-2.5">
              {pptxPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-[#040e29] border border-white/12 p-3 flex flex-col sm:flex-row gap-3 items-start sm:items-center"
                >
                  {/* Thumbnail */}
                  <div className="w-16 h-16 rounded-xl overflow-hidden border border-amber-400/45 bg-blue-950 flex items-center justify-center shrink-0">
                    {p.photo_url ? (
                      <img src={p.photo_url} alt={p.full_name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-display text-2xl font-extrabold text-amber-300">
                        {idx + 1}
                      </span>
                    )}
                  </div>

                  {/* Editable fields */}
                  <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-5 gap-2">
                    <input
                      value={p.reg_code}
                      onChange={(e) => updateParsedPlayer(p.id, 'reg_code', e.target.value)}
                      placeholder="KT27-001"
                      className="px-2.5 py-2 rounded-lg bg-slate-950/80 border border-white/15 focus:border-amber-400 text-xs font-extrabold text-amber-300 outline-none"
                    />
                    <input
                      value={p.full_name}
                      onChange={(e) => updateParsedPlayer(p.id, 'full_name', e.target.value)}
                      placeholder={tr('ಆಟಗಾರರ ಹೆಸರು', 'Player Name')}
                      className="px-2.5 py-2 rounded-lg bg-slate-950/80 border border-white/15 focus:border-amber-400 text-xs font-bold text-white outline-none col-span-1 md:col-span-2"
                    />
                    <select
                      value={p.position}
                      onChange={(e) => updateParsedPlayer(p.id, 'position', e.target.value)}
                      className="px-2 py-2 rounded-lg bg-slate-950/80 border border-white/15 focus:border-amber-400 text-xs text-white outline-none"
                    >
                      {POSITIONS.map((pos) => (
                        <option key={pos.value} value={pos.value}>
                          {tr(pos.short, pos.shortEn)}
                        </option>
                      ))}
                    </select>
                    <input
                      value={p.village}
                      onChange={(e) => updateParsedPlayer(p.id, 'village', e.target.value)}
                      placeholder={tr('ಊರು', 'Village')}
                      className="px-2.5 py-2 rounded-lg bg-slate-950/80 border border-white/15 focus:border-amber-400 text-xs text-white outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => removeParsedPlayer(p.id)}
                    title={tr('ಈ ಸ್ಲೈಡ್ ತೆಗೆದುಹಾಕಿ', 'Remove slide')}
                    className="p-2 rounded-xl bg-white/8 hover:bg-rose-500/25 text-slate-300 hover:text-rose-200 cursor-pointer shrink-0 self-end sm:self-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="px-5 py-4 bg-[#061231] border-t border-amber-400/25 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={resetPptx}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
            >
              {tr('ಬೇರೆ PPT ಆಯ್ಕೆಮಾಡಿ', 'Choose Another PPT')}
            </button>

            <button
              type="button"
              disabled={pptxPlayers.length === 0}
              onClick={handleStartFromPptx}
              className="btn-gold inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {tr(
                  `${pptxPlayers.length} ಆಟಗಾರರೊಂದಿಗೆ ಬಿಡ್ಡಿಂಗ್ ಆರಂಭಿಸಿ!`,
                  `Start Auction with ${pptxPlayers.length} Players!`
                )}
              </span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ===================== STEP 1: CHOOSE SOURCE =====================
  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg glass-gold rounded-3xl p-6 animate-pop space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center">
              <Database className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-display text-xl font-extrabold text-white leading-tight">
                {tr('ಆಟಗಾರರ ಪಟ್ಟಿ ಲೋಡ್ ಮಾಡಿ', 'Load Players into Auction')}
              </h3>
              <p className="text-[11px] text-emerald-300 font-semibold">
                {tr(
                  '100% ಸುರಕ್ಷಿತ — ಲೈವ್ ನೋಂದಣಿ ವೆಬ್‌ಸೈಟ್‌ಗೆ ಯಾವುದೇ ಬದಲಾವಣೆ ಆಗುವುದಿಲ್ಲ!',
                  '100% safe — live registration site is never touched!'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* OPTION 1: UPLOAD POWERPOINT (.pptx) */}
        <div className="rounded-2xl bg-gradient-to-br from-amber-500/18 to-blue-950/60 border-2 border-dashed border-amber-400/65 p-5 text-center">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pptx"
            onChange={handlePptxFile}
            className="hidden"
          />
          <FileSpreadsheet className="w-10 h-10 text-amber-300 mx-auto mb-2" />
          <h4 className="font-display text-lg font-extrabold text-white">
            {tr('PowerPoint (.pptx) ಅಪ್‌ಲೋಡ್ ಮಾಡಿ', 'Upload Players PowerPoint (.pptx)')}
          </h4>
          <p className="text-xs text-slate-300 mt-1 mb-4">
            {tr(
              'ನಿಮ್ಮ ಹತ್ತಿರವಿರುವ ಆಟಗಾರರ PPT ಅಪ್‌ಲೋಡ್ ಮಾಡಿ — ಫೋಟೋ, ಹೆಸರು, ಆಟದ ಸ್ಥಾನ ಮತ್ತು ಊರನ್ನು ತಾನಾಗಿಯೇ ಓದಿ ಬಿಡ್ಡಿಂಗ್ ಶುರು ಮಾಡುತ್ತದೆ!',
              'Upload your .pptx file — it automatically extracts player photos, names, positions & villages to start the auction!'
            )}
          </p>
          <button
            type="button"
            disabled={parsingPptx}
            onClick={() => fileInputRef.current?.click()}
            className="btn-gold inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            <span>
              {parsingPptx
                ? tr('PPT ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...', 'Analyzing PPT...')
                : tr('.pptx ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ', 'Choose .pptx File')}
            </span>
          </button>
        </div>

        {/* Error display */}
        {error && (
          <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/40 rounded-xl p-3 flex items-start gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </p>
        )}

        {/* OPTION 2: SUPABASE READ-ONLY SYNC (Already logged in!) */}
        {isSupabaseConfigured && (
          <div className="rounded-2xl bg-[#040e29] border border-white/15 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-extrabold text-blue-200">
                <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{tr('Supabase ಲೈವ್ ದೃಢೀಕೃತ ಆಟಗಾರರು', 'Live Approved Players (Supabase)')}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {tr('Read-only ಸಿಂಕ್ — ನೋಂದಣಿ ಡೇಟಾಬೇಸ್ ಬದಲಾಗುವುದಿಲ್ಲ.', 'Read-only sync — registration DB is untouched.')}
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleSupabaseSync}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 font-extrabold text-xs text-white cursor-pointer disabled:opacity-60 flex items-center gap-1.5 shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{loading ? tr('ಲೋಡ್...', 'Syncing...') : tr('ಸಿಂಕ್ ಮಾಡಿ', 'Sync')}</span>
            </button>
          </div>
        )}

        {/* OPTION 3: DEMO PLAYERS */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 flex items-center justify-between gap-3">
          <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-blue-300" />
            <span>{tr('12 ಡೆಮೋ ಅಭ್ಯಾಸ ಆಟಗಾರರು', '12 Practice Demo Players')}</span>
          </div>
          <button
            type="button"
            onClick={handleLoadDemo}
            className="px-3.5 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 text-xs font-extrabold text-white shrink-0 cursor-pointer"
          >
            {tr('ಲೋಡ್ ಮಾಡಿ', 'Load')}
          </button>
        </div>
      </div>
    </div>
  )
}
