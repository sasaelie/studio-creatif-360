import 'server-only'
import { openPhoto } from '@/components/messages/photo-server'
import { workshopAdmin } from './admin-workshops'
import { requireMember } from './member-session'
import { studioScope } from './studio-scope'
import { studioClient } from './studio-supabase'
import { validRequest } from './ticket'

export type Group = { id: string; title: string; starts_at: string }
type Note = { id: string; body: string; author: string; mine: boolean; published: boolean }
export type Creation = Note & {
  title: string | null; starts_at: string | null; created: string; challenge: string | null
  flowers: number; encouraged: boolean; notes: Note[]
}
type Feed = { posts: Creation[]; groups: Group[]; month: string; more: boolean }

export async function circleClient(team: boolean) {
  return team ? workshopAdmin() : studioClient((await requireMember()).token)
}

export async function circleRpc(client: ReturnType<typeof studioClient>, method: 'feed' | 'photo' | 'change',
  params: Record<string, unknown>): Promise<unknown> {
  try {
    const { error, data } = await client.rpc('studio_circle_' + method, { ...params, p_scope: studioScope() })
    if (!error) return data
    console.error('[member-circle.ts > circleRpc] Opération refusée, fonction et code', method, error.code)
  } catch (error) {
    console.error('[member-circle.ts > circleRpc] Service indisponible, fonction et type', method,
      error instanceof Error ? error.name : typeof error)
  }
  return null
}

function validNote(note: Note) {
  return Boolean(note && validRequest(note.id) && typeof note.body === 'string' && typeof note.author === 'string'
    && typeof note.mine === 'boolean' && typeof note.published === 'boolean')
}

export async function circleFeed(team: boolean, view: string, page: number, group: string | null): Promise<Feed | null> {
  const feed = await circleRpc(await circleClient(team), 'feed', {
    p_view: view, p_page: page, p_group: group,
  }) as Feed | null
  const month = /^\d{4}-(0[1-9]|1[0-2])$/
  if (!feed || !month.test(feed.month) || typeof feed.more !== 'boolean'
    || !Array.isArray(feed.groups) || !feed.groups.every(g => g && validRequest(g.id)
      && typeof g.title === 'string' && Number.isFinite(Date.parse(g.starts_at)))
    || !Array.isArray(feed.posts) || !feed.posts.every(post => validNote(post)
      && Number.isFinite(Date.parse(post.created)) && Number.isSafeInteger(post.flowers)
      && typeof post.encouraged === 'boolean' && (post.title === null || typeof post.title === 'string')
      && (post.starts_at === null || Number.isFinite(Date.parse(post.starts_at)))
      && (post.challenge === null || month.test(post.challenge))
      && Array.isArray(post.notes) && post.notes.every(validNote))) return null
  return feed
}

export async function circlePhoto(team: boolean, id: string) {
  const headers = {
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin', 'Referrer-Policy': 'no-referrer',
  }
  const bytes = validRequest(id) && await openPhoto(await circleRpc(await circleClient(team), 'photo', { p_id: id, p_team: team }))
  if (!bytes) return new Response(null, { status: 404, headers })
  return new Response(new Uint8Array(bytes), { headers: { ...headers, 'Content-Type': 'image/jpeg' } })
}
