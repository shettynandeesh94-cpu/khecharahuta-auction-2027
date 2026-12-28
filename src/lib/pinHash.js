/**
 * Lightweight salted hash for 4-digit Team Owner Paddle PINs.
 * Allows ViewerBroadcast to validate owner PINs without publishing raw PIN digits
 * in the public auction_live_state snapshot.
 */
export function getDefaultPin(teamId, index = 0) {
  const m = String(teamId || '').match(/(\d+)$/)
  const num = m ? ((Number(m[1]) - 1) % 9) + 1 : (index % 9) + 1
  return String(num).repeat(4)
}

export function normalizePin(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 6)
}

export function hashTeamPin(pin, teamId = '') {
  const input = `kht27::${teamId}::${normalizePin(pin)}`
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 ^= ch
    h1 = Math.imul(h1, 0x01000193) >>> 0
    h2 ^= ch + ((h1 >>> 3) & 0xff)
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0
  }
  return `${h1.toString(16).padStart(8, '0')}-${h2.toString(16).padStart(8, '0')}`
}
