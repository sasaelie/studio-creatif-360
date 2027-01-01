'use client'

import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import styles from './PasswordField.module.css'

type Props = {
  id: string
  label: string
  name?: 'password' | 'confirmation'
  autoComplete: 'current-password' | 'new-password'
  hint?: string
}

export default function PasswordField({ id, label, name = 'password', autoComplete, hint }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [visible, setVisible] = useState(false)
  const creating = autoComplete === 'new-password'
  const target = name === 'confirmation' ? 'la confirmation du mot de passe' : 'le mot de passe'
  const action = (visible ? 'Masquer ' : 'Afficher ') + target
  const Icon = visible ? EyeOff : Eye

  useEffect(() => {
    if (!visible) return
    const form = input.current?.form
    const hide = () => setVisible(false)
    const onVisibilityChange = () => { if (document.hidden) hide() }
    document.addEventListener('visibilitychange', onVisibilityChange)
    form?.addEventListener('submit', hide)
    form?.addEventListener('reset', hide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      form?.removeEventListener('submit', hide)
      form?.removeEventListener('reset', hide)
    }
  }, [visible])

  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <div className={styles.control}>
      <input ref={input} className={styles.password} id={id} name={name} type={visible ? 'text' : 'password'}
        required autoComplete={autoComplete} minLength={creating ? 12 : undefined} maxLength={creating ? 72 : 512}
        autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby={hint ? id + '-hint' : undefined} />
      <button type="button" className={styles.toggle} aria-controls={id} aria-label={action} title={action}
        onPointerDown={event => {
          // Garder le clavier et le point d’insertion pendant la frappe sur mobile.
          if (document.activeElement === input.current) event.preventDefault()
        }}
        onClick={() => setVisible(value => !value)}>
        <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
    {hint && <small id={id + '-hint'}>{hint}</small>}
  </div>
}
