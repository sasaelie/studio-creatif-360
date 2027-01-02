import { pageMetadata } from '@/lib/page-metadata'
import Edition from '../_magazine/Edition'
import Croquis from './Croquis'
import { coupes } from './coupes'

const ceinture = { src: '/atelier/kimono/noeud.webp', width: 1024, height: 1536, alt: 'Gros plan sur les plis de la ceinture rose autour du nœud.' }
const dos = { src: '/atelier/kimono/manche.webp', width: 1254, height: 1254, alt: 'Dos de la veste rose, avec une large manche déployée.' }

export const metadata = pageMetadata({
  path: '/ateliers/prives/kimono',
  title: 'La veste kimono, rose sur rose | Ateliers privés',
  description: 'De la veste nouée au manteau à chevrons, explorez cinq coupes pour un même atelier privé de couture à Liège. Le projet kimono du Studio est en préparation.',
  image: dos,
  type: 'article',
})

export default function KimonoPage() {
  return <Edition theme="kimono" numero="01"
    titre={<><em>La veste</em> <span>Kimono</span></>}
    accroche={<>Rose <em>sur rose</em></>}
    matiere={{
      rubrique: ['La veste nouée', 'La ceinture'],
      titre: <>Tout tient <em>à un nœud.</em></>,
      texte: 'Les deux pans se croisent. En serrant la ceinture, vous ramenez les plis vers la taille.',
      photo: ceinture,
      zoom: 'Agrandir le motif de la ceinture',
      legende: ['Motif cachemire', 'Rose sur rose'],
    }}
    volume={{
      rubrique: ['La veste nouée', 'La manche'],
      titre: <>En plein <em>vol.</em></>,
      texte: 'La manche s’évase jusqu’à l’ourlet. Au creux des plis, le rose pâle vire au framboise.',
      photo: dos,
    }}
    galerie={{
      titre: <>Un atelier, <em>cinq coupes.</em></>,
      texte: 'Après la veste nouée, quatre autres façons de porter le kimono.',
      libelle: 'Les coupes de l’atelier kimono',
      coupes,
      masquerCouverture: true,
    }}
    croquis={<Croquis />}
    essayage="À l’essayage, on épinglera la manche à la longueur qui vous plaît. Levez le bras, pliez le coude… Vous êtes à l’aise ? On peut coudre l’ourlet."
  />
}
