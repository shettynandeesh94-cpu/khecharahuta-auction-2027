import { useState } from 'react'
import { Lock, Gavel, AlertCircle, Languages, ArrowLeft } from 'lucide-react'
import { TOURNAMENT } from '../config'
import { useLang } from '../context/LanguageContext'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

export default function AuctionLoginGate({ onAuthenticated, onBack }) {
  const { lang, setLang, tr } = useLang()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isSupabaseConfigured || !supabase) {
      setError(
        tr(
          'Supabase ಕಾನ್ಫಿಗರ್ ಮಾಡಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು Vercel Environment Variables ಪರಿಶೀಲಿಸಿ.',
          'Supabase is not configured. Please check your Environment Variables.'
        )
      )
      return
    }

    setLoading(true)
    setError('')
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInErr) {
        throw new Error(tr('ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ.', 'Invalid email or password.'))
      }
      onAuthenticated(data?.session?.user?.email || email.trim())
    } catch (err) {
      setError(err.message || tr('ಲಾಗಿನ್ ವಿಫಲವಾಗಿದೆ.', 'Login failed.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 court-grid relative">
      {/* Top right language switch */}
      <div className="fixed top-4 right-4 z-20 inline-flex items-center p-0.5 rounded-xl bg-white/8 border border-amber-400/30 backdrop-blur-md">
        <Languages className="hidden sm:block w-3.5 h-3.5 text-amber-300 ml-1.5 mr-1" />
        <button
          type="button"
          onClick={() => setLang('kn')}
          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
            lang === 'kn' ? 'bg-amber-400 text-slate-950' : 'text-slate-200'
          }`}
        >
          ಕನ್ನಡ
        </button>
        <button
          type="button"
          onClick={() => setLang('en')}
          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
            lang === 'en' ? 'bg-amber-400 text-slate-950' : 'text-slate-200'
          }`}
        >
          EN
        </button>
      </div>

      <div className="w-full max-w-md glass-gold rounded-[2rem] p-7 sm:p-9 animate-pop">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-600 flex items-center justify-center shadow-[0_12px_32px_rgba(245,158,11,0.4)] mb-4">
            <Gavel className="w-8 h-8 text-slate-950" />
          </div>

          <p className="text-[11px] font-bold text-amber-200/90 tracking-wide mb-1">
            {tr(TOURNAMENT.organizer, TOURNAMENT.organizerEn)}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-gold-gradient leading-tight">
            {tr(TOURNAMENT.title, TOURNAMENT.titleEn)} {TOURNAMENT.year}
          </h1>
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>{tr('ಸಂಘಟಕರ ಖಾಸಗಿ ಬಿಡ್ಡಿಂಗ್ ಅರೀನಾ', 'Organizer-Only Live Auction')}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {tr('ಸಂಘಟಕರ ಇಮೇಲ್ ವಿಳಾಸ', 'Organizer Email')}
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full px-4 py-3 rounded-xl bg-[#040e29] border border-white/15 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 outline-none text-sm text-white placeholder:text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {tr('ಪಾಸ್‌ವರ್ಡ್', 'Password')}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tr('ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ', 'Enter password')}
              className="w-full px-4 py-3 rounded-xl bg-[#040e29] border border-white/15 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 outline-none text-sm text-white placeholder:text-slate-500"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 p-3 text-xs font-semibold text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-gold w-full py-3.5 rounded-xl font-extrabold text-sm sm:text-base cursor-pointer disabled:opacity-60"
          >
            {loading
              ? tr('ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...', 'Signing in...')
              : tr('ಬಿಡ್ಡಿಂಗ್ ಅರೀನಾ ತೆರೆಯಿರಿ', 'Open Live Auction Arena')}
          </button>
        </form>

        <p className="mt-5 text-[11px] text-center text-slate-400 leading-relaxed">
          {tr(
            'ಈ ಪುಟವನ್ನು ತೆರೆಯಲು ನಿಮ್ಮ Supabase ಸಂಘಟಕರ ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಕಡ್ಡಾಯ.',
            'Requires your existing Supabase organizer email and password.'
          )}
        </p>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mt-4 w-full py-2.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/15 text-xs font-bold text-blue-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('ಲೈವ್ ವೀಕ್ಷಣೆಗೆ ಹಿಂತಿರುಗಿ', 'Back to Live Viewer')}</span>
          </button>
        )}
      </div>
    </div>
  )
}
