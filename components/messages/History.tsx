'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { markAsRead } from './actions'
import styles from './Messages.module.css'

export function Refresh() {
  const router = useRouter()
  useEffect(() => {
    function refresh() { if (document.visibilityState === 'visible') router.refresh() }
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 45_000)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [router])
  return <button type="button" className={styles.textLink} onClick={() => router.refresh()}>Actualiser</button>
}

export default function History({ children, member, latest }: {
  children: ReactNode
  member: string | null
  latest: number
}) {
  const box = useRef<HTMLDivElement>(null)
  const atBottom = useRef(true)
  useEffect(() => {
    const viewport = box.current
    if (!viewport) return
    if (atBottom.current) viewport.scrollTop = viewport.scrollHeight
    function track() {
      if (viewport) atBottom.current = viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 16
    }
    viewport.addEventListener('scroll', track)
    return () => viewport.removeEventListener('scroll', track)
  }, [latest])

  useEffect(() => {
    // Une prélecture Next ou la page cachée d’un téléphone ne vaut pas lecture.
    if (!box.current) return
    const observer = new IntersectionObserver(entries => {
      if (document.visibilityState !== 'visible') return
      const visible = entries.filter(entry => entry.isIntersecting).map(entry => entry.target)
      if (!visible.length) return
      visible.forEach(item => observer.unobserve(item))
      void markAsRead(member, visible.map(item => Number(item.getAttribute('data-message'))))
        .catch(() => { /* Le prochain affichage visible réessaiera. */ })
    })
    box.current.querySelectorAll('[data-message]').forEach(item => observer.observe(item))
    return () => observer.disconnect()
  }, [member, children])

  return <div ref={box} className={styles.history} role="log" tabIndex={0} aria-label="Historique des messages">
    {children}
  </div>
}
