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

/**
 * Synthesized stadium crowd cheer / applause swell (zero mp3 files!)
 */
function playCrowdCheer(duration = 1.9, volume = 0.08) {
  const ctx = getCtx()
  if (!ctx) return
  try {
    const sampleRate = ctx.sampleRate
    const length = Math.floor(sampleRate * duration)
    const buffer = ctx.createBuffer(1, length, sampleRate)
    const data = buffer.getChannelData(0)
    // Filtered pink-ish noise gives natural roaring applause texture
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.95 * b2 + white * 0.048
      data[i] = (b0 + b1 + b2 + white * 0.14) * 0.45
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1100, ctx.currentTime)
    filter.Q.setValueAtTime(0.65, ctx.currentTime)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(volume * 0.85, ctx.currentTime + duration * 0.5)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    src.start()
  } catch {
    // ignore
  }
}

export function playSoldSound(enabled = true) {
  if (!enabled) return
  // Wooden gavel slam + grand IPL stadium brass fanfare + roaring crowd cheer!
  tone(145, 0, 0.09, 'square', 0.2)
  tone(90, 0.02, 0.14, 'sawtooth', 0.18)
  tone(523.25, 0.12, 0.30, 'triangle', 0.16)
  tone(659.25, 0.20, 0.32, 'triangle', 0.16)
  tone(783.99, 0.28, 0.40, 'triangle', 0.17)
  tone(1046.5, 0.36, 0.80, 'triangle', 0.19)
  tone(1318.5, 0.44, 0.70, 'sine', 0.13)
  playCrowdCheer(2.1, 0.14)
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

export function playWheelTick(enabled = true) {
  if (!enabled) return
  tone(1040, 0, 0.035, 'triangle', 0.1)
}

export function playWheelWin(enabled = true) {
  if (!enabled) return
  tone(523.25, 0, 0.14, 'triangle', 0.16)
  tone(659.25, 0.09, 0.14, 'triangle', 0.16)
  tone(783.99, 0.18, 0.22, 'triangle', 0.17)
  tone(1046.5, 0.28, 0.45, 'sine', 0.18)
}

export function playPaddleAlert(enabled = true) {
  if (!enabled) return
  tone(880, 0, 0.08, 'sine', 0.14)
  tone(1174, 0.09, 0.12, 'triangle', 0.15)
}

/**
 * #4 Safe Phone Haptic Vibration (Android phones physically feel Final Call / Power Bid / SOLD!)
 */
export function triggerHaptic(pattern = [80]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern)
    }
  } catch {
    // ignore on unsupported devices / iOS Safari
  }
}

/**
 * #1 Power Bid (+₹2,000 / +₹5,000 jump) stadium sub-bass boom + lightning sweep!
 */
export function playPowerBidBoom(enabled = true) {
  if (!enabled) return
  const ctx = getCtx()
  if (!ctx) return
  try {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(160, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + 0.42)
    gain.gain.setValueAtTime(0.001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.55)
  } catch {
    // ignore
  }
  tone(520, 0.02, 0.12, 'triangle', 0.14)
  tone(780, 0.08, 0.18, 'triangle', 0.15)
  tone(1040, 0.14, 0.25, 'sine', 0.13)
}

/**
 * #3 New Auction Record golden siren brass blast!
 */
export function playRecordSiren(enabled = true) {
  if (!enabled) return
  tone(523.25, 0, 0.18, 'sawtooth', 0.12)
  tone(659.25, 0.08, 0.22, 'sawtooth', 0.12)
  tone(783.99, 0.16, 0.28, 'sawtooth', 0.13)
  tone(1046.5, 0.24, 0.58, 'triangle', 0.18)
  tone(1318.5, 0.30, 0.52, 'sine', 0.14)
  playCrowdCheer(1.6, 0.12)
}

/**
 * #5 Stage DJ Soundboard — Stadium Air Horn
 */
export function playAirHorn(enabled = true) {
  if (!enabled) return
  const ctx = getCtx()
  if (!ctx) return
  const freqs = [392, 493.88, 587.33]
  const blasts = [
    { start: 0, dur: 0.22 },
    { start: 0.27, dur: 0.22 },
    { start: 0.54, dur: 0.55 },
  ]
  for (const b of blasts) {
    for (const f of freqs) {
      tone(f, b.start, b.dur, 'sawtooth', 0.065)
    }
  }
}

/**
 * #5 Stage DJ Soundboard — Suspense Drum Roll
 */
export function playDrumRoll(enabled = true) {
  if (!enabled) return
  const hits = 18
  for (let i = 0; i < hits; i++) {
    const progress = i / hits
    const t = progress * progress * 1.45
    const vol = 0.05 + progress * 0.12
    tone(180 + (i % 2) * 35, t, 0.045, 'triangle', vol)
    tone(95, t, 0.05, 'sine', vol * 0.7)
  }
  tone(140, 1.55, 0.38, 'sawtooth', 0.18)
  tone(75, 1.55, 0.45, 'sine', 0.2)
}

/**
 * #5 Stage DJ Soundboard — Volleyball Referee Whistle
 */
export function playWhistle(enabled = true) {
  if (!enabled) return
  const ctx = getCtx()
  if (!ctx) return
  try {
    const osc = ctx.createOscillator()
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(2850, ctx.currentTime)
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(34, ctx.currentTime)
    lfoGain.gain.setValueAtTime(140, ctx.currentTime)

    lfo.connect(lfoGain)
    lfoGain.connect(osc.frequency)

    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.03)
    gain.gain.setValueAtTime(0.13, ctx.currentTime + 0.45)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    lfo.start()
    osc.stop(ctx.currentTime + 0.68)
    lfo.stop(ctx.currentTime + 0.68)
  } catch {
    // ignore
  }
}

/**
 * #5 Stage DJ Soundboard — Big Stadium Applause
 */
export function playBigApplause(enabled = true) {
  if (!enabled) return
  playCrowdCheer(2.8, 0.18)
}

export function playDjSfx(sfxId, enabled = true) {
  if (!enabled) return
  if (sfxId === 'horn') playAirHorn(true)
  if (sfxId === 'drum') playDrumRoll(true)
  if (sfxId === 'whistle') playWhistle(true)
  if (sfxId === 'applause') playBigApplause(true)
}
