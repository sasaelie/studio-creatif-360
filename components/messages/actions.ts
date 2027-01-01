'use server'

import { messageRpc, validMember } from '@/lib/member-messages'
import { readPhoto } from './photo-server'

export async function sendMessage(member: string | null, request: string, form: FormData) {
  const invalid = 'Vérifiez votre message et sa photo avant de réessayer.'
  if (!(form instanceof FormData) || !validMember(request) || (member !== null && !validMember(member))) return invalid
  const body = form.get('body')
  const file = form.get('photo')
  if (typeof body !== 'string' || body.length > 2000 || body.includes('\0') || form.getAll('body').length !== 1 ||
      form.getAll('photo').length > 1 || (!body.trim() && !file)) return invalid
  const photo = file instanceof File ? await readPhoto(file) : null
  if (file !== null && !photo) return 'Photo illisible. Choisissez une autre image JPEG ou PNG.'
  const result = await messageRpc(member !== null, 'send', {
    p_member: member, p_request: request, p_body: body.trim(), p_photo: photo,
  })
  if (result === 'sent') return null
  if (result === 'invalid') return invalid
  if (result === 'wait') return 'Plusieurs messages viennent de partir. Réessayez dans une minute.'
  if (result === 'quota') return 'Vous avez envoyé 30 photos en 24 heures. Réessayez plus tard ou retirez la photo.'
  return 'Envoi non confirmé. Gardez cette page ouverte et réessayez.'
}

export async function markAsRead(member: string | null, ids: number[]) {
  if ((member !== null && !validMember(member)) || !Array.isArray(ids) || !ids.length || ids.length > 20 ||
      !ids.every(id => Number.isSafeInteger(id) && id > 0)) return false
  return (await messageRpc(member !== null, 'seen', { p_member: member, p_ids: ids })) === true
}
