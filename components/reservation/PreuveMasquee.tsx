'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { prepareProof } from '@/lib/demo-proof'
import styles from './PreuveMasquee.module.css'

type Props = {
  onSend: (image: File) => Promise<string | void>
  onCancel: () => void
}

const maxBytes = 168_000
const maxEdge = 1440
const band = 5 // hauteur du masque en pourcentage de l’image

function resize(canvas: HTMLCanvasElement, { width, height }: ImageBitmap | HTMLCanvasElement, edge: number) {
  const scale = Math.min(1, edge / Math.max(width, height))
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
}

function draw(canvas: HTMLCanvasElement, source: ImageBitmap, lines: number[]) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Aperçu indisponible')
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  // Remplacer tous les pixels de chaque ligne, y compris les bords du masque.
  ctx.fillStyle = '#292638'
  for (const line of lines) {
    const top = Math.floor((line - band / 2) * canvas.height / 100)
    const bottom = Math.ceil((line + band / 2) * canvas.height / 100)
    ctx.fillRect(0, top, canvas.width, bottom - top)
  }
}

// On réencode les pixels de l’aperçu, sans le nom ni les métadonnées du fichier choisi.
async function compress(preview: HTMLCanvasElement) {
  const copy = document.createElement('canvas')
  try {
    for (const edge of [maxEdge, 1080, 800]) {
      if (!preview.width || !preview.height) return null
      resize(copy, preview, edge)
      const ctx = copy.getContext('2d', { alpha: false })
      if (!ctx) return null
      ctx.drawImage(preview, 0, 0, copy.width, copy.height)
      for (const quality of [.86, .68, .5]) {
        const jpeg = await new Promise<Blob | null>(resolve => copy.toBlob(resolve, 'image/jpeg', quality))
        if (jpeg?.type === 'image/jpeg' && jpeg.size && jpeg.size <= maxBytes) {
          return new File([jpeg], 'justificatif.jpg', { type: 'image/jpeg' })
        }
      }
    }
    return null
  } finally {
    copy.width = copy.height = 0
  }
}

export default function PreuveMasquee({ onSend, onCancel }: Props) {
  const help = useId()
  const chooser = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const source = useRef<ImageBitmap | null>(null)
  const version = useRef(0)
  const [stage, setStage] = useState<'empty' | 'reading' | 'ready' | 'sending'>('empty')
  const [lines, setLines] = useState<number[]>([])
  const [cursor, setCursor] = useState(50)
  const [checked, setChecked] = useState(false)
  const [error, setError] = useState('')
  const locked = stage === 'reading' || stage === 'sending'
  const visible = stage === 'ready' || stage === 'sending'

  function clear(message = '') {
    version.current++
    source.current?.close()
    source.current = null
    if (canvas.current) canvas.current.width = canvas.current.height = 0
    setLines([])
    setCursor(50)
    setChecked(false)
    setError(message)
    setStage('empty')
  }

  useEffect(() => {
    chooser.current?.focus({ preventScroll: true })
    const preview = canvas.current
    const wipe = () => clear()
    window.addEventListener('pagehide', wipe)
    return () => {
      window.removeEventListener('pagehide', wipe)
      version.current++
      source.current?.close()
      source.current = null
      if (preview) preview.width = preview.height = 0
    }
  }, [])

  async function choose(file: File) {
    clear()
    const current = version.current
    setStage('reading')
    try {
      const result = await prepareProof(file, 'virement')
      if (current !== version.current) return
      if ('error' in result) return clear(result.error)
      const image = await createImageBitmap(result.proof.file)
      if (current !== version.current || !canvas.current) return image.close()
      source.current = image
      resize(canvas.current, image, maxEdge)
      draw(canvas.current, image, [])
      setStage('ready')
    } catch {
      if (current === version.current) clear('Aperçu impossible. Essayez une autre capture.')
    }
  }

  function edit(next: number[]) {
    if (locked || !canvas.current || !source.current) return
    setChecked(false)
    setError('')
    try {
      draw(canvas.current, source.current, next)
      setLines(next)
    } catch {
      clear('Masquage impossible. Aucune image transmise.')
    }
  }

  function keyboard(event: KeyboardEvent<HTMLCanvasElement>) {
    if (locked) return
    if (event.key === 'ArrowUp') setCursor(Math.max(0, cursor - 2))
    else if (event.key === 'ArrowDown') setCursor(Math.min(100, cursor + 2))
    else if (event.key === 'Enter' || event.key === ' ') edit([...lines, cursor])
    else return
    event.preventDefault()
  }

  async function send() {
    if (locked || !checked || stage !== 'ready' || !canvas.current) return
    const current = version.current
    setStage('sending')
    setError('')
    try {
      const jpeg = await compress(canvas.current)
      if (current !== version.current) return
      if (!jpeg) return clear('La capture reste trop lourde. Recadrez-la sur le virement puis réessayez.')
      const failure = await onSend(jpeg)
      if (current !== version.current) return
      if (!failure) return clear()
      setError(failure)
    } catch (error) {
      if (current !== version.current) return
      console.warn('[PreuveMasquee.tsx > send] Envoi non confirmé', error instanceof Error ? error.name : typeof error)
      setError('Envoi non confirmé. Vérifiez votre connexion, puis réessayez.')
    }
    setStage('ready')
  }

  return <div className={styles.panel} aria-busy={locked}>
    <label className={styles.choose}>
      {visible ? 'Changer de capture' : 'Choisir ma capture'}
      <input ref={chooser} type="file" accept="image/jpeg,image/png" disabled={locked} onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void choose(file)
      }} />
    </label>
    {!visible && <p role="status">{stage === 'reading' ? 'Préparation de votre aperçu…' : 'JPEG ou PNG, 3 Mo maximum. La capture reste sur votre appareil jusqu’à votre accord.'}</p>}
    <div hidden={!visible}>
      <p id={help}>Le masquage est manuel. Touchez chaque ligne à cacher, y compris votre numéro de compte et votre solde. Gardez visibles le montant, la date, la référence et le bénéficiaire.
        <span className={styles.keys}> Au clavier, déplacez le repère avec les flèches haut et bas, puis appuyez sur Entrée.</span>
      </p>
      <div className={styles.preview}>
        <canvas ref={canvas} tabIndex={locked ? -1 : 0} role="button" aria-label="Masquer une ligne" aria-disabled={locked}
          aria-describedby={help} onKeyDown={keyboard} onClick={event => {
            const rect = event.currentTarget.getBoundingClientRect()
            const line = event.detail ? 100 * (event.clientY - rect.top) / rect.height : cursor
            edit([...lines, line])
          }} />
        <span aria-hidden="true" style={{ top: cursor + '%', height: band + '%' }} />
      </div>
      <span className="sr-only" role="status">{lines.length} masques. Repère à {cursor} % de la hauteur.</span>
      <div className={styles.actions}>
        <button type="button" disabled={locked || !lines.length} onClick={() => edit(lines.slice(0, -1))}>Annuler le dernier masque</button>
        <button type="button" disabled={locked} onClick={() => clear()}>Retirer la capture</button>
      </div>
      <label className={styles.check}>
        <input type="checkbox" required disabled={locked || !visible} checked={checked} onChange={event => setChecked(event.target.checked)} />
        J’ai masqué mon IBAN, mon solde et les autres opérations.
      </label>
      <button type="button" className={styles.send} disabled={locked || !checked} onClick={send}>
        {stage === 'sending' ? 'Envoi en cours…' : 'Envoyer le justificatif'}
      </button>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <button className={styles.cancel} type="button" disabled={stage === 'sending'} onClick={onCancel}>Annuler l’ajout</button>
  </div>
}
