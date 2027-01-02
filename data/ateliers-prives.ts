type Passage = {
  titre: string
  accent: string
  paragraphes: readonly string[]
  visuel?: { src: string; alt: string; legende?: string }
}

export const introduction = 'Il y a un moment où l’on quitte la machine pour glisser le bras dans une manche. Celle qu’on vient de coudre. Et, tout à coup, on se voit déjà porter le vêtement.'

export const recit: readonly Passage[] = [
  {
    titre: 'Une place',
    accent: 'à notre table',
    paragraphes: [
      'Vous pourrez venir en solo, avec votre enfant ou entre amis. À votre arrivée, on prendra le temps de faire connaissance autour du modèle que vous aurez choisi.',
      'Vous hésitez à donner le premier coup de ciseaux ? On les pose. On reprend le tracé ensemble, et vous coupez quand vous vous sentez à l’aise.',
    ],
  },
  {
    titre: 'De la coupe',
    accent: 'à l’essayage',
    paragraphes: [
      'On vous montrera comment placer le patron sur le tissu, couper les pièces et les assembler à la machine. Vous pourrez refaire un geste autant de fois que nécessaire.',
      'Puis viendra l’essayage. Levez les bras, faites quelques pas… Où le tissu tire-t-il ? Où tombe-t-il comme vous l’imaginiez ? On regardera ensemble ce qu’il faut ajuster.',
    ],
  },
]

export const projets = [
  { id: 'kimono', nom: 'Kimono', magazine: '/ateliers/prives/kimono',
    detail: 'Une manche qui flotte, une ceinture que l’on noue. Le kimono prend forme autour de vous.' },
  { id: 'training', nom: 'Training large stylisé', magazine: '/ateliers/prives/training',
    detail: 'Un sweat à capuche et un pantalon large, avec une bande écrue qui court sur le lilas.' },
  { id: 'djellaba', nom: 'Djellaba', magazine: '/ateliers/prives/djellaba',
    detail: 'Fuchsia à motifs ou bleu ciel uni ? Deux façons de jouer avec la longueur et l’ampleur des manches.' },
] as const
