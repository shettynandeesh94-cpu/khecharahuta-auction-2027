import { supabase, isSupabaseConfigured } from './supabase'

const LIVE_ROW_ID = 'live'
const BROADCAST_CHANNEL = 'khecharahuta_auction_live_v1'
const PRESENCE_CHANNEL = 'khecharahuta_auction_presence_v1'
const REACTIONS_CHANNEL = 'khecharahuta_auction_reactions_v1'
const INTERACTIVE_CHANNEL = 'khecharahuta_auction_interactive_v1'

/**
 * Strip any private fields so viewers NEVER see phone numbers, UTRs, or receipts!
 */
export function sanitizePlayerForPublic(p) {
  if (!p) return null
  return {
    id: p.id,
    reg_code: p.reg_code || '',
    full_name: p.full_name || '',
    age: p.age || '',
    village: p.village || '',
    position: p.position || '',
    photo_url: p.photo_url || '',
  }
}

/**
 * Organizer-only: Save latest live snapshot to Supabase AND broadcast instantly
 * via Realtime channel (so viewers see updates in <200ms even if DB payload is large!).
 */
export async function publishLiveState(snapshot) {
  if (!isSupabaseConfigured || !supabase) return { ok: false, reason: 'no-supabase' }

  const { error } = await supabase.from('auction_live_state').upsert({
    id: LIVE_ROW_ID,
    state: snapshot,
    updated_at: new Date().toISOString(),
  })

  if (error) {
    throw error
  }

  return { ok: true }
}

/**
 * Public reset: switches ALL viewers immediately back to the clean
 * Countdown Timer screen with ZERO demo sold/unsold news!
 */
export async function clearLiveBroadcastToTimer() {
  if (!isSupabaseConfigured || !supabase) return { ok: false }
  const { error } = await supabase.from('auction_live_state').upsert({
    id: LIVE_ROW_ID,
    state: {
      broadcastMode: 'timer',
      showDealNews: false,
      players: [],
      teams: [],
      results: {},
      currentPlayerId: null,
      bidHistory: [],
      stampState: null,
      hammerCallStep: null,
      lastEvent: null,
    },
    updated_at: new Date().toISOString(),
  })
  if (error) throw error
  return { ok: true }
}

/**
 * Public read: Fetch the current live auction snapshot (no login required!).
 */
export async function fetchLiveState() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase
    .from('auction_live_state')
    .select('state, updated_at')
    .eq('id', LIVE_ROW_ID)
    .maybeSingle()

  if (error) throw error
  if (!data?.state) return null
  return { state: data.state, updated_at: data.updated_at }
}

/**
 * Public Realtime subscription: receives instant updates whenever the
 * organizer changes player, bid, 1-2-3 hammer call, SOLD, UNSOLD, or teams!
 */
export function subscribeToLiveState(onUpdate) {
  if (!isSupabaseConfigured || !supabase) return () => {}

  const channel = supabase
    .channel(BROADCAST_CHANNEL)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'auction_live_state',
        filter: `id=eq.${LIVE_ROW_ID}`,
      },
      (payload) => {
        if (payload?.new?.state) {
          onUpdate(payload.new.state, payload.new.updated_at)
        }
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

/**
 * Live Viewer Count via Supabase Realtime Presence (zero SQL / zero DB writes!).
 * Counts active public viewer tabs/phones watching the auction in real time.
 */
export function subscribeToViewerCount(role, onCount) {
  if (!isSupabaseConfigured || !supabase) return () => {}

  const sessionKey = `${role}-${Math.random().toString(36).slice(2, 10)}`
  const channel = supabase.channel(PRESENCE_CHANNEL, {
    config: {
      presence: { key: sessionKey },
    },
  })

  const computeCount = () => {
    const state = channel.presenceState() || {}
    let viewers = 0
    for (const entries of Object.values(state)) {
      if (Array.isArray(entries) && entries.some((e) => e?.role === 'viewer')) {
        viewers += 1
      }
    }
    onCount(viewers)
  }

  channel
    .on('presence', { event: 'sync' }, computeCount)
    .on('presence', { event: 'join' }, computeCount)
    .on('presence', { event: 'leave' }, computeCount)
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        try {
          await channel.track({ role, joined_at: Date.now() })
        } catch {
          // ignore
        }
      }
    })

  return () => {
    channel.untrack().catch(() => {})
    supabase.removeChannel(channel)
  }
}

/**
 * Real-time Live Crowd Emoji Reactions via Supabase Broadcast
 * (Zero DB writes, zero SQL, works like JioCinema / Instagram Live!)
 */
export function createReactionBus(onReceive) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      send: (emoji) => onReceive?.({ emoji, id: `${Date.now()}-${Math.random()}` }),
      cleanup: () => {},
    }
  }

  const channel = supabase
    .channel(REACTIONS_CHANNEL, {
      config: { broadcast: { self: true } },
    })
    .on('broadcast', { event: 'react' }, (msg) => {
      if (msg?.payload?.emoji) {
        onReceive?.(msg.payload)
      }
    })
    .subscribe()

  return {
    send: async (emoji) => {
      const payload = { emoji, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }
      try {
        await channel.send({ type: 'broadcast', event: 'react', payload })
      } catch {
        onReceive?.(payload)
      }
    },
    cleanup: () => {
      supabase.removeChannel(channel)
    },
  }
}

/**
 * Shared Realtime Broadcast Bus for:
 * - Team Owner Phone-as-a-Paddle bid requests (`paddle_bid`)
 * - Live Crowd Price Prediction votes (`poll_vote`)
 * - Live Spin-the-Wheel broadcast trigger (`wheel_spin`)
 * Zero SQL / zero DB writes!
 */
export function createInteractiveBus(handlers = {}) {
  const dispatch = (eventName, payload) => {
    if (eventName === 'paddle_bid') handlers.onPaddleBid?.(payload)
    if (eventName === 'poll_vote') handlers.onPollVote?.(payload)
    if (eventName === 'wheel_spin') handlers.onWheelSpin?.(payload)
    if (eventName === 'dj_sfx') handlers.onDjSfx?.(payload)
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      send: (eventName, payload) => dispatch(eventName, payload),
      cleanup: () => {},
    }
  }

  const channel = supabase
    .channel(INTERACTIVE_CHANNEL, {
      config: { broadcast: { self: true } },
    })
    .on('broadcast', { event: 'paddle_bid' }, (msg) => dispatch('paddle_bid', msg?.payload))
    .on('broadcast', { event: 'poll_vote' }, (msg) => dispatch('poll_vote', msg?.payload))
    .on('broadcast', { event: 'wheel_spin' }, (msg) => dispatch('wheel_spin', msg?.payload))
    .on('broadcast', { event: 'dj_sfx' }, (msg) => dispatch('dj_sfx', msg?.payload))
    .subscribe()

  return {
    send: async (eventName, payload) => {
      try {
        await channel.send({ type: 'broadcast', event: eventName, payload })
      } catch {
        dispatch(eventName, payload)
      }
    },
    cleanup: () => {
      supabase.removeChannel(channel)
    },
  }
}
