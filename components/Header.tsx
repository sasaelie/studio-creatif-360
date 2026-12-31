'use client'
import { useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useScrolled } from '@/hooks/useScrolled'
import { useHeaderHeight } from '@/hooks/useHeaderHeight'
import { navigation } from '@/data/navigation'
import Container from './ui/Container'
import MobileMenu from './navigation/MobileMenu'
import styles from './Header.module.css'
import Link from 'next/link'
import { CalendarDays, Mail, MessageCircle } from 'lucide-react'
import Brand from './ui/Brand'

export default function Header({ contact }: { contact: { href: string; label: string } }) {
  const home = usePathname() === '/'
  const Icon = contact.href.startsWith('mailto:') ? Mail : MessageCircle
  const scrolled = useScrolled()
  const headerRef = useRef<HTMLElement>(null)
  useHeaderHeight(headerRef)

  return (
    <header ref={headerRef} data-home={home || undefined} className={[styles.header, scrolled ? styles.scrolled : ""].join(" ")}>
      <Container className={styles.layout}>
        <Link href="/" className={styles.logo} aria-label="Studio Créatif 360 — accueil">
          <Brand />
        </Link>
        <nav aria-label="Navigation principale" className={styles.navigation}>
          {navigation.map(item => home && (item.href === '/blog' || item.href === '/cours') ? null :
            <Link key={item.href} href={item.href}>{item.label}</Link>)}
          {!home && <Link prefetch={false} href="/#programme" className={styles.booking}>
            <CalendarDays size={18} aria-hidden="true" /> Voir les séances
          </Link>}
        </nav>
        {home && <a className={styles.contact} href={contact.href} aria-label={'Contact · ' + contact.label}>
          <Icon size={18} aria-hidden="true" /> Contact
        </a>}
        <MobileMenu compact={home} />
      </Container>
    </header>
  )
}
