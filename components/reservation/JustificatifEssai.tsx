'use client'

import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { Download, Paperclip, Trash2 } from 'lucide-react'
import { prepareProof } from '@/lib/demo-proof'
import type { DemoAct, DemoProof } from '@/lib/organiser'
import styles from './PaiementEssai.module.css'

type Props = {
  workshop: string
  registration: string
  code: string
  price: string
  act: DemoAct
}

type Selection = { proof: Extract<DemoProof, { kind: 'image' }>; name: string }

// Le document de test passe ensuite par le même sélecteur et les mêmes contrôles.
function downloadExample(code: string, price: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 540
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponible')
  ctx.fillStyle = '#fcf5f7'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#873250'
  ctx.font = 'bold 29px sans-serif'
  ctx.fillText('STUDIOCREATIF360   ·   EXEMPLE FICTIF', 60, 84)
  ctx.fillStyle = '#332937'
  ctx.font = 'bold 54px Georgia, serif'
  ctx.fillText('Virement simulé', 60, 185)
  ctx.font = 'bold 46px sans-serif'
  ctx.fillText(price, 60, 270)
  ctx.font = '33px sans-serif'
  ctx.fillText('Communication   ·   ' + code, 60, 345)
  ctx.fillStyle = '#1e5246'
  ctx.fillText('Test uniquement. Aucun paiement réel.', 60, 462)
  const link = document.createElement('a')
  link.download = 'exemple-studio-' + code + '.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}

function Preview({ selection }: { selection: Selection }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const source = URL.createObjectURL(selection.proof.file)
    setUrl(source)
    return () => URL.revokeObjectURL(source)
  }, [selection])
  return <div className={styles.preview}>
    {url && <img src={url} alt="Aperçu du justificatif sélectionné" />}
    <p role="status"><bdi>{selection.name}</bdi><br />Prêt à envoyer</p>
  </div>
}

export default function JustificatifEssai({ workshop, registration, code, price, act }: Props) {
  const [selection, setSelection] = useState<Selection>()
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const instructions = useId()
  const version = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => () => { version.current++ }, [])

  function reset() {
    version.current++
    setSelection(undefined)
    setError('')
    setChecking(false)
    if (input.current) input.current.value = ''
  }

  async function select(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    reset()
    if (files.length !== 1) {
      setError('Choisissez une seule image.')
      return
    }
    const current = version.current
    setChecking(true)
    const result = await prepareProof(files[0], registration)
    if (current !== version.current) return
    if ('error' in result) setError(result.error)
    else setSelection({ proof: result.proof, name: files[0].name })
    setChecking(false)
  }

  function example() {
    try {
      downloadExample(code, price)
    } catch (reason) {
      console.warn('[JustificatifEssai.tsx > example] Exemple indisponible, type reçu', typeof reason)
      setError('Exemple indisponible. Choisissez une image fictive sur cet appareil.')
    }
  }

  return <div className={styles.proof} aria-busy={checking}>
    <label className={styles.chooser}>
      <Paperclip aria-hidden="true" size={18} />
      {checking ? 'Vérification en cours…' : selection ? 'Changer de fichier' : 'Choisir une image'}
      <input ref={input} className="sr-only" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        aria-describedby={instructions} onChange={select} disabled={checking} />
    </label>
    <p id={instructions}>Une image JPEG ou PNG de 3 Mo maximum.<br />Utilisez uniquement une image fictive.</p>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {selection && <>
      <Preview selection={selection} />
      <button type="button" className={styles.text} onClick={() => { reset(); input.current?.focus() }}>
        <Trash2 size={16} aria-hidden="true" />Retirer le fichier
      </button>
    </>}
    <button type="button" className={styles.main} disabled={checking || !selection}
      onClick={() => {
        if (selection && !checking) act(workshop, registration, { type: 'upload', proof: selection.proof })
      }}>Envoyer le justificatif</button>
    {!selection && <button type="button" className={styles.text} onClick={example}>
      <Download size={16} aria-hidden="true" />Télécharger un exemple
    </button>}
  </div>
}
