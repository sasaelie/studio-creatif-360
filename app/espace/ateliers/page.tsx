import Link from 'next/link'
import { bookings, confirmed, past, type Entry } from '@/lib/member-bookings'
import { formatSession } from '@/lib/workshop-types'
import styles from '../Space.module.css'

export default async function Workshops() {
  const groups = new Map<string,Entry[]>()
  for (const item of (await bookings()).filter(confirmed)) {
    const label = item.title + ' · ' + item.audience
    groups.set(label, [...(groups.get(label) ?? []),item])
  }
  return <section className={styles.page}>
    <Link href="/espace" className={styles.back}>← Mon espace</Link>
    <h1>Mes <em>ateliers</em></h1>
    {!groups.size && <p>Vos activités apparaîtront ici dès votre première réservation confirmée.</p>}
    {Array.from(groups, ([label,items]) => {
      const next = items.find(item => !past(item))
      const slot = formatSession(next ?? items[items.length - 1])
      return <article className={styles.row} key={label}>
        <h2>{label}</h2>
        <p>{items.length} {items.length > 1 ? 'inscriptions confirmées' : 'inscription confirmée'}</p>
        <p>{next ? 'Prochain rendez-vous' : 'Dernière séance'} le {slot.day} à {slot.start}.</p>
        <Link href="/espace/reservations" className={styles.back}>Mes réservations →</Link>
      </article>
    })}
    <Link href="/reservation" className={styles.guest}>Choisir un nouvel atelier →</Link>
  </section>
}
