import { pageMetadata } from '@/lib/page-metadata'
import Edition from '../_magazine/Edition'
import Croquis from './Croquis'

const pieces = [
  {
    titre: 'L’ensemble',
    src: '/atelier/training/ensemble.webp', width: 1024, height: 1536,
    alt: 'Training lilas composé d’un sweat à capuche et d’un pantalon large, tous deux ornés de bandes écrues.',
    detail: 'Une bande écrue descend le long de la manche. Sur le côté du pantalon, la même ligne se prolonge jusqu’au sol.',
  },
  {
    titre: 'Le sweat',
    src: '/atelier/training/sweat.webp', width: 1254, height: 1254,
    alt: 'Sweat lilas à capuche croisée, avec deux cordons et une poche kangourou.',
    detail: 'Avant de coudre la poche, on l’épingle sur le devant pour trouver la hauteur où les mains se glissent naturellement.',
  },
  {
    titre: 'Le pantalon',
    src: '/atelier/training/pantalon.webp', width: 1024, height: 1536,
    alt: 'Pantalon lilas à taille élastique, jambes larges et bandes écrues sur les côtés.',
    detail: 'À la taille, l’élastique rassemble le tissu en petits plis. En bas, toute la largeur de la jambe reste libre.',
  },
]

export const metadata = pageMetadata({
  path: '/ateliers/prives/training',
  title: 'Training large stylisé, lilas et écru | Ateliers privés',
  description: 'Découvrez le training lilas du futur atelier privé de couture à Liège. Un sweat à capuche et un pantalon large à confectionner, du premier point à l’ourlet.',
  image: pieces[0],
  type: 'article',
})

export default function TrainingPage() {
  return <Edition theme="training" numero="02"
    titre={<><span>Training</span> <em>large stylisé</em></>}
    accroche={<>Lilas <em>et écru</em></>}
    matiere={{
      rubrique: ['La manche', 'Le poignet'],
      titre: <>Au bout <em>de la bande.</em></>,
      texte: 'Là où la bande écrue s’arrête, la manche se resserre. Pour réunir les deux largeurs, on étire doucement le bord-côte du poignet entre les épingles.',
      photo: {
        src: '/atelier/training/poignet.webp', width: 1024, height: 1536,
        alt: 'Gros plan sur les deux lignes de surpiqûre de la bande écrue et les côtes du poignet lilas.',
      },
      zoom: 'Agrandir la couture du poignet',
      legende: ['Le bord-côte', 'Lilas et écru'],
    }}
    volume={{
      rubrique: ['Le sweat', 'L’épaule'],
      titre: <>Un peu <em>plus bas.</em></>,
      texte: 'Voyez où commence la manche. La couture dépasse la pointe de l’épaule et descend sur le bras. C’est ce qui donne au sweat son allure ample.',
      photo: {
        src: '/atelier/training/dos.webp', width: 1254, height: 1254,
        alt: 'Dos du sweat lilas, capuche rabattue et manche déployée montrant la couture d’épaule basse.',
      },
    }}
    galerie={{
      titre: <>Deux pièces, <em>une ligne.</em></>,
      texte: 'Suivez la bande écrue de l’épaule au poignet, puis de la taille à l’ourlet.',
      libelle: 'Les pièces du training large stylisé',
      coupes: pieces,
      masquerCouverture: true,
    }}
    croquis={<Croquis />}
    essayage="Vous préférez que le pantalon effleure le dessus de la chaussure ou qu’il forme un pli ? Enfilez vos baskets et faites quelques pas. On marquera l’ourlet ensemble."
    credit="Visuels d’étude · Modèle lilas et écru créé avec l’aide de l’IA pour le Studio"
  />
}
