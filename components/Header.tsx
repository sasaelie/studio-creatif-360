'use client'
import { useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useScrolled } from '@/hooks/useScrolled'
import { useHeaderHeight } from '@/hooks/useHeaderHeight'
import { navigation, reservationHref } from '@/data/navigation'
import Container from './ui/Container'
import AccountLinks from './navigation/AccountLinks'
import MobileMenu from './navigation/MobileMenu'
import NavigationThread from './navigation/NavigationThread'
import styles from './Header.module.css'
import Link from 'next/link'
import { CalendarDays, Mail, MessageCircle } from 'lucide-react'
import Brand from './ui/Brand'

export default function Header({ contact }: { contact: { href: string; label: string } }) {
  const path = usePathname()
  const home = path === '/'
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
          {navigation.map(item =>
            <Link key={item.href} href={item.href} aria-current={path === item.href ? 'page' : undefined}>{item.label}</Link>)}
          <AccountLinks path={path} />
          {!home && <Link prefetch={false} href={reservationHref} className={styles.booking}>
            <CalendarDays size={18} aria-hidden="true" /> Réserver
          </Link>}
        </nav>
        <a className={styles.contact} href={contact.href} aria-label={'Contact · ' + contact.label}>
          <Icon size={18} aria-hidden="true" /> Contact
        </a>
        <MobileMenu path={path} className={styles.mobile} />
      </Container>
      <NavigationThread />
    </header>
  )
}
