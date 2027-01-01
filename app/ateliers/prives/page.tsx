import { Fragment } from 'react'
import ContentPage from '@/components/ui/ContentPage'
import Illustration from '@/components/ui/Illustration'
import { introduction, recit } from '@/data/ateliers-prives'
import { pageMetadata } from '@/lib/page-metadata'
import AteliersPrives from '../AteliersPrives'
import { CintreFleuri } from '../MotifsPrives'
import styles from './Prives.module.css'

export const metadata = pageMetadata({
  path: '/ateliers/prives',
  title: 'Cours particuliers et ateliers privés de couture près de Liège',
  description: 'Découvrez les futurs ateliers privés de couture du Studio. En solo ou avec vos proches, suivez la confection d’un vêtement, de la coupe à l’essayage.',
  image: { src: '/atelier/table-creative.webp', alt: 'Autour de la table de couture du Studio' },
})

export default function PrivateWorkshopsPage() {
  return <ContentPage illustrated backHref="/ateliers#prive" backLabel="Retour aux ateliers"
    title={<>Cours particuliers et <em>ateliers privés</em></>}
    description={introduction}
    visual={<div className={styles.hanger}><CintreFleuri /></div>}>
    <article aria-label="Le déroulement d’un atelier privé" className={styles.story}>
      {recit.map(({ titre, accent, paragraphes, visuel }) =>
        <Fragment key={titre}>
          <section>
            <h2>{titre} <em>{accent}</em></h2>
            {paragraphes.map(texte => <p key={texte}>{texte}</p>)}
          </section>
          {visuel && <figure>
            <Illustration src={visuel.src} alt={visuel.alt} sizes="(min-width: 400px) 288px, 78vw" />
            {visuel.legende && <figcaption>{visuel.legende}</figcaption>}
          </figure>}
        </Fragment>
      )}
    </article>
    <section className={styles.projects} aria-labelledby="titre-projets">
      <h2 id="titre-projets">Les projets <em>du Studio</em></h2>
      <p>Les réservations ne sont pas encore ouvertes. Vous pourrez choisir votre modèle et votre créneau parmi ceux proposés par le Studio.</p>
      <AteliersPrives />
    </section>
  </ContentPage>
}
