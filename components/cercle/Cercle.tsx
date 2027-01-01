import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { circleFeed, type Creation, type Group } from '@/lib/member-circle'
import { validRequest } from '@/lib/ticket'
import Form from './Form'
import styles from './Cercle.module.css'

export type Query = { vue?: string; groupe?: string; page?: string }

const challenges = [
  'Inventez une poche pour un tout petit trésor.',
  'Réunissez deux chutes de tissu qui ne se seraient jamais rencontrées.',
  'Dessinez la première fleur que vous croisez en chemin.',
  'Transformez un jour de pluie en motif à répéter.',
  'Faites tenir tout un jardin sur un carré de tissu.',
  'Cherchez trois nuances de soleil dans votre boîte à crayons.',
  'Créez une carte postale avec du fil et du papier.',
  'Imaginez une seconde vie pour un vêtement oublié.',
  'Habillez un carnet de vos couleurs préférées.',
  'Dessinez une feuille, puis inventez-lui des nervures en fil.',
  'Glissez une touche de lumière dans une création en noir et blanc.',
  'Fabriquez un petit cadeau avec ce qui reste dans vos tiroirs.',
]
const session = new Intl.DateTimeFormat('fr-BE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Brussels' })
const month = new Intl.DateTimeFormat('fr-BE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const challengeName = (key: string) => month.format(new Date(key + '-01T12:00Z'))
const groupsLabel = (title: string, start: string) => title + ' · ' + session.format(new Date(start))

function Share({ groups, group, challenge }: { groups: Group[]; group: string | null; challenge: boolean }) {
  return <details className={styles.share}>
    <summary><Plus size={21} aria-hidden="true" /> Partager une création</summary>
    <Form command="create" button="Envoyer pour validation">
      <label>Photo de votre création
        <input type="file" name="photo" accept="image/jpeg,image/png" required />
        <small>JPEG ou PNG, 3 Mo maximum. Cadrez uniquement votre ouvrage.</small>
      </label>
      <label>Un mot sur votre création
        <textarea name="body" minLength={2} maxLength={500} required rows={3}
          placeholder="Décrivez votre ouvrage ou demandez un conseil…" />
      </label>
      <label>Qui pourra la voir après validation par l’équipe ?
        <select name="group" required defaultValue={group || (groups.length ? '' : 'all')}>
          {groups.length > 0 && <option disabled value="">Choisir où partager</option>}
          <option value="all">Tous les membres du Cercle</option>
          {groups.map(g => <option value={g.id} key={g.id}>Ma séance · {groupsLabel(g.title, g.starts_at)}</option>)}
        </select>
      </label>
      <label className={styles.check}><input type="checkbox" name="challenge" value="yes" defaultChecked={challenge} />
        Je participe au défi du mois.</label>
      <label className={styles.check}><input type="checkbox" name="rights" required value="yes" />
        Je peux partager cette photo. Elle ne montre personne et je n’ai inclus ni nom ni coordonnées.</label>
      <small>Votre pseudonyme est automatique. Vous pouvez retirer votre photo et les commentaires associés depuis « Mes créations ».</small>
    </Form>
  </details>
}

function Remove({ id, team, note = false }: { id: string; team: boolean; note?: boolean }) {
  return <details className={styles.withdraw}>
    <summary>Retirer {note ? 'ce mot' : 'la création'}</summary>
    {!note && <p>La photo et les commentaires seront supprimés définitivement.</p>}
    <Form id={id} team={team} command={note ? 'remove-note' : 'remove'} button="Confirmer le retrait" />
  </details>
}

function Card({ post, team, path }: { post: Creation; team: boolean; path: string }) {
  return <article className={styles.card}>
    <header>
      <h2>{post.mine ? 'Vous' : post.author}</h2>
      {!post.published && <span className={styles.pending}>En attente</span>}
    </header>
    <p className={styles.audience}>{post.title && post.starts_at
      ? 'Groupe de la séance · ' + groupsLabel(post.title, post.starts_at) : 'Tout le Cercle'}</p>
    {post.challenge && <p className={styles.challenge}>Défi · {challengeName(post.challenge)}</p>}
    <Image unoptimized src={path + '/photo/' + post.id} alt={post.mine ? 'Votre création' : 'Création de ' + post.author} width={700} height={500} className={styles.photo} />
    <p className={styles.body}>{post.body}</p>
    <div className={styles.controls}>
      {team && !post.published && <Form team command="approve" id={post.id} button="Publier la création" />}
      {post.published && (team || post.mine ? <span>{post.flowers} {post.flowers === 1 ? 'fleur' : 'fleurs'}</span>
        : <Form command={post.encouraged ? 'unflower' : 'flower'} id={post.id}
          button={(post.encouraged ? 'Retirer ma fleur' : 'Offrir une fleur') + ' · ' + post.flowers} />)}
      {(post.mine || team) && <Remove id={post.id} team={team} />}
    </div>
    {post.notes.map(note => <div key={note.id} className={styles.note}>
      <strong>{note.mine ? 'Vous' : note.author}</strong>
      {!note.published && <span className={styles.pending}>En attente</span>}
      <p className={styles.body}>{note.body}</p>
      <div className={styles.controls}>
        {team && !note.published && <Form team command="approve-note" id={note.id} button="Publier ce mot" />}
        {(team || note.mine) && <Remove team={team} note id={note.id} />}
      </div>
    </div>)}
    {!team && post.published && <details className={styles.reply}>
      <summary>Laisser un mot</summary>
      <Form command="note" id={post.id} button="Envoyer pour validation">
        <label>Votre commentaire
          <textarea name="body" rows={2} minLength={2} maxLength={350} required />
          <small>Gardez vos coordonnées privées. L’équipe lit chaque mot avant publication.</small>
        </label>
      </Form>
    </details>}
  </article>
}

export default async function Cercle({ team, query }: { team: boolean; query: Query }) {
  const tabs = team ? [['moderation', 'À vérifier'], ['publiees', 'Créations publiées']]
    : [['galerie', 'Galerie'], ['mes-creations', 'Mes créations'], ['groupes', 'Mes groupes'], ['defi', 'Défi du mois']]
  const view = tabs.find(([key]) => key === query.vue)?.[0] ?? tabs[0][0]
  const group = view === 'groupes' && query.groupe && validRequest(query.groupe) ? query.groupe : null
  const page = typeof query.page === 'string' && /^[1-9]\d{0,3}$/.test(query.page) ? Number(query.page) : 1
  const data = await circleFeed(team, view, page, group)
  const path = team ? '/admin/cercle' : '/espace/cercle'
  const href = (number: number) => path + '?vue=' + view + (group ? '&groupe=' + group : '') + '&page=' + number
  return <section className={styles.page}>
    <Link href={team ? '/admin' : '/espace'} className={styles.back}><ArrowLeft size={18} aria-hidden="true" />
      {team ? 'Administration' : 'Mon espace'}</Link>
    <header className={styles.heading}>
      <h1>Le Cercle <em>du Studio</em></h1>
      <p>{team ? 'Avant de publier, vérifiez les textes et la photo. Refusez tout envoi qui contient des coordonnées ou montre une personne.'
        : 'Un ourlet qui résiste, un motif à essayer ? Montrez votre travail ou échangez des conseils entre membres adultes.'}</p>
    </header>
    <nav className={styles.tabs} aria-label="Le Cercle du Studio">
      {tabs.map(([key, title]) => <Link key={key} href={path + '?vue=' + key} aria-current={view === key ? 'page' : undefined}>{title}</Link>)}
    </nav>
    {!data ? <p className={styles.empty} role="alert">Le Cercle est momentanément indisponible. <a href={href(page)}>Réessayer</a></p> : <>
      {view === 'defi' && <aside className={styles.prompt}>
        <h2>Défi · {challengeName(data.month)}</h2>
        <p>{challenges[Number(data.month.slice(-2)) - 1]}</p>
      </aside>}
      {view === 'groupes' && (data.groups.length ? <nav className={styles.groups} aria-label="Par séance">
        <Link href={path + '?vue=groupes'} aria-current={!group ? 'page' : undefined}>Toutes mes séances</Link>
        {data.groups.map(g => <Link key={g.id} href={path + '?vue=groupes&groupe=' + g.id}
          aria-current={group === g.id ? 'page' : undefined}>{groupsLabel(g.title, g.starts_at)}</Link>)}
      </nav> : <p className={styles.empty}>Vos groupes apparaîtront ici dès qu’une réservation adulte sera confirmée dans votre espace.</p>)}
      {!team && (view !== 'groupes' || data.groups.length > 0) &&
        <Share key={view + group} groups={data.groups} group={group} challenge={view === 'defi'} />}
      {data.posts.length ? <div className={styles.grid}>
        {data.posts.map(post => <Card key={post.id} post={post} team={team} path={path} />)}
      </div> : !(view === 'groupes' && !data.groups.length) && <p className={styles.empty}>{
        page > 1 ? 'Vous avez fait le tour des créations.' : view === 'moderation' ? 'Tout est à jour. Aucun envoi à vérifier.'
          : view === 'mes-creations' ? 'Vos photos et leur état de publication apparaîtront ici.'
            : 'Aucune création à découvrir ici pour le moment.'}</p>}
      {(page > 1 || data.more) && <nav aria-label="Pages du Cercle" className={styles.pagination}>
        {page > 1 && <Link href={href(page - 1)}><ChevronLeft aria-hidden="true" />Précédent</Link>}
        {data.more && <Link href={href(page + 1)}>Suivant<ChevronRight aria-hidden="true" /></Link>}
      </nav>}
    </>}
  </section>
}
