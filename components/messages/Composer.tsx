'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Send, X } from 'lucide-react'
import { sendMessage } from './actions'
import { preparePhoto } from './photo'
import styles from './Messages.module.css'

export default function Composer({ member }: { member: string | null }) {
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const pendingRequest = useRef('')
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [invalidPhoto, setInvalidPhoto] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!photo) return setPreview('')
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  function edited() {
    pendingRequest.current = ''
    setSent(false)
    setError('')
  }

  async function selectPhoto(file?: File) {
    if (busy) return
    edited()
    setPhoto(null)
    setInvalidPhoto(false)
    if (fileInput.current) fileInput.current.value = ''
    if (!file) return
    setBusy('Préparation…')
    try {
      const prepared = await preparePhoto(file)
      if ('error' in prepared) {
        setInvalidPhoto(true)
        setError(prepared.error)
      } else setPhoto(prepared.file)
    } catch {
      setInvalidPhoto(true)
      setError('Impossible de préparer cette image. Choisissez une autre photo.')
    } finally {
      setBusy('')
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || invalidPhoto || (!text.trim() && !photo)) return
    setBusy('Envoi…')
    setError('')
    setSent(false)
    try {
      const payload = new FormData()
      payload.set('body', text)
      if (photo) payload.set('photo', photo)
      // Réessayer le même envoi après une coupure ne doit pas créer un doublon.
      pendingRequest.current ||= crypto.randomUUID()
      const warning = await sendMessage(member, pendingRequest.current, payload)
      if (warning) return setError(warning)
      pendingRequest.current = ''
      setText('')
      setPhoto(null)
      setSent(true)
      router.refresh()
    } catch {
      setError('Envoi non confirmé. Vérifiez votre connexion, puis réessayez.')
    } finally {
      setBusy('')
    }
  }

  return <form className={styles.form} onSubmit={send} aria-busy={!!busy}>
    <label htmlFor="correspondance">{member ? 'Votre réponse' : 'Votre message'}</label>
    <textarea id="correspondance" value={text} disabled={!!busy} rows={3} maxLength={2000}
      placeholder={member ? 'Écrire une réponse…' : 'Une idée, une question sur votre projet…'}
      onChange={event => { if (!invalidPhoto) edited(); setText(event.target.value) }} />
    <div className={styles.hint} id="aide-photo">
      Une photo JPEG ou PNG de 3 Mo maximum. Gardez les justificatifs bancaires dans votre réservation.
    </div>
    {preview && <img className={styles.preview} src={preview} alt="Aperçu de la photo à envoyer" />}
    <div className={styles.controls}>
      <input ref={fileInput} hidden type="file" accept="image/jpeg,image/png" disabled={!!busy}
        onChange={event => void selectPhoto(event.target.files?.[0])} />
      {photo || invalidPhoto
        ? <button className={styles.attach} type="button" disabled={!!busy} onClick={() => void selectPhoto()}>
          <X size={19} aria-hidden /> Retirer la photo
        </button>
        : <button className={styles.attach} type="button" aria-describedby="aide-photo" disabled={!!busy}
          onClick={() => fileInput.current?.click()}><Camera size={19} aria-hidden /> Joindre une photo</button>}
      <button className={styles.send} type="submit" disabled={!!busy || invalidPhoto || (!text.trim() && !photo)}>
        <Send size={18} aria-hidden /> {busy || 'Envoyer'}
      </button>
    </div>
    {error && <span role="alert" className={styles.error}>{error}</span>}
    <span role="status">{sent ? 'Message envoyé.' : ''}</span>
  </form>
}
