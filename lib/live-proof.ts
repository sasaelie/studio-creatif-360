import { RealtimeClient } from '@supabase/supabase-js'
import { proofAccess, type ProofParty } from '@/app/reservation/preuve'
import { prepareProof } from './demo-proof'

const maxBytes = 168000
const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id)
type Viewer = {
  onReady: (ready: boolean) => void
  onImage: (file: File) => Promise<void>
  onShown: () => void
  onClose: (reason: string) => void
}

function encode(bytes: Uint8Array) {
  let text = ''
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...Array.from(bytes.subarray(i, i + 8192)))
  return btoa(text)
}

async function unpack(key: CryptoKey, id: string, value: unknown) {
  if (typeof value !== 'string' || value.length > 4 * Math.ceil((maxBytes + 28) / 3)) return null
  const bytes = Uint8Array.from(atob(value), c => c.charCodeAt(0))
  if (bytes.length < 29 || bytes.length > maxBytes + 28) return null
  const content = await crypto.subtle.decrypt({
    name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: new TextEncoder().encode(id),
  }, key, bytes.slice(12))
  // Même contrôle du format et des dimensions des deux côtés.
  const result = await prepareProof(new File([content], 'preuve.jpg', { type: 'image/jpeg' }), 'direct')
  return 'proof' in result ? result.proof.file : null
}

// Une seule image par ouverture. Ni historique, ni rattrapage HTTP, ni stockage.
// La clé ne fait jamais partie du nom de canal ni des messages Realtime.
export async function connectProof(party: ProofParty, view: Viewer, signal: AbortSignal) {
  const access = await proofAccess(party)
  if (signal.aborted || !access || !crypto.subtle) throw new Error('Direct indisponible.')
  const receiving = 'booking' in party
  const raw = Uint8Array.from(access.secret.match(/../g)!, pair => parseInt(pair, 16))
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, [receiving ? 'decrypt' : 'encrypt'])
  raw.fill(0)
  if (signal.aborted) return
  const socket = new RealtimeClient(access.endpoint, {
    params: { apikey: access.publishable }, vsn: '1.0.0', timeout: 5000,
    fetch: async () => { throw new Error('Connexion directe requise.') },
  })
  const channel = socket.channel('preuve-' + access.room, { config: { broadcast: { ack: true, self: false } } })
  let id = receiving ? String(crypto.randomUUID()) : ''
  let lastReady = 0
  let used = false
  let interval: number | undefined
  let timeout: number | undefined
  const failed = () => {
    if (!signal.aborted) view.onClose('Direct interrompu. La vérification du virement reste possible sur le compte de l’ASBL.')
  }
  async function send(kind: string, photo?: string) {
    if (!id || signal.aborted || !socket.isConnected()) throw new Error('Direct fermé.')
    const result = await channel.send({ type: 'broadcast', event: 'direct', payload: { kind, id, photo } })
    if (result !== 'ok') throw new Error('Présentation non confirmée.')
  }
  signal.addEventListener('abort', () => {
    clearInterval(interval)
    clearTimeout(timeout)
    void socket.disconnect()
  }, { once: true })
  channel.on('broadcast', { event: 'direct' }, async ({ payload }) => {
    if (signal.aborted || !validId(payload?.id)) return
    if (!receiving && !used && payload.kind === 'ready') {
      id = payload.id
      lastReady = Date.now()
      view.onReady(true)
    } else if (payload.id === id && !receiving && used && payload.kind === 'shown') {
      clearTimeout(timeout)
      view.onShown()
    } else if (receiving && !used && payload.id === id && payload.kind === 'image') {
      used = true
      clearInterval(interval)
      try {
        const file = await unpack(key, id, payload.photo)
        if (!file || signal.aborted) return failed()
        await view.onImage(file)
        if (!signal.aborted) await send('shown')
      } catch { failed() }
    }
  })
  channel.subscribe(status => {
    if (signal.aborted) return
    if (status !== 'SUBSCRIBED') return failed()
    if (receiving) {
      const invite = () => { void send('ready').catch(failed) }
      invite()
      interval = window.setInterval(invite, 2200)
    } else {
      interval = window.setInterval(() => {
        if (!used && lastReady && Date.now() - lastReady > 7000) failed()
      }, 1500)
    }
  })

  return async (jpeg: Uint8Array) => {
    if (receiving || used || !id || Date.now() - lastReady > 7000 || !jpeg.length || jpeg.length > maxBytes) {
      failed()
      return
    }
    used = true
    try {
      // Un nouveau vecteur pour chaque image. L’ouverture du visualiseur
      // détermine quelles données peuvent être affichées une seule fois.
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const packet = await crypto.subtle.encrypt({
        name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(id),
      }, key, jpeg)
      const bytes = new Uint8Array(12 + packet.byteLength)
      bytes.set(iv)
      bytes.set(new Uint8Array(packet), 12)
      timeout = window.setTimeout(failed, 10000)
      await send('image', encode(bytes))
    } catch { failed() }
    finally { jpeg.fill(0) }
  }
}
