export const REACTION_EMOJIS = ['🔥', '👏', '🏐', '🎉', '💰']

export function FloatingReactionsOverlay({ reactions = [] }) {
  if (!reactions.length) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-[115] overflow-hidden" aria-hidden="true">
      {reactions.map((r) => (
        <span
          key={r.id}
          className="reaction-bubble"
          style={{ left: `${r.left}%` }}
        >
          {r.emoji}
        </span>
      ))}
    </div>
  )
}

export function ReactionBar({ onReact }) {
  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[#040e29]/90 border border-amber-400/35 backdrop-blur-md shadow-xl">
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onReact(emoji)}
          className="w-9 h-9 rounded-xl bg-white/6 hover:bg-amber-400/25 hover:scale-115 active:scale-95 text-lg flex items-center justify-center transition-transform cursor-pointer"
        >
          {emoji}
        </button>
      ))}
    </div>
  )
}
