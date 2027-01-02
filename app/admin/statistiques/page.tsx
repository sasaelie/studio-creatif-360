import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminToken } from '@/lib/admin-session'
import { interestProjects, type InterestProject } from '@/lib/interest-projects'
import { studioScope } from '@/lib/studio-scope'
import { readInterestTotals } from '@/lib/workshop-interest'
import admin from '../Admin.module.css'
import styles from './Statistiques.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Statistiques',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

async function InterestTotals({ token }: { token: string }) {
  let totals: Record<InterestProject, number>
  try {
    totals = await readInterestTotals(token)
  } catch (error) {
    console.error('[page.tsx > InterestTotals] Lecture des compteurs impossible, type reçu', error instanceof Error ? error.name : typeof error)
    return <p role="alert" className={admin.alert}>Les statistiques sont indisponibles. Actualisez la page pour réessayer.</p>
  }

  return <>
    <h2 className={styles.subtitle} id="titre-interets">Intérêt pour les projets à venir</h2>
    <p className={admin.intro}>Chaque total cumule les marques d’intérêt reçues depuis l’activation du bouton du projet.</p>
    <dl className={styles.totals} aria-labelledby="titre-interets">
      {(Object.keys(interestProjects) as InterestProject[]).map(project => (
        <div key={project} data-project={project}>
          <dt>{interestProjects[project]}</dt>
          <dd>{totals[project]}</dd>
        </div>
      ))}
    </dl>
    <p className={styles.note}>
      Si le stockage local est disponible, un seul clic est retenu par projet et par navigateur.
      Ces chiffres ne mesurent ni les réservations ni le nombre de visiteurs uniques.
      Aucune donnée personnelle n’est affichée.
    </p>
  </>
}

export default async function StatisticsPage() {
  const token = await getAdminToken().catch((error: unknown) => {
    console.error('[page.tsx > StatisticsPage] Vérification de l’accès impossible, type reçu', error instanceof Error ? error.name : typeof error)
    return undefined
  })
  if (token === null) redirect('/admin')

  return <section className={admin.section} aria-labelledby="titre-statistiques">
    <div className={admin.panel}>
      <Link href="/admin" prefetch={false} className={admin.back}>← Retour à l’administration</Link>
      <header className={admin.heading}>
        <div>
          <p className={admin.kicker}>Administration</p>
          <h1 id="titre-statistiques">Statistiques</h1>
        </div>
      </header>
      {studioScope() === 'preview' && <p className={admin.alert}>Mode d’essai. Ces compteurs sont séparés de ceux du site public.</p>}
      {token ? <InterestTotals token={token} /> :
        <p role="alert" className={admin.alert}>Impossible de vérifier votre accès. Actualisez la page pour réessayer.</p>}
    </div>
  </section>
}
