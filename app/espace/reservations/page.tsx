import Link from 'next/link'
import { bookings, confirmed, past, type Entry } from '@/lib/member-bookings'
import { formatSession, paymentLabels } from '@/lib/workshop-types'
import { Claim } from '../Forms'
import styles from '../Space.module.css'

function List({ items }: { items: Entry[] }) {
  return items.map(item => {
    const { day, start, end, price } = formatSession(item)
    const ready = confirmed(item)
    return <article className={styles.row} key={item.request}>
      <p className={styles.date}>{day} · {start} – {end}</p>
      <h2>{item.title} · {item.first}</h2>
      <p>{item.price_cents ? price + ' · ' + paymentLabels[item.payment] : 'Gratuit'} · {ready ? 'Confirmée' : 'En attente de confirmation'}</p>
      <a className={styles.button} href={'/reservation/billet#' + item.request}>{ready ? 'Voir mon QR code' : 'Suivre mon règlement'}</a>
    </article>
  })
}

export default async function Reservations() {
  const items = await bookings()
  const future = items.filter(item => !past(item))
  const history = items.filter(past).reverse()
  return <section className={styles.page}>
    <Link className={styles.back} href="/espace">← Mon espace</Link>
    <h1>Mes <em>réservations</em></h1>
    {future.length ? <List items={future} /> : <p>Aucune réservation à venir.</p>}
    <Link href="/reservation" className={styles.guest}>Réserver un atelier →</Link>
    {history.length > 0 && <><h2>Séances passées</h2><List items={history} /></>}
    <Claim />
  </section>
}
