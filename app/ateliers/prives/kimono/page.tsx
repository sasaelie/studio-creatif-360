import Image from 'next/image'
import Link from 'next/link'
import { pageMetadata } from '@/lib/page-metadata'
import Magazine from './Magazine'
import Croquis from './Croquis'
import Coupes from './Coupes'
import { coupes } from './coupes'
import styles from './Kimono.module.css'

const images = {
  ceinture: { src: '/atelier/kimono/noeud.webp', alt: 'Gros plan sur les plis de la ceinture rose autour du nœud.' },
  dos: { src: '/atelier/kimono/manche.webp', alt: 'Dos de la veste rose, avec une large manche déployée.' },
}

export const metadata = pageMetadata({
  path: '/ateliers/prives/kimono',
  title: 'La veste kimono, rose sur rose | Ateliers privés',
  description: 'De la veste nouée au manteau à chevrons, explorez cinq coupes pour un même atelier privé de couture à Liège. Le projet kimono du Studio est en préparation.',
  image: images.dos,
  type: 'article',
})

function Couverture() {
  const { src, alt, width, height } = coupes[0]
  return <section className={styles.cover} aria-labelledby="titre-kimono" data-cover="">
    <div className={styles.light} data-light="" aria-hidden="true" />
    <div className={styles.issue}>
      <span>Ateliers privés</span>
      <span>N° 01</span>
    </div>
    <div className={styles.masthead} data-type="">
      <h1 id="titre-kimono"><em>La veste</em> <span>Kimono</span></h1>
    </div>
    <div className={styles.stage}>
      <div className={styles.model} data-model="">
        <Image src={src} alt={alt} priority unoptimized width={width} height={height} />
      </div>
      <div className={styles.coverLine} data-foreground="">
        <p>Rose <em>sur rose</em></p>
        <a href="#details">Feuilleter</a>
      </div>
    </div>
  </section>
}

function Ceinture() {
  return <section className={styles.knot} id="details" aria-labelledby="titre-noeud">
    <div className={styles.copy}>
      <p className={styles.folio}>La veste nouée <span /> La ceinture</p>
      <h2 id="titre-noeud">Tout tient <em>à un nœud.</em></h2>
      <p>Les deux pans se croisent. En serrant la ceinture, vous ramenez les plis vers la taille.</p>
    </div>
    <figure className={styles.sample} data-print="">
      <label className={styles.loupe}>
        <input type="checkbox" aria-label="Agrandir le motif de la ceinture" />
        <Image {...images.ceinture} unoptimized width={1024} height={1536} />
        <span aria-hidden="true" className={styles.zoom} />
      </label>
      <figcaption>Motif cachemire <i>Rose sur rose</i></figcaption>
    </figure>
  </section>
}

function Manche() {
  return <section className={styles.sleeve} aria-labelledby="titre-manche">
    <div className={styles.copy}>
      <p className={styles.folio}>La veste nouée <span /> La manche</p>
      <h2 id="titre-manche">En plein <em>vol.</em></h2>
      <p>La manche s’évase jusqu’à l’ourlet. Au creux des plis, le rose pâle vire au framboise.</p>
    </div>
    <div className={styles.back}>
      <Image {...images.dos} unoptimized width={1254} height={1254} data-back="" />
    </div>
  </section>
}

export default function KimonoPage() {
  return <Magazine>
    <Couverture />
    <Ceinture />
    <Manche />
    <section className={styles.collection} aria-labelledby="titre-coupes">
      <div className={styles.copy}>
        <h2 id="titre-coupes">Un atelier, <em>cinq coupes.</em></h2>
        <p>Après la veste nouée, quatre autres façons de porter le kimono.</p>
      </div>
      <Coupes />
    </section>
    <section className={styles.closing} aria-labelledby="titre-essayage">
      <Croquis />
      <div className={styles.copy}>
        <p className={styles.folio}>Atelier privé à venir</p>
        <h2 id="titre-essayage">Et sur <em>vous ?</em></h2>
        <p>À l’essayage, on épinglera la manche à la longueur qui vous plaît. Levez le bras, pliez le coude… Vous êtes à l’aise ? On peut coudre l’ourlet.</p>
        <Link href="/ateliers/prives#titre-projets">Revoir les projets du Studio</Link>
      </div>
    </section>
    <p className={styles.credit}>Visuels d’étude · Vêtements reconstitués par IA d’après les références de l’atelier</p>
  </Magazine>
}
