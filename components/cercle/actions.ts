'use server'

import { revalidatePath } from 'next/cache'
import { circleClient, circleRpc } from '@/lib/member-circle'
import { validRequest } from '@/lib/ticket'
import { readPhoto } from '@/components/messages/photo-server'

function value(form: FormData, key: string) {
  const items = form.getAll(key)
  return items.length === 1 && typeof items[0] === 'string' ? items[0].trim() : ''
}

export async function circleAction(team: boolean, form: FormData) {
  if (typeof team !== 'boolean' || !(form instanceof FormData)) return 'invalid'
  const command = value(form, 'command')
  const allowed = team ? ['approve', 'approve-note', 'remove', 'remove-note']
    : ['create', 'note', 'flower', 'unflower', 'remove', 'remove-note']
  if (!allowed.includes(command)) return 'invalid'
  const id = value(form, 'id')
  const text = value(form, 'body')
  const group = value(form, 'group')
  if (command !== 'create' && !validRequest(id)) return 'invalid'
  if (command === 'create' && (value(form, 'rights') !== 'yes' || !group || group !== 'all' && !validRequest(group))) return 'invalid'
  if (command === 'create' || command === 'note') {
    if (text.length < 2 || text.length > (command === 'create' ? 500 : 350)) return 'invalid'
    if (/@|https?:\/\/|www\.|(?:\d[ ./+-]*){8}/i.test(text)) return 'contact'
  }
  const client = await circleClient(team)
  let photo: string | null = null
  if (command === 'create') {
    const [image, ...extra] = form.getAll('photo')
    if (!(image instanceof File) || extra.length || !(photo = await readPhoto(image))) return 'photo'
  }
  const status = await circleRpc(client, 'change', {
    p_team: team,
    p_command: command, p_id: command === 'create' ? null : id, p_photo: photo,
    p_group: command === 'create' && group !== 'all' ? group : null,
    p_body: ['create', 'note'].includes(command) ? text : null,
    p_challenge: command === 'create' && value(form, 'challenge') === 'yes',
  })
  if (status === 'done' || status === 'submitted') {
    revalidatePath('/espace/cercle')
    revalidatePath('/admin/cercle')
    return status
  }
  return status === 'limited' || status === 'invalid' ? status : 'unavailable'
}
