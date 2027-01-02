import { pageMetadata } from '@/lib/page-metadata'
import Edition from '../_magazine/Edition'
import Croquis from './Croquis'

const coupes = [
  {
    titre: 'La fuchsia',
    src: '/atelier/djellaba/fuchsia.webp', width: 1024, height: 1536,
    alt: 'Djellaba fuchsia droite, à manches courtes, plastron en pointe et frise de personnages au bas de la robe.',
    detail: 'Le bleu des manches revient au bas de la robe, juste sous la frise de fleurs et de personnages.',
  },
  {
    titre: 'La bleu ciel',
    src: '/atelier/djellaba/bleu.webp', width: 1024, height: 1536,
    alt: 'Djellaba bleu ciel unie à encolure ronde, manches longues et bas évasé.',
    detail: 'L’encolure ronde reste près du cou. Plus bas, le tissu s’écarte en longs plis souples.',
  },
]

export const metadata = pageMetadata({
  path: '/ateliers/prives/djellaba',
  title: 'La djellaba, fuchsia ou bleu ciel | Ateliers privés',
  description: 'Découvrez deux modèles de djellaba pour le futur atelier privé de couture à Liège. Comparez les manches, le tombé du tissu et le placement de l’imprimé.',
  image: coupes[0],
  type: 'article',
})

export default function DjellabaPage() {
  return <Edition theme="djellaba" numero="03"
    titre={<><em>La</em> <span>Djellaba</span></>}
    accroche={<>Plein <em>soleil</em></>}
    matiere={{
      rubrique: ['Fuchsia', 'Le plastron'],
      titre: <>À la pointe <em>du motif.</em></>,
      texte: 'Avant de couper le tissu, on repère la pointe du dessin. C’est elle qui nous guide pour centrer le patron sur l’imprimé.',
      photo: {
        src: '/atelier/djellaba/plastron.webp', width: 1024, height: 1536,
        alt: 'Détail du motif en V bordé de petites feuilles bleues et jaunes sur fond fuchsia.',
      },
      zoom: 'Agrandir le motif du plastron',
      legende: ['Le plastron', 'Fuchsia'],
    }}
    volume={{
      rubrique: ['Bleu ciel', 'Le tombé'],
      titre: <>Un pas <em>de côté.</em></>,
      texte: 'Sur la version unie, c’est le pli qui dessine la robe. Le tissu suit le mouvement des épaules, puis s’ouvre en corolle au bas de la djellaba.',
      photo: {
        src: '/atelier/djellaba/drape.webp', width: 1254, height: 1254,
        alt: 'Vue de dos de la djellaba bleu ciel en mouvement, une manche déployée et l’ourlet soulevé sur le côté.',
      },
    }}
    galerie={{
      titre: <>Une djellaba, <em>deux coupes.</em></>,
      texte: 'Des manches courtes et une ligne droite, ou des manches longues et un bas qui s’évase ?',
      libelle: 'Les coupes de l’atelier djellaba',
      coupes,
    }}
    croquis={<Croquis />}
    essayage="Jusqu’où aimeriez-vous que la djellaba descende ? Avec vos chaussures aux pieds, faites quelques pas. On épinglera l’ourlet à la hauteur qui vous laisse marcher librement."
  />
}
