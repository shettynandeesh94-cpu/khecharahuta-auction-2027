// Web Audio API auction sound effects (zero external files required!)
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
  tone(660, 0, 0.09, 'triangle', 0.14)
  tone(880, 0.05, 0.12, 'triangle', 0.12)
}

export function playSoldSound(enabled = true) {
  if (!enabled) return
  // Crisp gavel + celebration chord
  tone(190, 0, 0.09, 'square', 0.12)
  tone(523.25, 0.08, 0.25, 'triangle', 0.15)
  tone(659.25, 0.16, 0.28, 'triangle', 0.15)
  tone(783.99, 0.24, 0.42, 'triangle', 0.16)
  tone(1046.5, 0.34, 0.55, 'sine', 0.14)
}

export function playUnsoldSound(enabled = true) {
  if (!enabled) return
  tone(280, 0, 0.16, 'sawtooth', 0.08)
  tone(200, 0.14, 0.26, 'sawtooth', 0.08)
}

export function playGavelTap(enabled = true, step = 1) {
  if (!enabled) return
  if (step === 1) {
    tone(220, 0, 0.08, 'triangle', 0.18)
  } else if (step === 2) {
    tone(240, 0, 0.07, 'triangle', 0.18)
    tone(240, 0.12, 0.09, 'triangle', 0.19)
  } else {
    tone(280, 0, 0.07, 'square', 0.14)
    tone(280, 0.1, 0.07, 'square', 0.14)
    tone(360, 0.2, 0.16, 'triangle', 0.2)
  }
}
