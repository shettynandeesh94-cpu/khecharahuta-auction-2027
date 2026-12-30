import { Volume2 } from 'lucide-react'
import { useLang } from '../context/LanguageContext'

const SFX_BUTTONS = [
  { id: 'horn', emoji: '📯', kn: 'ಏರ್ ಹಾರ್ನ್', en: 'Air Horn', cls: 'from-amber-400/25 to-orange-500/25 border-amber-400/50 text-amber-200 hover:bg-amber-400/35' },
  { id: 'drum', emoji: '🥁', kn: 'ಡ್ರಮ್ ರೋಲ್', en: 'Drum Roll', cls: 'from-purple-500/25 to-fuchsia-500/25 border-purple-400/50 text-purple-200 hover:bg-purple-500/35' },
  { id: 'whistle', emoji: '📣', kn: 'ವಿಷಲ್', en: 'Whistle', cls: 'from-sky-500/25 to-cyan-500/25 border-sky-400/50 text-sky-200 hover:bg-sky-500/35' },
  { id: 'applause', emoji: '👏', kn: 'ಚಪ್ಪಾಳೆ', en: 'Applause', cls: 'from-emerald-500/25 to-teal-500/25 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/35' },
]

/**
 * #5 Stage DJ Soundboard — 1-click live hype sounds!
 * Plays immediately on the stage speaker AND broadcasts live to viewers with Sound ON.
 */
export default function DjSoundboard({ onPlaySfx }) {
  const { tr } = useLang()

  return (
    <div className="glass-panel rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 no-print">
      <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-300 uppercase tracking-wider shrink-0">
        <Volume2 className="w-3.5 h-3.5" />
        <span>{tr('ಸ್ಟೇಜ್ DJ ಸೌಂಡ್', 'Stage DJ Pad')}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {SFX_BUTTONS.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => onPlaySfx?.(btn.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r border text-xs font-extrabold cursor-pointer transition-transform active:scale-90 ${btn.cls}`}
          >
            <span className="text-sm leading-none">{btn.emoji}</span>
            <span>{tr(btn.kn, btn.en)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
