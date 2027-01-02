export const deroulement = [
  'En solo ou avec vos proches, vous choisirez l’un des modèles du Studio. On regardera ensemble la coupe et la façon dont le tissu tombe.',
  'Vous apprendrez à placer le patron, à couper les pièces et à les assembler à la machine. À l’essayage, levez les bras, faites quelques pas… On ajustera le vêtement pour que vous soyez à l’aise.',
]

type Silhouette = { src: string; alt: string; width: number; height: number }
type Projet = {
  magazine: `/ateliers/prives/${string}`
  titre: [string, string?]
  legende: string
  images: [Silhouette, Silhouette?]
}

export const projets: Projet[] = [
  {
    magazine: '/ateliers/prives/kimono',
    titre: ['La veste', 'kimono'],
    legende: 'Cinq coupes',
    images: [
      { src: '/atelier/silhouettes/silhouette.webp', width: 770, height: 770, alt: 'Veste rose à manches amples, nouée à la taille.' },
    ],
  },
  {
    magazine: '/ateliers/prives/training',
    titre: ['Le training', 'large stylisé'],
    legende: 'Deux pièces',
    images: [
      { src: '/atelier/silhouettes/ensemble.webp', width: 595, height: 892, alt: 'Sweat à capuche et pantalon large lilas à bande écrue.' },
    ],
  },
  {
    magazine: '/ateliers/prives/djellaba',
    titre: ['La djellaba'],
    legende: 'Deux coupes',
    images: [
      { src: '/atelier/silhouettes/fuchsia.webp', width: 550, height: 825, alt: 'Djellaba fuchsia imprimée à manches courtes.' },
      { src: '/atelier/silhouettes/bleu.webp', width: 520, height: 780, alt: 'Djellaba bleu ciel à manches longues.' },
    ],
  },
]
