'use client'

import { useFormStatus } from 'react-dom'

export default function SubmitButton({ className, label, pendingLabel }: {
  className: string; label: string; pendingLabel: string
}) {
  const { pending } = useFormStatus()
  return <button type="submit" className={className} disabled={pending} aria-busy={pending}>
    {pending ? pendingLabel : label}
  </button>
}
