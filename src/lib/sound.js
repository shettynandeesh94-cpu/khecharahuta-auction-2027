// Web Audio API IPL Stadium Sound Engine (zero external mp3 files needed!)
let audioCtx = null

function getCtx() {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return null
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function tone(freq, start, duration, type = 'sine', volume = 0.14) {
  const ctx = getCtx()
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start)
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + start)
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(ctx.currentTime + start)
  osc.stop(ctx.currentTime + start + duration + 0.02)
}

export function playBidSound(enabled = true) {
  if (!enabled) return
  tone(660, 0, 0.08, 'triangle', 0.14)
  tone(990, 0.045, 0.11, 'triangle', 0.13)
}

export function playSoldSound(enabled = true) {
  if (!enabled) return
  // Wooden gavel slam + grand IPL stadium brass fanfare chord!
  tone(150, 0, 0.09, 'square', 0.18)
  tone(95, 0.02, 0.12, 'sawtooth', 0.16)
  // Triumphant rising fanfare
  tone(523.25, 0.12, 0.28, 'triangle', 0.15)
  tone(659.25, 0.20, 0.30, 'triangle', 0.15)
  tone(783.99, 0.28, 0.36, 'triangle', 0.16)
  tone(1046.5, 0.36, 0.72, 'triangle', 0.18)
  tone(1318.5, 0.44, 0.65, 'sine', 0.12)
}

export function playUnsoldSound(enabled = true) {
  if (!enabled) return
  tone(260, 0, 0.18, 'sawtooth', 0.09)
  tone(185, 0.16, 0.32, 'sawtooth', 0.09)
}

export function playGavelTap(enabled = true, step = 1) {
  if (!enabled) return
  if (step === 1) {
    // Crisp single wood knock + low tension pulse
    tone(210, 0, 0.09, 'triangle', 0.22)
    tone(95, 0.01, 0.14, 'sine', 0.16)
  } else if (step === 2) {
    // Double wood knock + higher heartbeat
    tone(235, 0, 0.08, 'triangle', 0.22)
    tone(235, 0.14, 0.10, 'triangle', 0.22)
    tone(110, 0.15, 0.18, 'sine', 0.18)
  } else {
    // Dramatic triple suspense heartbeat + sharp gavel crack!
    tone(130, 0, 0.11, 'sawtooth', 0.12)
    tone(145, 0.14, 0.11, 'sawtooth', 0.14)
    tone(290, 0.28, 0.09, 'square', 0.18)
    tone(90, 0.29, 0.28, 'triangle', 0.22)
  }
}

export function playReactionPop(enabled = true) {
  if (!enabled) return
  tone(780, 0, 0.06, 'sine', 0.06)
}
