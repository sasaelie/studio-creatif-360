import Link from 'next/link'
import { ChevronRight, MailOpen, Image as Photo } from 'lucide-react'
import { readInbox, readThread } from '@/lib/member-messages'
import Composer from './Composer'
import History, { Refresh } from './History'
import styles from './Messages.module.css'

const date = new Intl.DateTimeFormat('fr-BE', {
  timeZone: 'Europe/Brussels', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

function Sent({ time }: { time: string }) {
  return <time dateTime={time}>{date.format(new Date(time))}</time>
}

function Pages({ url, before, earlier }: { url: string; before: number | null; earlier?: number }) {
  return <nav className={styles.pages} aria-label="Parcourir les échanges">
    {earlier && <Link prefetch={false} className={styles.textLink}
      href={url + (url.includes('?') ? '&' : '?') + 'avant=' + earlier}>Plus anciens</Link>}
    {before ? <Link prefetch={false} href={url} className={styles.textLink}>Les plus récents</Link> : <Refresh />}
  </nav>
}

export async function Inbox({ before }: { before: number | null }) {
  const inbox = await readInbox(before)
  if (!inbox) return <p role="alert">La messagerie est momentanément indisponible. Réessayez dans quelques instants.</p>
  return <>
    <Pages url="/admin/messages" before={before} earlier={inbox.length > 20 ? inbox[19].id : undefined} />
    {!inbox.length && <div className={styles.empty}>
      <MailOpen aria-hidden size={32} />
      <p>Les messages des membres arriveront ici.</p>
    </div>}
    <div className={styles.list}>
      {inbox.slice(0, 20).map(item =>
        <Link key={item.member_id} href={'/admin/messages?fil=' + item.member_id} className={styles.row} prefetch={false}>
          <div>
            <strong>{item.name}</strong>
            <div className={styles.hint}>{item.email}</div>
            <div className={styles.excerpt}>
              {item.photo && <Photo aria-label="Photo jointe" size={18} />}
              <span>{item.body || 'Photo'}</span>
            </div>
            <Sent time={item.sent_at} />
            {item.unread > 0 && <span className={styles.badge}>{item.unread} non lu{item.unread > 1 ? 's' : ''}</span>}
          </div>
          <ChevronRight size={22} aria-hidden />
        </Link>)}
    </div>
  </>
}

export default async function Conversation({ member, before }: { member: string | null; before: number | null }) {
  const thread = await readThread(member, before)
  if (!thread) return <p role="alert">Cette conversation est indisponible. Revenez à votre espace et réessayez.</p>
  const url = member ? '/admin/messages?fil=' + member : '/espace/messages'
  const images = member ? '/admin/messages/photo/' : '/espace/messages/photo/'
  const items = thread.items.slice(0, 20).reverse()
  return <div className={styles.conversation}>
    <div className={styles.threadHeader}>
      <div>
        <h2>{member ? thread.name : 'L’équipe du Studio'}</h2>
        {member && <div className={styles.hint}>{thread.email}</div>}
      </div>
      <Pages url={url} before={before} earlier={thread.items.length > 20 ? items[0].id : undefined} />
    </div>
    {!items.length ? <div className={styles.empty}>
      <MailOpen aria-hidden size={32} />
      <p>{before ? 'Vous avez retrouvé le début du fil.' : 'Un premier mot suffit pour ouvrir la conversation.'}</p>
    </div> : <History latest={items[items.length - 1].id} member={member}>
      {items.map(item => <article key={item.id} className={styles.bubble} data-own={item.from_team === !!member}
        data-message={item.unread ? item.id : undefined}>
        <div className={styles.author}>
          <strong>{item.from_team ? 'Le Studio' : member ? thread.name : 'Vous'}</strong>
          <Sent time={item.sent_at} />
          {item.unread && <span className={styles.badge}>Nouveau</span>}
        </div>
        {item.body && <div className={styles.body}>{item.body}</div>}
        {item.photo && <a className={styles.picture} href={images + item.id} target="_blank" rel="noopener noreferrer">
          <img alt="Agrandir la photo jointe dans un nouvel onglet" src={images + item.id} loading="lazy" />
        </a>}
      </article>)}
    </History>}
    {!before && <Composer key={member ?? 'studio'} member={member} />}
  </div>
}
