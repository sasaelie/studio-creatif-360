'use client'
import styles from './Space.module.css'

export default function MemberError({ reset }: {reset: () => void}) {
  return <section className={styles.page}><div className={styles.paper}>
    <h1>Mon <em>espace</em></h1>
    <p role="alert">Nous n’avons pas pu ouvrir cette page. Vérifiez votre connexion puis réessayez.</p>
    <button className={styles.button} onClick={reset}>Réessayer</button>
  </div></section>
}
