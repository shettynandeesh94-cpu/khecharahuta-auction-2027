import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('YOUR_PROJECT_ID') &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')
)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        storage: typeof window !== 'undefined' ? window.sessionStorage : undefined,
        autoRefreshToken: true,
      },
    })
  : null

/**
 * ಸುರಕ್ಷಿತ Read-Only ಸಿಂಕ್: ನೋಂದಣಿ ಡೇಟಾಬೇಸ್‌ನಿಂದ ಕೇವಲ
 * ದೃಢೀಕೃತ (Approved) ಆಟಗಾರರನ್ನು ಮಾತ್ರ ಓದುತ್ತದೆ — ಯಾವುದೇ ಬದಲಾವಣೆ ಮಾಡುವುದಿಲ್ಲ!
 */
export async function fetchApprovedPlayersReadOnly() {
  if (!supabase) throw new Error('Supabase is not configured in .env')
  const { data, error } = await supabase
    .from('players')
    .select('id, reg_code, full_name, age, village, category, position, photo_url, status, created_at')
    .eq('status', 'approved')
    .order('reg_code', { ascending: true })
  if (error) throw error
  return data || []
}
