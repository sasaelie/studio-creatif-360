import Link from 'next/link'
import { requireMember } from '@/lib/member-session'
import { ProfileForm } from '../Forms'
import styles from '../Space.module.css'

export default async function Profile() {
  const { profile } = await requireMember()
  return <section className={styles.page}><div className={styles.paper}>
    <Link className={styles.back} href="/espace">← Mon espace</Link>
    <h1>Mon <em>profil</em></h1>
    <ProfileForm first={profile.first} last={profile.last} email={profile.email} />
    <p className={styles.note}>Ces informations serviront à vos prochaines réservations. Pour changer d’adresse ou fermer votre compte, <Link href="/espace/messages">écrivez à l’équipe</Link>.</p>
  </div></section>
}
