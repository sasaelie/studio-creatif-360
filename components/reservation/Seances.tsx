import { randomUUID } from 'node:crypto'
import { getWorkshopContact } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { listWorkshops } from '@/lib/workshops'
import { formatSession } from '@/lib/workshop-types'
import { studioScope } from '@/lib/studio-scope'
import Inscription from './Inscription'
import styles from './Seances.module.css'
import buttons from '../ui/ActionLink.module.css'

export default async function Seances({ compact = false }: { compact?: boolean }) {
  const [sessions, contact] = await Promise.all([listWorkshops(), getPublicContact()])
  const action = getWorkshopContact(contact)
  return <div data-seances="" className={styles.list}>
    {!sessions?.length ? <div className={styles.empty}>
      <p role="status">{!sessions ? 'Les disponibilités sont momentanément indisponibles.' :
        compact ? 'Les prochaines dates seront annoncées ici.' : 'Aucune séance publiée pour le moment.'}</p>
      {!compact && <a className={buttons.action} href={action.href} aria-label={action.label}>Poser une question</a>}
    </div> : <>
      {studioScope() === 'preview' && <p className={styles.preview}>Aperçu de démonstration. Utilisez des coordonnées fictives. Aucune inscription réelle.</p>}
      {sessions.map(session => {
        const { day, start, end, price } = formatSession(session)
        return <article className={styles.session} key={session.id}>
          <div className={styles.overview}>
            <div>
              <time dateTime={session.starts_at}>{day} · {start} – {end}</time>
              <h3>{session.title}</h3>
              <p>{session.audience === 'enfants' ? 'Enfants' : 'Adultes'} · {session.minutes / 60 % 1 === 0 ? session.minutes / 60 + ' h' : session.minutes + ' min'} · {price} par personne</p>
            </div>
            {session.remaining > 0 && <span className={styles.count}>{session.remaining === 1 ? 'Dernière place' : session.remaining + ' places libres'}</span>}
          </div>
          <Inscription session={session} request={randomUUID()} />
        </article>
      })}
    </>}
  </div>
}
