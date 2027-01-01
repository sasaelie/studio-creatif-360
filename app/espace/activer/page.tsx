import { Activate } from '../Forms'
import styles from '../Space.module.css'

export default function Activation() {
  return <section className={styles.page}><div className={styles.paper}>
    <h1>Mon accès <em>au Studio</em></h1>
    <Activate />
  </div></section>
}
