import 'server-only'
import { workshopAdmin } from './admin-workshops'
import { requireMember } from './member-session'
import { studioScope } from './studio-scope'
import { studioClient } from './studio-supabase'
import { openPhoto } from '@/components/messages/photo-server'

type Message = {
  id: number
  body: string
  sent_at: string
  photo: boolean
  unread: boolean
  from_team: boolean
}
type Thread = { name: string; email: string; items: Message[] }
type Conversation = Omit<Message, 'unread' | 'from_team'> & {
  name: string; email: string; member_id: string; unread: number
}

export function validMember(id: unknown): id is string {
  return typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)
}

export function cursor(value: unknown) {
  return typeof value === 'string' && /^[1-9][0-9]{0,14}$/.test(value) ? Number(value) : null
}

// Un identifiant de membre n’est transmis que depuis l’espace organisateur.
// Les RPC contrôlent à nouveau la destination avec l’identité authentifiée.
type Method = 'thread' | 'inbox' | 'unread' | 'photo' | 'seen' | 'send'
export async function messageRpc(admin: boolean, method: Method, args: Record<string, unknown>) {
  const client = admin ? await workshopAdmin() : studioClient((await requireMember()).token)
  const name = method === 'send' ? 'studio_send_message' : 'studio_message_' + method
  try {
    const { data, error } = await client.rpc(name, { ...args, p_scope: studioScope() })
    if (!error) return data
    console.error('[member-messages.ts > messageRpc] Opération refusée, fonction et code', name, error.code)
  } catch (error) {
    console.error('[member-messages.ts > messageRpc] Service indisponible, fonction et type', name, error instanceof Error ? error.name : typeof error)
  }
  return null
}

export async function unreadMessages(admin: boolean): Promise<number> {
  const count = await messageRpc(admin, 'unread', { p_team: admin })
  return Number.isSafeInteger(count) && count > 0 ? count : 0
}

function validItem(item: Message | Conversation) {
  return item && Number.isSafeInteger(item.id) && typeof item.body === 'string' &&
    typeof item.photo === 'boolean' && Number.isFinite(Date.parse(item.sent_at))
}

export async function readInbox(before: number | null): Promise<Conversation[] | null> {
  const items = await messageRpc(true, 'inbox', { p_before: before })
  return Array.isArray(items) && items.every(item => validItem(item) && validMember(item.member_id) &&
    typeof item.name === 'string' && typeof item.email === 'string' && Number.isSafeInteger(item.unread)) ? items : null
}

export async function readThread(member: string | null, before: number | null): Promise<Thread | null> {
  const thread = await messageRpc(member !== null, 'thread', { p_member: member, p_before: before })
  return thread && typeof thread.name === 'string' && typeof thread.email === 'string' &&
    Array.isArray(thread.items) && thread.items.every((item: Message) => validItem(item) &&
      typeof item.from_team === 'boolean' && typeof item.unread === 'boolean') ? thread : null
}

export async function messagePhoto(admin: boolean, param: string) {
  const id = cursor(param)
  const jpeg = id && await openPhoto(await messageRpc(admin, 'photo', { p_id: id, p_team: admin }))
  const headers = {
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin', 'Referrer-Policy': 'no-referrer',
  }
  if (!jpeg) return new Response(null, { status: 404, headers })
  return new Response(new Uint8Array(jpeg), { headers: { ...headers, 'Content-Type': 'image/jpeg' } })
}
