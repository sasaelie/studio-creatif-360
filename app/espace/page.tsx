import { Suspense } from 'react'
import Link from 'next/link'
import { ArrowRight, KeyRound, Camera, Flower2, Mail, User } from 'lucide-react'
import Calendrier from '@/components/atelier/Calendrier'
import Carnet from '@/components/atelier/Carnet'
import { memberSession } from '@/lib/member-session'
import { unreadMessages } from '@/lib/member-messages'
import { AccessForm, Greeting, ProfileForm } from './Forms'
import { signOut } from './actions'
import styles from './Space.module.css'

async function MessageHint() {
  const count = await unreadMessages(false)
  return count ? count + (count > 1 ? ' nouveaux messages' : ' nouveau message') : 'Écrire à l’équipe'
}

function Leave() {
  return <form action={signOut}><button className={styles.leave}>Se déconnecter</button></form>
}

export default async function Space({ searchParams }: {searchParams: Promise<{mode?: string}>}) {
  const [{ mode },session] = await Promise.all([searchParams,memberSession()])
  if (!session) return <section className={styles.page}>
    <div className={styles.paper}>
      <div className={styles.welcome}>
        <div><p className={styles.kicker}>StudioCréatif360</p><h1>Mon <em>espace</em></h1></div>
        <div className={styles.draw}><Carnet /></div>
      </div>
      <p>Retrouvez vos réservations, vos créations et vos échanges avec l’équipe.</p>
      <AccessForm key={mode} initial={mode === 'signup' || mode === 'reset' ? mode : 'login'} />
    </div>
    <Link href="/reservation" className={styles.guest}>Réserver sans compte →</Link>
  </section>
  if (!session.profile && !session.admin) return <section className={styles.page}><div id="completer" className={styles.paper}>
    <h1>Bienvenue <em>au Studio</em></h1>
    <p>Il reste à compléter votre profil.</p>
    <ProfileForm email={session.email} />
    <Leave />
  </div></section>
  const tiles = [
    { href: '/espace/reservations', title: 'Mes réservations', hint: 'Dates, paiements et QR codes', art: <Calendrier /> },
    { href: '/espace/ateliers', title: 'Mes ateliers', hint: 'Mes activités au Studio', art: <Carnet /> },
    { href: '/espace/messages', title: 'Mes messages', art: <Mail />,
      hint: session.profile ? <Suspense fallback="Écrire à l’équipe"><MessageHint /></Suspense> : 'Écrire à l’équipe' },
    { href: '/espace/cercle?vue=mes-creations', title: 'Mes créations', hint: 'Mon album', art: <Camera /> },
    { href: '/espace/cercle', title: 'Le Cercle', hint: 'Partager, échanger et créer ensemble', art: <Flower2 /> },
    { href: '/espace/profil', title: 'Mon profil', hint: 'Mes coordonnées', art: <User /> },
  ]
  return <section className={styles.page}>
    <header className={styles.head}>
      <div>
        <p className={styles.kicker}>Mon espace</p>
        {session.profile ? <Greeting first={session.profile.first} /> : <h1>Bienvenue <em>au Studio</em></h1>}
      </div>
      <Leave />
    </header>
    <nav className={styles.grid} aria-label="Mon espace">
      {tiles.map(tile => <Link key={tile.href} href={tile.href} prefetch={false}>
        <div className={styles.draw} aria-hidden="true">{tile.art}</div>
        <strong>{tile.title}</strong><span>{tile.hint}</span>
      </Link>)}
      {session.admin && <Link href="/admin" prefetch={false} className={styles.admin}>
        <KeyRound aria-hidden="true" size={23} />
        <strong>Administration</strong>
        <ArrowRight aria-hidden="true" size={20} />
      </Link>}
    </nav>
    {!session.profile && <section id="completer" className={styles.paper}>
      <h2>Mon profil <em>élève</em></h2>
      <p>Pour réserver et échanger comme un élève, complétez votre profil une seule fois. L’administration est déjà accessible.</p>
      <ProfileForm email={session.email} />
    </section>}
    <Link href="/reservation" className={styles.guest}>Réserver un atelier →</Link>
  </section>
}
