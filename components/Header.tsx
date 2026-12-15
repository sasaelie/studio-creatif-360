'use client'
import { useRef } from 'react'
import { useScrolled } from '@/hooks/useScrolled'
import { useHeaderHeight } from '@/hooks/useHeaderHeight'
import { navigation } from '@/data/navigation'
import { ArrowDown } from 'lucide-react'
import Container from './ui/Container'
import MobileMenu from './navigation/MobileMenu'
import styles from './Header.module.css'
import Link from 'next/link'
import Brand from './ui/Brand'

export default function Header() {
  const scrolled = useScrolled()
  const headerRef = useRef<HTMLElement>(null)
  useHeaderHeight(headerRef)

  return (
    <header ref={headerRef} className={[styles.header, scrolled ? styles.scrolled : ""].join(" ")}>
      <Container className={styles.layout}>
        <Link href="/" className={styles.logo} aria-label="Studio Créatif 360 — accueil">
          <Brand />
        </Link>
        <nav aria-label="Navigation principale" className={styles.navigation}>
          {navigation.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          <Link prefetch={false} href="/#programme" className="button-primary">Voir les séances <ArrowDown size={16} aria-hidden="true" /></Link>
        </nav>
        <MobileMenu />
      </Container>
    </header>
  )
}
