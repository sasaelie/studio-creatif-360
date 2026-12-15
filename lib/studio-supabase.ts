import 'server-only'
import { createClient } from '@supabase/supabase-js'

export function studioConfigured(): boolean {
  return Boolean(process.env.STUDIO_SUPABASE_URL && process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY)
}

export function studioClient(accessToken?: string) {
  const url = process.env.STUDIO_SUPABASE_URL
  const key = process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('[studio-supabase.ts > studioClient] Configuration du projet du studio absente.')
  // Les lectures publiques ont leur propre cache ; l’authentification et les écritures restent fraîches.
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: {
      ...(accessToken ? { headers: { Authorization: 'Bearer ' + accessToken } } : {}),
      fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
    },
  })
}
