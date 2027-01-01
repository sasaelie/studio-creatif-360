'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { navigation, reservationHref } from '@/data/navigation'
import { CalendarDays, X } from 'lucide-react'
import AccountLinks from './AccountLinks'
import styles from './MobileMenu.module.css'

function Flower() {
  return <g className={styles.flower} fill="#f3a5bf" stroke="#833455" strokeWidth="2.4">
    <path d="M0 -7C-12 -26 12 -27 5 -8C22 -20 27 4 9 2C26 14 4 27 2 10C-6 28 -23 10 -8 4C-28 1 -14 -19 0 -7Z" />
    <circle cx="1" cy="1" r="5.5" fill="#ffda85" />
  </g>
}

const illustrations = {
  '/ateliers': <>
    <path d="M22 10V4h6v6M10 19v8" fill="#ed92ac" />
    <path d="M4 28h17V17h-7v5H6L5 12q0-3 3-3h19q3 0 3 3l2 20H4Z" fill="#fff9ee" />
    <path d="M14 9h13q3 0 3 3v2H14Z" fill="#efa3b7" />
    <circle cx="26" cy="20" r="3" fill="#b9ddcf" />
    <path d="M9 26h8l-1 7H6Z" fill="#bbaddf" />
  </>,
  '/cours': <>
    <rect x="5" y="6" width="26" height="21" rx="3" fill="#c6b5e5" />
    <rect x="8" y="9" width="20" height="14" rx="1" fill="#fffbf6" />
    <path d="M16 12l6 4-6 4Z" fill="#ee97ae" />
    <path d="M2 26h32q0 5-5 5H7q-5 0-5-5Z" fill="#f2edf9" />
  </>,
  '/patron-gratuit': <g transform="rotate(8 18 18)">
    <path d="M6 3h16l8 8v22H6Z" fill="#fff3cd" />
    <path d="M22 3v8h8" fill="#efb970" />
    <path d="M12 11v17h12v-8q-8 0-8-9Z" strokeDasharray="2 2" fill="#f7bfcd" />
  </g>,
  '/blog': <g transform="rotate(-8 18 18)">
    <rect x="7" y="4" width="22" height="27" rx="3" fill="#ef9cb6" />
    <path d="M29 26H10q-5 2-1 5h20ZM12 5v21" fill="#fffbf6" />
    <path d="M20 29v5l3-2 2 2v-5" fill="#b9ddcf" />
    <path d="M20 13c-6-6-9 2 0 7 9-5 6-13 0-7Z" fill="#fff4dd" />
  </g>,
  '/notre-mission': <>
    <path d="M15 10C9-2-10 13 14 26 37 15 24-1 15 10Z" fill="#b9ddcf" />
    <path d="M23 18c-6-10-19 1 0 13 20-12 6-23 0-13Z" fill="#f4a8ba" />
    <path d="M26 9l2-4m2 6 3-1" stroke="#aa4565" />
  </>,
  '/localisation': <>
    <path d="M3 19l10-4 10 4 10-4v14l-10 4-10-4-10 4Z" fill="#c1dfd2" />
    <path d="M13 15v14l10 4V19Z" fill="#fff3d4" />
    <path d="M18 25S9 17 9 12a9 9 0 1 1 18 0c0 5-9 13-9 13Z" fill="#ef95ae" />
    <circle cx="18" cy="12" r="3.5" fill="#fffcf8" />
  </>,
} satisfies Record<typeof navigation[number]['href'], ReactNode>

export default function MobileMenu({ path, className }: { path: string; className: string }) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  function openMenu() {
    const dialog = dialogRef.current
    if (!dialog) {
      console.error('[MobileMenu.tsx > openMenu] Dialogue introuvable ; valeur reçue :', dialog)
      return
    }
    if (!dialog.open) {
      // Le dialogue natif gère le focus, la touche Échap et le contenu inerte.
      dialog.showModal()
      setOpen(true)
    }
  }

  function closeMenu() {
    const dialog = dialogRef.current
    if (!dialog) {
      console.error('[MobileMenu.tsx > closeMenu] Dialogue introuvable ; valeur reçue :', dialog)
      return
    }
    dialog.close()
  }

  function keepFocusInMenu(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return
    const controls = event.currentTarget.querySelectorAll<HTMLElement>('button, a[href]')
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (!first || !last) {
      console.error('[MobileMenu.tsx > keepFocusInMenu] Aucun contrôle disponible ; valeur reçue :', controls.length)
      return
    }
    // Certains navigateurs passent par le document entre deux cycles du dialogue natif.
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  useEffect(() => {
    const trigger = triggerRef.current
    if (!trigger || !open || !window.ResizeObserver) return
    // Le menu horizontal revient dès que le texte tient dans l’en-tête.
    const observer = new ResizeObserver(() => {
      if (!trigger.offsetWidth) dialogRef.current?.close()
    })
    observer.observe(trigger)
    return () => observer.disconnect()
  }, [open])

  return <div className={className}>
    <button ref={triggerRef} type="button" className={styles.trigger} aria-label="Menu" aria-expanded={open} aria-controls="mobile-menu" aria-haspopup="dialog" onClick={openMenu}>
      <span>Menu</span>
      <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
        <circle cx="22" cy="22" r="21" fill="#fbe7ec" />
        <path d="M12 15q8-1 17-.5M11 22q10-.6 21 0M12 29q7-.5 14 0"
          fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
        <g transform="translate(36 8) scale(.5)"><Flower /></g>
      </svg>
    </button>
    <dialog ref={dialogRef} id="mobile-menu" aria-labelledby="mobile-menu-title" className={styles.dialog} onKeyDown={keepFocusInMenu} onClose={() => setOpen(false)} onClick={event => {
      if (event.target === event.currentTarget) closeMenu()
    }}>
      <div className={styles.panel}>
        <div className={styles.heading}>
          <h2 id="mobile-menu-title">Le menu</h2>
          <svg className={styles.thread} aria-hidden="true" viewBox="0 0 112 44">
            <path d="M2 31C35 34 64 6 48 7S37 44 88 21" stroke="#c9587e" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <g transform="translate(93 19) scale(.84)"><Flower /></g>
          </svg>
          <button type="button" className={styles.close} aria-label="Fermer" onClick={closeMenu} autoFocus>
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Navigation mobile" className={styles.links}>
          <AccountLinks path={path} onNavigate={closeMenu} />
          {navigation.map(({ href, label }) => <Link key={href} href={href} onClick={closeMenu}
            className={styles.page} aria-current={href === path ? 'page' : undefined}>
            <svg aria-hidden="true" viewBox="0 0 36 36" strokeWidth="1.45" stroke="#433858" strokeLinecap="round" strokeLinejoin="round">
              {illustrations[href]}
            </svg>
            {label}
          </Link>)}
          <Link prefetch={false} href={reservationHref} className={styles.booking} onClick={closeMenu}>
            <CalendarDays size={18} aria-hidden="true" /> Réserver
          </Link>
        </nav>
      </div>
    </dialog>
  </div>
}
