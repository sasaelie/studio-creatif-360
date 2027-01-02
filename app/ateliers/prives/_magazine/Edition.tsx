import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import InteretAtelier from '../../InteretAtelier'
import type { InterestProject } from '@/lib/interest-projects'
import Inclinaison from '@/components/motion/Inclinaison'
import Coupes from './Coupes'
import Magazine from './Magazine'
import styles from './Magazine.module.css'

type Photo = { src: string; alt: string; width: number; height: number }
export type Coupe = Photo & { titre: string; detail: string }

type Passage = {
  rubrique: [string, string]
  titre: ReactNode
  texte: string
  photo: Photo
}

type Numero = {
  theme: Exclude<InterestProject, 'anniversaire'>
  numero: string
  titre: ReactNode
  accroche: ReactNode
  matiere: Passage & { zoom: string; legende: [string, string] }
  volume: Passage
  galerie: {
    titre: ReactNode
    texte: string
    libelle: string
    coupes: Coupe[]
    masquerCouverture?: boolean
  }
  croquis: ReactNode
  essayage: string
  credit?: string
}

function Couverture({ numero, titre, accroche, photo }: Pick<Numero, 'numero' | 'titre' | 'accroche'> & { photo: Photo }) {
  const { src, alt, width, height } = photo
  return <section className={styles.cover} aria-labelledby="titre-magazine" data-cover="">
    <div className={styles.light} data-light="" aria-hidden="true" />
    <div className={styles.issue}>
      <span>Ateliers privés</span>
      <Inclinaison cibles="[data-cover], [data-volume], [data-look]" compact />
      <span>N° {numero}</span>
    </div>
    <div className={styles.masthead} data-type="">
      <h1 id="titre-magazine">{titre}</h1>
    </div>
    <div className={styles.stage}>
      <div className={styles.model} data-model="">
        <Image src={src} alt={alt} priority unoptimized width={width} height={height} />
      </div>
      <div className={styles.coverLine} data-foreground="">
        <p>{accroche}</p>
        <a href="#details">Feuilleter</a>
      </div>
    </div>
  </section>
}

function Texte({ passage, id }: { passage: Passage; id: string }) {
  const { rubrique, titre, texte } = passage
  return <div className={styles.copy}>
    <p className={styles.folio}>{rubrique[0]} <span /> {rubrique[1]}</p>
    <h2 id={id}>{titre}</h2>
    <p>{texte}</p>
  </div>
}

export default function Edition({ theme, numero, titre, accroche, matiere, volume, galerie, croquis, essayage, credit }: Numero) {
  const { src, alt, width, height } = volume.photo
  return <Magazine theme={theme}>
    <Couverture numero={numero} titre={titre} accroche={accroche} photo={galerie.coupes[0]} />
    <section className={styles.knot} id="details" aria-labelledby="titre-detail">
      <Texte passage={matiere} id="titre-detail" />
      <figure className={styles.sample} data-print="">
        <label className={styles.loupe}>
          <input type="checkbox" aria-label={matiere.zoom} />
          <Image {...matiere.photo} unoptimized />
          <span aria-hidden="true" className={styles.zoom} />
        </label>
        <figcaption>{matiere.legende[0]} <i>{matiere.legende[1]}</i></figcaption>
      </figure>
    </section>
    <section className={styles.sleeve} aria-labelledby="titre-volume" data-volume="">
      <Texte passage={volume} id="titre-volume" />
      <div className={styles.back}>
        <Image src={src} alt={alt} unoptimized width={width} height={height} data-back="" />
      </div>
    </section>
    <section className={styles.collection} aria-labelledby="titre-coupes">
      <div className={styles.copy}>
        <h2 id="titre-coupes">{galerie.titre}</h2>
        <p>{galerie.texte}</p>
      </div>
      <Coupes coupes={galerie.coupes} titre={galerie.libelle} debut={galerie.masquerCouverture ? 1 : 0} />
    </section>
    <section className={styles.closing} aria-labelledby="titre-essayage">
      {croquis}
      <div className={styles.copy}>
        <p className={styles.folio}>Atelier privé à venir</p>
        <h2 id="titre-essayage">Et sur <em>vous ?</em></h2>
        <p>{essayage}</p>
        <InteretAtelier key={theme} projet={theme} />
        <Link href="/ateliers/prives#titre-projets">Revoir les projets du Studio</Link>
      </div>
    </section>
    <p className={styles.credit}>{credit ?? 'Visuels d’étude · Vêtements reconstitués par IA d’après les références de l’atelier'}</p>
  </Magazine>
}
