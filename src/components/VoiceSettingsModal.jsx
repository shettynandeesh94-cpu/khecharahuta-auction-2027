import { useEffect, useState } from 'react'
import { X, Mic, Volume2, Play } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { getAvailableVoices, hasKannadaVoice, speakAuctionLine } from '../lib/voice'

export default function VoiceSettingsModal({ open, onClose, settings, onChange }) {
  const { tr } = useLang()
  const [voices, setVoices] = useState([])
  const [knAvailable, setKnAvailable] = useState(false)

  useEffect(() => {
    if (!open) return
    const load = () => {
      setVoices(getAvailableVoices())
      setKnAvailable(hasKannadaVoice())
    }
    load()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = load
    }
  }, [open])

  if (!open) return null

  const testVoice = () => {
    const langChoice = settings.voiceLang === 'kn' && knAvailable ? 'kn' : 'en'
    speakAuctionLine({
      text:
        langChoice === 'kn'
          ? 'ಮುಂದಿನ ಆಟಗಾರರು ರೋಹನ್ ಶೆಟ್ಟಿ, ಅಟ್ಯಾಕರ್! ಒಂದು, ಎರಡು, ಮೂರು, ಮಾರಾಟವಾಗಿದೆ!'
          : 'Next player is Rohan Shetty, Attacker, from Billadi! Going once, going twice, SOLD to Billadi Warriors!',
      lang: langChoice,
      enabled: true,
      rate: settings.rate,
      voiceURI: settings.voiceURI,
    })
  }

  return (
    <div
      className="fixed inset-0 z-[105] bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md glass-gold rounded-3xl p-6 animate-pop space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center">
              <Mic className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-display text-xl font-extrabold text-white leading-tight">
                {tr('IPL ಧ್ವನಿ ಅನೌನ್ಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್', 'IPL Voice Auctioneer')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {tr('ಆಟಗಾರರ ಹೆಸರು, ಬಿಡ್ ಮತ್ತು 1-2-3 ಕರೆಗಳು', 'Player entry, bids & Going Once/Twice/Final Call')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Enable toggle */}
        <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#040e29] border border-white/12 cursor-pointer">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-4 h-4 text-amber-300" />
            <span className="text-sm font-bold text-white">
              {tr('ಧ್ವನಿ ಅನೌನ್ಸ್‌ಮೆಂಟ್ ಆನ್ ಮಾಡಿ', 'Enable Voice Announcements')}
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(e) => onChange({ ...settings, enabled: e.target.checked })}
            className="w-5 h-5 accent-amber-400 cursor-pointer"
          />
        </label>

        {/* Voice language mode */}
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-2">
            {tr('ಅನೌನ್ಸರ್ ಭಾಷೆ', 'Announcer Language')}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...settings, voiceLang: 'en', voiceURI: '' })}
              className={`py-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                settings.voiceLang === 'en'
                  ? 'bg-amber-400 text-slate-950 border-amber-400'
                  : 'bg-[#040e29] text-slate-200 border-white/15'
              }`}
            >
              English (IPL Style)
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...settings, voiceLang: 'kn', voiceURI: '' })}
              className={`py-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                settings.voiceLang === 'kn'
                  ? 'bg-amber-400 text-slate-950 border-amber-400'
                  : 'bg-[#040e29] text-slate-200 border-white/15'
              }`}
            >
              ಕನ್ನಡ {knAvailable ? '✓' : '(Auto EN)'}
            </button>
          </div>
          {settings.voiceLang === 'kn' && !knAvailable && (
            <p className="text-[11px] text-amber-200/85 mt-1.5 leading-relaxed">
              {tr(
                'ಈ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಪ್ಯಾಕ್ ಇಲ್ಲ — ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸ್ಪಷ್ಟವಾದ ಭಾರತೀಯ ಇಂಗ್ಲಿಷ್ ಧ್ವನಿ ಬಳಸಲಾಗುತ್ತದೆ. (Chrome/Edge ನಲ್ಲಿ ಉತ್ತಮವಾಗಿ ಕೇಳಿಸುತ್ತದೆ!)',
                'No Kannada voice pack installed on this PC — automatically falls back to clear Indian English voice.'
              )}
            </p>
          )}
        </div>

        {/* Specific voice selector */}
        {voices.length > 0 && (
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {tr('ಧ್ವನಿ ಆಯ್ಕೆಮಾಡಿ (ಐಚ್ಛಿಕ)', 'Select Voice (Optional)')}
            </label>
            <select
              value={settings.voiceURI}
              onChange={(e) => onChange({ ...settings, voiceURI: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#040e29] border border-white/15 text-xs text-white outline-none focus:border-amber-400"
            >
              <option value="">{tr('ಸ್ವಯಂಚಾಲಿತ ಅತ್ಯುತ್ತಮ ಧ್ವನಿ', 'Auto Best Voice')}</option>
              {voices
                .filter((v) => v.lang.toLowerCase().startsWith('en') || v.lang.toLowerCase().startsWith('kn'))
                .map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
            </select>
          </div>
        )}

        {/* Speed slider */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-1.5">
            <span>{tr('ಮಾತಿನ ವೇಗ', 'Speaking Speed')}</span>
            <span className="text-amber-300">{settings.rate.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min="0.8"
            max="1.25"
            step="0.05"
            value={settings.rate}
            onChange={(e) => onChange({ ...settings, rate: Number(e.target.value) })}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={testVoice}
          className="btn-gold w-full py-3 rounded-xl font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{tr('ಧ್ವನಿ ಪರೀಕ್ಷಿಸಿ', 'Test Auctioneer Voice')}</span>
        </button>
      </div>
    </div>
  )
}
