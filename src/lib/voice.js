/**
 * IPL-Style Voice Auctioneer Engine (Web Speech API)
 * Includes a full Kannada -> English phonetic transliterator so English TTS
 * voices (en-IN / en-GB / en-US) clearly pronounce EVERY Kannada player name,
 * village name, and team name instead of skipping Kannada script!
 */

// Common words, surnames, villages & team names for ultra-natural pronunciation
const PHRASE_MAP = [
  ['ಜಾನುವಾರುಕಟ್ಟೆ', 'Januvarukatte'],
  ['ಶೇಡಿಗುಂಡಿ', 'Shedigundi'],
  ['ಕೊಳ್ನಾಡು', 'Kolnadu'],
  ['ಬಿಲ್ಲಾಡಿ', 'Billadi'],
  ['ಖೇಚರಾಹುತ', 'Khecharahuta'],
  ['ವಾರಿಯರ್ಸ್', 'Warriors'],
  ['ಸ್ಟ್ರೈಕರ್ಸ್', 'Strikers'],
  ['ಸ್ಪೈಕರ್ಸ್', 'Spikers'],
  ['ಚಾಲೆಂಜರ್ಸ್', 'Challengers'],
  ['ಸ್ಮ್ಯಾಶರ್ಸ್', 'Smashers'],
  ['ಫ್ರೆಂಡ್ಸ್', 'Friends'],
  ['ಕಿಂಗ್ಸ್', 'Kings'],
  ['ರಾಯಲ್', 'Royal'],
  ['ಸೂಪರ್', 'Super'],
  ['ಶೆಟ್ಟಿ', 'Shetty'],
  ['ಪೂಜಾರಿ', 'Poojary'],
  ['ಆಚಾರ್ಯ', 'Acharya'],
  ['ದೇವಾಡಿಗ', 'Devadiga'],
  ['ಮೊಗವೀರ', 'Mogaveera'],
  ['ಹೆಗ್ಡೆ', 'Hegde'],
  ['ನಾಯಕ್', 'Nayak'],
  ['ಕುಮಾರ್', 'Kumar'],
  ['ಭಟ್', 'Bhat'],
  ['ರೋಹನ್', 'Rohan'],
  ['ಕಿರಣ್', 'Kiran'],
  ['ಸಂದೀಪ್', 'Sandeep'],
  ['ನಿಖಿಲ್', 'Nikhil'],
  ['ಪ್ರವೀಣ್', 'Praveen'],
  ['ರಾಕೇಶ್', 'Rakesh'],
  ['ದರ್ಶನ್', 'Darshan'],
  ['ಅಮಿತ್', 'Amit'],
  ['ಸುಮಂತ್', 'Sumanth'],
  ['ವಿನಯ್', 'Vinay'],
  ['ಹರ್ಷಿತ್', 'Harshith'],
  ['ಮಹೇಶ್', 'Mahesh'],
  ['ವಿಲಾಸ್', 'Vilas'],
  ['ಅನುಷ್', 'Anush'],
  ['ನಿತಿನ್', 'Nithin'],
  ['ತಂಡದ ಮಾಲೀಕರು', 'Team Owner'],
]

const KN_VOWELS = {
  'ಅ': 'a', 'ಆ': 'aa', 'ಇ': 'i', 'ಈ': 'ee', 'ಉ': 'u', 'ಊ': 'oo',
  'ಋ': 'ru', 'ಎ': 'e', 'ಏ': 'e', 'ಐ': 'ai', 'ಒ': 'o', 'ಓ': 'o', 'ಔ': 'au',
}

const KN_MATRAS = {
  'ಾ': 'aa', 'ಿ': 'i', 'ೀ': 'ee', 'ು': 'u', 'ೂ': 'oo', 'ೃ': 'ru',
  'ೆ': 'e', 'ೇ': 'e', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'o', 'ೌ': 'au',
}

const KN_CONSONANTS = {
  'ಕ': 'k', 'ಖ': 'kh', 'ಗ': 'g', 'ಘ': 'gh', 'ಙ': 'ng',
  'ಚ': 'ch', 'ಛ': 'chh', 'ಜ': 'j', 'ಝ': 'jh', 'ಞ': 'ny',
  'ಟ': 't', 'ಠ': 'th', 'ಡ': 'd', 'ಢ': 'dh', 'ಣ': 'n',
  'ತ': 't', 'ಥ': 'th', 'ದ': 'd', 'ಧ': 'dh', 'ನ': 'n',
  'ಪ': 'p', 'ಫ': 'ph', 'ಬ': 'b', 'ಭ': 'bh', 'ಮ': 'm',
  'ಯ': 'y', 'ರ': 'r', 'ಱ': 'r', 'ಲ': 'l', 'ವ': 'v',
  'ಶ': 'sh', 'ಷ': 'sh', 'ಸ': 's', 'ಹ': 'h', 'ಳ': 'l',
}

const VIRAMA = '್'
const ANUSVARA = 'ಂ'
const VISARGA = 'ಃ'

export function kannadaToLatin(input) {
  if (!input) return ''
  let text = String(input)

  // Quick exit if no Kannada Unicode characters
  if (!/[\u0C80-\u0CFF]/.test(text)) return text.trim()

  // Apply known dictionary phrases first for crisp pronunciation
  for (const [kn, en] of PHRASE_MAP) {
    if (text.includes(kn)) {
      text = text.split(kn).join(en)
    }
  }

  // Fallback character-by-character Kannada transliteration for ANY player name!
  let out = ''
  const chars = Array.from(text)
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    const next = chars[i + 1]

    if (KN_CONSONANTS[ch]) {
      out += KN_CONSONANTS[ch]
      if (next === VIRAMA) {
        i++ // suppress inherent 'a'
      } else if (next && KN_MATRAS[next]) {
        out += KN_MATRAS[next]
        i++
      } else if (next && next !== ' ' && i < chars.length - 1) {
        out += 'a'
      } else if (!next || next === ' ') {
        out += 'a'
      }
    } else if (KN_VOWELS[ch]) {
      out += KN_VOWELS[ch]
    } else if (KN_MATRAS[ch]) {
      out += KN_MATRAS[ch]
    } else if (ch === ANUSVARA) {
      out += 'n'
    } else if (ch === VISARGA) {
      out += 'h'
    } else if (ch === VIRAMA) {
      // skip stray virama
    } else {
      out += ch
    }
  }

  // Clean extra spaces and capitalize words
  return out
    .replace(/\s+/g, ' ')
    .trim()
}

export function getAvailableVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  return window.speechSynthesis.getVoices() || []
}

export function hasKannadaVoice() {
  return getAvailableVoices().some((v) => v.lang.toLowerCase().startsWith('kn'))
}

function pickBestVoice(voices, preferredLang, customVoiceURI) {
  if (!voices.length) return null

  if (customVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === customVoiceURI)
    if (exact) return exact
  }

  if (preferredLang === 'kn') {
    const kn =
      voices.find((v) => v.lang.toLowerCase() === 'kn-in' && /google|natural|online/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('kn'))
    if (kn) return kn
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-in' && /google|natural|online|neerja|prabhat|ravi/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en-gb') && /google|male|natural/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    voices[0]
  )
}

// Keep strong references to active utterances so Chrome/Edge never garbage-collects
// and cuts off speech mid-sentence!
const activeUtterances = new Set()
let speechSessionId = 0

export function stopSpeaking() {
  speechSessionId++
  activeUtterances.clear()
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // ignore
  }
}

export function speakAuctionLine({
  text,
  lang = 'en',
  enabled = true,
  rate = 1.0,
  pitch = 1.0,
  voiceURI = '',
  interrupt = true,
}) {
  return speakAuctionLineAsync({ text, lang, enabled, rate, pitch, voiceURI, interrupt })
}

/**
 * Resolves only AFTER the full announcement finishes speaking
 * (so "SOLD!" / "UNSOLD" / "Going Once" never get cut off prematurely!).
 */
export function speakAuctionLineAsync({
  text,
  lang = 'en',
  enabled = true,
  rate = 1.0,
  pitch = 1.0,
  voiceURI = '',
  interrupt = true,
}) {
  return new Promise((resolve) => {
    if (!enabled || !text) {
      resolve(false)
      return
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve(false)
      return
    }

    const mySession = interrupt ? ++speechSessionId : speechSessionId
    let settled = false
    const finish = (ok) => {
      if (settled) return
      settled = true
      clearTimeout(safetyTimer)
      clearInterval(keepAlive)
      resolve(ok)
    }

    // Fallback timeout scaled to sentence length so UI can never hang forever
    const maxWaitMs = Math.max(4500, Math.min(18000, text.length * 140))
    const safetyTimer = setTimeout(() => finish(true), maxWaitMs)
    let keepAlive = null

    try {
      const synth = window.speechSynthesis
      if (interrupt) {
        activeUtterances.clear()
        synth.cancel()
      }

      const startSpeech = () => {
        if (mySession !== speechSessionId) {
          finish(false)
          return
        }
        const utter = new SpeechSynthesisUtterance(text)
        const voices = getAvailableVoices()
        const chosen = pickBestVoice(voices, lang, voiceURI)
        if (chosen) {
          utter.voice = chosen
          utter.lang = chosen.lang
        } else {
          utter.lang = lang === 'kn' ? 'kn-IN' : 'en-IN'
        }
        utter.rate = Math.max(0.7, Math.min(1.5, rate))
        utter.pitch = Math.max(0.7, Math.min(1.3, pitch))
        utter.volume = 1

        activeUtterances.add(utter)

        utter.onend = () => {
          activeUtterances.delete(utter)
          finish(true)
        }
        utter.onerror = () => {
          activeUtterances.delete(utter)
          finish(false)
        }

        // Chromium workaround: keep long speech alive without pausing silently
        keepAlive = setInterval(() => {
          if (mySession !== speechSessionId) {
            clearInterval(keepAlive)
            return
          }
          if (synth.speaking && !synth.paused) {
            synth.resume()
          }
        }, 4000)

        synth.speak(utter)
      }

      // Small delay after cancel() prevents Chrome from dropping the very next utterance!
      if (interrupt) {
        setTimeout(startSpeech, 80)
      } else {
        startSpeech()
      }
    } catch {
      finish(false)
    }
  })
}

function cleanPositionForSpeech(posValue, useKn) {
  const s = String(posValue || '')
  if (!useKn) {
    if (s.includes('ಅಟ್ಯಾಕರ್') || /attacker/i.test(s)) return 'Attacker'
    if (s.includes('ಸೆಟ್ಟರ್') || /setter/i.test(s)) return 'Setter'
    if (s.includes('ಲಿಬೆರೊ') || /libero/i.test(s)) return 'Libero'
    if (s.includes('ಆಲ್') || /all/i.test(s)) return 'All-Rounder'
    return kannadaToLatin(s)
  }
  if (s.includes('ಅಟ್ಯಾಕರ್')) return 'ಅಟ್ಯಾಕರ್'
  if (s.includes('ಸೆಟ್ಟರ್')) return 'ಸೆಟ್ಟರ್'
  if (s.includes('ಲಿಬೆರೊ')) return 'ಲಿಬೆರೊ'
  if (s.includes('ಆಲ್')) return 'ಆಲ್ ರೌಂಡರ್'
  return s
}

export function buildAnnouncementText(type, payload, voiceLang) {
  const useKn = voiceLang === 'kn' && hasKannadaVoice()
  const name = useKn ? payload.full_name : kannadaToLatin(payload.full_name)
  const village = payload.village
    ? useKn
      ? payload.village
      : kannadaToLatin(payload.village)
    : ''
  const teamName = payload.teamName
    ? useKn
      ? payload.teamName
      : kannadaToLatin(payload.teamName)
    : ''

  if (type === 'player') {
    const pos = cleanPositionForSpeech(payload.position, useKn)
    const fromPart = village ? (useKn ? `, ${village}` : `, from ${village}`) : ''
    return useKn
      ? `ಮುಂದಿನ ಆಟಗಾರರು ${name}, ${pos}${fromPart}. ಆರಂಭಿಕ ಬೆಲೆ ${payload.basePrice} ರೂಪಾಯಿ.`
      : `Next player is ${name}, ${pos}${fromPart}. Base price is ${payload.basePrice} rupees!`
  }

  if (type === 'bid') {
    return useKn
      ? `${payload.amount} ರೂಪಾಯಿ, ${teamName} ತಂಡಕ್ಕೆ!`
      : `${payload.amount} rupees for ${teamName}!`
  }

  if (type === 'call') {
    const forPlayer = name ? (useKn ? `, ${name} ಅವರಿಗೆ,` : `, for ${name},`) : ''
    if (payload.step === 1) {
      return useKn
        ? `ಒಂದು... ${payload.amount} ರೂಪಾಯಿ${forPlayer} ${teamName} ತಂಡಕ್ಕೆ.`
        : `Going once... ${payload.amount} rupees${forPlayer} to ${teamName}.`
    }
    if (payload.step === 2) {
      return useKn
        ? `ಎರಡು... ${payload.amount} ರೂಪಾಯಿ${forPlayer} ${teamName} ತಂಡಕ್ಕೆ.`
        : `Going twice... ${payload.amount} rupees${forPlayer} to ${teamName}.`
    }
    return useKn
      ? `ಮೂರು... ಕೊನೆಯ ಕರೆ... ${payload.amount} ರೂಪಾಯಿ${forPlayer} ${teamName} ತಂಡಕ್ಕೆ. ಇನ್ನು ಹೆಚ್ಚು ಬಿಡ್ ಇದೆಯೇ?`
      : `Third and final call... ${payload.amount} rupees${forPlayer} to ${teamName}. Any more bids?`
  }

  if (type === 'sold') {
    return useKn
      ? `ಮಾರಾಟವಾಗಿದೆ! ${name} ಅವರು ${payload.amount} ರೂಪಾಯಿಗೆ ${teamName} ತಂಡಕ್ಕೆ ಮಾರಾಟವಾಗಿದ್ದಾರೆ!`
      : `Sold! ${name} is sold to ${teamName} for ${payload.amount} rupees!`
  }

  if (type === 'unsold') {
    return useKn
      ? `${name} ಅವರು ಈ ಸುತ್ತಿನಲ್ಲಿ ಹರಾಜಾಗಲಿಲ್ಲ.`
      : `${name} goes unsold.`
  }

  return ''
}
